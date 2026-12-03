"""V58: single reward-group read, batch candidate bounds and reuse tail certificates."""
import time,math,os
import numpy as np
from event_frontier_8441_v59 import EventFrontier as Base
from graph_search_v25_exact import pack,unpack,g,ALL
from rank_batch_v26 import ranks
from event_cover_8441_v52 import label
class EventFrontier(Base):
    def mark_done_many(self,gid,ids):
        if not ids:return
        self.db.executemany("INSERT INTO rr_events(gid,i,done) VALUES(?,?,1) ON CONFLICT(gid,i) DO UPDATE SET done=1",[(gid,int(i)) for i in ids])
        for j in range(0,len(ids),500):
            part=[int(i) for i in ids[j:j+500]]
            self.db.execute("DELETE FROM v26_event_bounds WHERE gid=? AND i IN ("+",".join("?" for _ in part)+")",(gid,*part))
    def expand(self,x,p,kind,gid):
        s=self.s;db=self.db
        stamp=time.perf_counter()
        rec=db.execute("SELECT parent,phase,maxbudget,lap,pos,endpos,epoch FROM rr_groups WHERE id=?",(gid,)).fetchone()
        if rec is None:return
        parent,phase,mx,lap,pos,end,epoch=rec
        arr=s.read_events(gid)
        s._record58("group read",time.perf_counter()-stamp)
        stamp=time.perf_counter()
        marker=db.execute("SELECT 1 FROM v52_covered_groups WHERE gid=?",(gid,)).fetchone()
        fully=marker is not None
        known=set() if fully else s.cover59.known(gid)
        # A strict dominating cover can be applied before any lower-bound
        # computation: its proof is independent of the current group bound.
        # Do not register equal labels in this coarse pass.
        coarse=[]
        if end<=s._cover60_cap:
            coarse=list(range(end))
        if coarse:
            labels=[label(x,arr[i],s.max_rounds) for i in coarse]
            bad=s.cover52.dominated(labels)
            left=[j for j,bad0 in enumerate(bad) if not bad0 and labels[j] is not None]
            if left:
                other=s.cover59.local.dominated([labels[j] for j in left])
                for j,d in zip(left,other):bad[j]=d
            gone=[i for i,d in zip(coarse,bad) if d]
            s.stats["V60 coarse checked"]+=len(coarse)
            s.stats["V60 coarse dominated"]+=len(gone)
            s._record58("cover bulk strict",time.perf_counter()-stamp)
            if len(gone)==end:
                s.stats["V60 whole groups closed"]+=1
                s.drop_group(gid);return
        else:gone=[]
        stamp=time.perf_counter()
        bounds,alive=s.remaining(x,gid,arr,end)
        bounds=bounds.copy();alive &= bounds<s.best
        s._record58("group remaining",time.perf_counter()-stamp)
        if gone:
            active_gone=[i for i in gone if alive[i]]
            if active_gone:
                alive[active_gone]=False
                if not np.any(alive):
                    s.stats["V60 whole groups closed"]+=1
                    s.drop_group(gid);return
                stamp=time.perf_counter()
                self.mark_done_many(gid,active_gone)
                s._record58("cover bulk mark",time.perf_counter()-stamp)
        checked=set()
        def check(ids):
            stamp=time.perf_counter()
            ids=[int(i) for i in ids if int(i) not in checked and alive[int(i)]]
            if not ids:return
            checked.update(ids)
            labels=[label(x,arr[i],s.max_rounds) for i in ids]
            bad,registered=s.cover59.check(gid,ids,labels,fully,known)
            s.stats["V59 checked events"]+=len(ids)
            s.stats["V59 lazy registered events"]+=registered
            doomed=[i for i,drop in zip(ids,bad) if drop]
            if doomed:
                alive[doomed]=False
                s.stats["V59 covered events"]+=len(doomed)
                if np.any(alive):self.mark_done_many(gid,doomed)
                # If all are dead, the group is deleted in the same transaction.
            s._record58("cover selected events",time.perf_counter()-stamp)
        # Register/check only a small priority batch, never the whole old group.
        ids=np.flatnonzero(alive)
        if len(ids):
            if len(ids)>8:ids=ids[np.argpartition(bounds[ids],7)[:8]]
            check(ids)
        if fully:s.stats["V58 merged reward-group reads"]+=1
        else:s.stats["V59 lazy group visits"]+=1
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
        steps=0;refined=set();tail_checked=set()
        multi=os.getenv("SOLVER_V33_EVENT_BATCH","1")=="1"
        while steps<budget_steps and (steps==0 or time.monotonic()<deadline):
            alive &= bounds<s.best
            if not np.any(alive):break
            i=int(np.argmin(np.where(alive,bounds,np.inf)))
            if i not in checked:
                check([i])
                if not alive[i]:steps+=1;continue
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
                check(ids)
                ids=[j for j in ids if alive[j]]
                if i not in ids:steps+=1;continue
                stamp=time.perf_counter()
                exacts=s.exact_events_many(x,arr,ids)
                s._record58("event bounds",time.perf_counter()-stamp)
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
            stamp=time.perf_counter()
            grown=s.grow_one(gid,parent,phase,mx,b,kind,epoch)
            s._record58("catalog growth",time.perf_counter()-stamp)
            if grown:
                steps+=1;continue
            old=db.execute("SELECT last FROM rr_events WHERE gid=? AND i=?",(gid,i)).fetchone()
            last=unpack(old[0]) if old and old[0] is not None else None
            limit=min(32,max(1,budget_steps-steps))
            cid=s.catalog_for(gid)
            prebounds={}
            key=(i,last)
            if key not in tail_checked and group_floor<=getattr(s,"cert_lb",0.)+5.:
                stamp=time.perf_counter()
                tail_checked.add(key);tail=ranks(db,cid,b,last,129)
                s._record58("rank SQL",time.perf_counter()-stamp)
                s.stats["V27 tail probes"]+=1
                if 0<len(tail)<=128:
                    states=[g.State(m,row[0]-c,row[4],x.r+1,x.t+row[1]+1+.5*nn,(),x.m,int(row[5]) if x.m&(1<<13) else 0) for sc,nn,c,m,raw in tail]
                    nonterminal=[st for st in states if st.m!=ALL]
                    stamp=time.perf_counter()
                    lb_iter=iter(s.lower_many(nonterminal))
                    s._record58("tail bounds",time.perf_counter()-stamp)
                    vals=[st.t if st.m==ALL else next(lb_iter) for st in states]
                    prebounds={s._physical_batch_key(st):v for st,v in zip(states,vals) if st.m!=ALL}
                    lb=min(vals)
                    s.stats["V27 tail certificates"]+=1;s.stats["V27 tail candidates"]+=len(tail)
                    if lb>bounds[i]+1e-8:
                        bounds[i]=lb
                        db.execute("INSERT INTO v26_event_bounds VALUES(?,?,?) ON CONFLICT(gid,i) DO UPDATE SET lb=MAX(lb,excluded.lb)",(gid,i,lb))
                        s.stats["V27 tail raised"]+=1
                        if lb>=s.best:
                            self.mark_done(gid,i);alive[i]=False
                            s.stats["V27 tail pruned"]+=1
                        steps+=1;continue
                items=tail[:limit]
            else:
                stamp=time.perf_counter()
                items=ranks(db,cid,b,last,limit)
                s._record58("rank SQL",time.perf_counter()-stamp)
            s.stats["V26 rank queries"]+=1
            if not items:
                self.mark_done(gid,i);alive[i]=False
                s.stats["V26 event exhausted"]+=1;s.stats["结束奖励组"]+=1
                steps+=1;continue
            s.stats["V26 rank rows"]+=len(items)
            for _ in items:
                s.stats["排名复用"]+=1
            s.child_floor26=max(group_floor,float(bounds[i]))
            try:s.consume_many(x,kind,row,items,prebounds)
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
