"""Bounded exact-tail lookahead, reusing the V26 durable event cursors."""
import time,math
import numpy as np
from graph_search_v25_exact import pack,unpack,g,ALL
from rank_batch_v26 import ranks

class EventFrontier:
    def __init__(self,s):
        self.s=s;self.db=s.db
        self.db.execute("CREATE TABLE IF NOT EXISTS v26_event_bounds(gid INTEGER NOT NULL,i INTEGER NOT NULL,lb REAL NOT NULL,PRIMARY KEY(gid,i)) WITHOUT ROWID")
        self.db.commit()
    def remaining(self,gid,bounds,alive):
        # Do not modify V19's shared bound-array cache.
        rows=self.db.execute("SELECT i,lb FROM v26_event_bounds WHERE gid=?",(gid,)).fetchall()
        if rows:
            bounds=bounds.copy()
            for i,lb in rows:
                if i<len(bounds):bounds[i]=max(bounds[i],lb)
        return bounds,alive
    def drop(self,gid):
        self.db.execute("DELETE FROM v26_event_bounds WHERE gid=?",(gid,))
    def mark_done(self,gid,i):
        self.db.execute("INSERT INTO rr_events(gid,i,done) VALUES(?,?,1) ON CONFLICT(gid,i) DO UPDATE SET done=1",(gid,i))
        self.db.execute("DELETE FROM v26_event_bounds WHERE gid=? AND i=?",(gid,i))
    def expand(self,x,p,kind,gid):
        s=self.s;db=self.db
        rec=db.execute("SELECT parent,phase,maxbudget,lap,pos,endpos,epoch FROM rr_groups WHERE id=?",(gid,)).fetchone()
        if rec is None:return
        parent,phase,mx,lap,pos,end,epoch=rec
        arr=s.read_events(gid)
        bounds,alive=s.remaining(x,gid,arr,end)
        bounds=bounds.copy();alive &= bounds<s.best
        if not np.any(alive):s.drop_group(gid);return
        old=db.execute("SELECT lb FROM v15_group_bounds WHERE gid=?",(gid,)).fetchone()
        group_floor=old[0] if old else 0.
        if group_floor>=s.best:s.drop_group(gid);return
        cap=min(mx,math.floor(float(np.max(arr[:end,0][alive]))))
        if cap<mx:
            db.execute("UPDATE rr_groups SET maxbudget=? WHERE id=?",(cap,gid));mx=cap
            s.stats["V17预算收缩"]+=1
        s.stats["扩展批次"]+=1
        s.stats["V26 priority batches"]+=1
        # Bounded work slice: keep physics workers serviced. Up to 4x the
        # previous number of combinations for the lowest-bound group.
        budget_steps=max(1,s.args.batch*4)
        deadline=time.monotonic()+.06
        steps=0;refined=set();tail_checked=set()
        while steps<budget_steps and (steps==0 or time.monotonic()<deadline):
            alive &= bounds<s.best
            if not np.any(alive):break
            i=int(np.argmin(np.where(alive,bounds,np.inf)))
            row=tuple(map(float,arr[i]));b=min(mx,math.floor(row[0]))
            pos=i
            s.phase=f"V26 best event {i+1}/{end} | gid {gid} | dust {row[2]:.3g}"
            if i not in refined:
                refined.add(i)
                # Exact budget for this individual event, not the maximum
                # budget of a coarse partition.
                exact=float(s.event_bounds(x,[row])[0])
                steps+=1
                if exact>bounds[i]+1e-8:
                    bounds[i]=exact
                    db.execute("INSERT INTO v26_event_bounds VALUES(?,?,?) ON CONFLICT(gid,i) DO UPDATE SET lb=MAX(lb,excluded.lb)",(gid,i,exact))
                    s.stats["V26 event tightened"]+=1
                    if exact>=s.best:
                        self.mark_done(gid,i);alive[i]=False
                        s.stats["V26 event pruned"]+=1
                    # Reorder if a different event is now the bottleneck.
                    continue
            if s.grow_one(gid,parent,phase,mx,b,kind,epoch):
                steps+=1;continue
            old=db.execute("SELECT last FROM rr_events WHERE gid=? AND i=?",(gid,i)).fetchone()
            last=unpack(old[0]) if old and old[0] is not None else None
            limit=min(32,max(1,budget_steps-steps))
            cid=s.catalog_for(gid)
            # grow_one=False certifies that all affordable legal sets exist.
            # The tail is a disjunction over the remaining exact rank cursor.
            # Its minimum is valid ONLY for this remaining suffix.
            key=(i,last)
            if key not in tail_checked and group_floor<=getattr(s,"cert_lb",0.)+5.:
                tail_checked.add(key)
                tail=ranks(db,cid,b,last,129)
                s.stats["V27 tail probes"]+=1
                if 0<len(tail)<=128:
                    vals=[]
                    for sc,nn,c,m,raw in tail:
                        st=g.State(m,row[0]-c,row[4],x.r+1,x.t+row[1]+1+.5*nn,(),x.m,int(row[5]) if x.m&(1<<13) else 0)
                        vals.append(st.t if m==ALL else s.lower(st))
                    lb=min(vals)
                    s.stats["V27 tail certificates"]+=1
                    s.stats["V27 tail candidates"]+=len(tail)
                    if lb>bounds[i]+1e-8:
                        bounds[i]=lb
                        db.execute("INSERT INTO v26_event_bounds VALUES(?,?,?) ON CONFLICT(gid,i) DO UPDATE SET lb=MAX(lb,excluded.lb)",(gid,i,lb))
                        s.stats["V27 tail raised"]+=1
                        if lb>=s.best:
                            self.mark_done(gid,i);alive[i]=False
                            s.stats["V27 tail pruned"]+=1
                        steps+=1
                        continue
                items=tail[:limit]
            else:items=ranks(db,cid,b,last,limit)
            s.stats["V26 rank queries"]+=1
            if not items:
                self.mark_done(gid,i);alive[i]=False
                s.stats["V26 event exhausted"]+=1
                s.stats["结束奖励组"]+=1;steps+=1;continue
            s.stats["V26 rank rows"]+=len(items)
            # Cursor and all generated children are in one search DB
            # transaction. No checkpoint occurs within this loop.
            for sc,nn,c,m,raw in items:
                s.stats["排名复用"]+=1
                s.child_floor26=max(group_floor,float(bounds[i]))
                try:s.consume(x,kind,row,m,c,unpack(raw))
                finally:s.child_floor26=0.
            sc,nn,c,m,_=items[-1]
            db.execute("INSERT INTO rr_events(gid,i,last) VALUES(?,?,?) ON CONFLICT(gid,i) DO UPDATE SET last=excluded.last",(gid,i,pack((sc,nn,c,m))))
            steps+=len(items)
            if len(items)<limit:
                self.mark_done(gid,i);alive[i]=False
                s.stats["V26 event exhausted"]+=1
                s.stats["结束奖励组"]+=1
            elif bounds[i]>=s.best:
                self.mark_done(gid,i);alive[i]=False
                s.stats["V26 event pruned"]+=1
        alive &= bounds<s.best
        if not np.any(alive):s.drop_group(gid);return
        db.execute("UPDATE rr_groups SET lap=?,pos=? WHERE id=?",(lap+1,pos,gid))
        if s.update_group_bound(x,gid,arr,end,computed=(bounds,alive)) is None:s.drop_group(gid);return
        s.put(p,kind,x,gid)
