"""V33 batched frontier extension. Inherits V27 durable cursor contract."""
import time,math,os
import numpy as np
from event_frontier_v27 import EventFrontier as Base
from graph_search_v25_exact import pack,unpack,g,ALL
from rank_batch_v26 import ranks
class EventFrontier(Base):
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
        s.stats["扩展批次"]+=1;s.stats["V26 priority batches"]+=1
        budget_steps=max(1,s.args.batch*4);deadline=time.monotonic()+.06
        tail_cap=max(128,min(4096,int(os.getenv("SOLVER_V36_TAIL_CAP","1024"))))
        steps=0;refined=set();tail_checked=set()
        multi=os.getenv("SOLVER_V33_EVENT_BATCH","1")=="1"
        while steps<budget_steps and (steps==0 or time.monotonic()<deadline):
            alive &= bounds<s.best
            if not np.any(alive):break
            i=int(np.argmin(np.where(alive,bounds,np.inf)))
            row=tuple(map(float,arr[i]));b=min(mx,math.floor(row[0]));pos=i
            s.phase=f"V26 best event {i+1}/{end} | gid {gid} | dust {row[2]:.3g}"
            if i not in refined:
                if multi:
                    candidates=np.flatnonzero(alive&(bounds<=bounds[i]+.3))
                    candidates=[int(j) for j in candidates if int(j) not in refined]
                    candidates.sort(key=lambda j:(bounds[j],j))
                    ids=candidates[:min(8,max(1,budget_steps-steps))]
                    if i not in ids:ids=[i]
                else:ids=[i]
                exacts=s.exact_events_many(x,arr,ids)
                changed=False
                for j,exact in zip(ids,exacts):
                    refined.add(j);steps+=1
                    if exact>bounds[j]+1e-8:
                        bounds[j]=exact
                        db.execute("INSERT INTO v26_event_bounds VALUES(?,?,?) ON CONFLICT(gid,i) DO UPDATE SET lb=MAX(lb,excluded.lb)",(gid,j,exact))
                        s.stats["V26 event tightened"]+=1;changed|=j==i
                        if exact>=s.best:
                            self.mark_done(gid,j);alive[j]=False
                            s.stats["V26 event pruned"]+=1
                if changed:continue
            if s.grow_one(gid,parent,phase,mx,b,kind,epoch):
                steps+=1;continue
            old=db.execute("SELECT last FROM rr_events WHERE gid=? AND i=?",(gid,i)).fetchone()
            last=unpack(old[0]) if old and old[0] is not None else None
            limit=min(32,max(1,budget_steps-steps))
            cid=s.catalog_for(gid)
            key=(i,last)
            memo=(gid,i,cid,b,x.m,x.r,x.t,s.best)
            prior=s.tail_minimum.get(memo)
            # A complete suffix's minimum remains present until its rank
            # is consumed. Skipping repeated lookahead cannot prune anything.
            repeat=prior is not None and (last is None or prior<last)
            if repeat:s.stats["V36 repeated tail avoided"]+=1
            if not repeat and key not in tail_checked and group_floor<=getattr(s,"cert_lb",0.)+5.:
                tail_checked.add(key);tail=ranks(db,cid,b,last,tail_cap+1)
                s.stats["V27 tail probes"]+=1
                if 0<len(tail)<=tail_cap:
                    states=[g.State(m,row[0]-c,row[4],x.r+1,x.t+row[1]+1+.5*nn,(),x.m,int(row[5]) if x.m&(1<<13) else 0) for sc,nn,c,m,raw in tail]
                    nonterminal=[st for st in states if st.m!=ALL]
                    lb_iter=iter(s.lower_many(nonterminal))
                    vals=[st.t if st.m==ALL else next(lb_iter) for st in states]
                    ix=min(range(len(vals)),key=vals.__getitem__)
                    lb=vals[ix]
                    s.tail_minimum[memo]=tuple(tail[ix][:4])
                    if len(s.tail_minimum)>20000:s.tail_minimum.popitem(last=False)
                    s.stats["V36 complete tail batches"]+=1
                    s.stats["V36 complete tail rows"]+=len(tail)
                    s.stats["V27 tail certificates"]+=1;s.stats["V27 tail candidates"]+=len(tail)
                    if lb>bounds[i]+1e-8:
                        bounds[i]=lb
                        db.execute("INSERT INTO v26_event_bounds VALUES(?,?,?) ON CONFLICT(gid,i) DO UPDATE SET lb=MAX(lb,excluded.lb)",(gid,i,lb))
                        s.stats["V27 tail raised"]+=1
                        s.stats["V36 deferred rows"]+=len(tail)
                        if lb>=s.best:
                            self.mark_done(gid,i);alive[i]=False
                            s.stats["V27 tail pruned"]+=1
                        steps+=1;continue
                items=tail[:limit]
            else:items=ranks(db,cid,b,last,limit)
            s.stats["V26 rank queries"]+=1
            if not items:
                self.mark_done(gid,i);alive[i]=False
                s.stats["V26 event exhausted"]+=1;s.stats["结束奖励组"]+=1
                steps+=1;continue
            s.stats["V26 rank rows"]+=len(items)
            s.precompute_rank_states(x,row,items)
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
                s.stats["V26 event exhausted"]+=1;s.stats["结束奖励组"]+=1
            elif bounds[i]>=s.best:
                self.mark_done(gid,i);alive[i]=False
                s.stats["V26 event pruned"]+=1
        alive &= bounds<s.best
        if not np.any(alive):s.drop_group(gid);return
        db.execute("UPDATE rr_groups SET lap=?,pos=? WHERE id=?",(lap+1,pos,gid))
        if s.update_group_bound(x,gid,arr,end,computed=(bounds,alive)) is None:s.drop_group(gid);return
        s.put(p,kind,x,gid)
