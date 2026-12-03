"""V52 exact event-cover proof overlay, compatible with earlier queue."""
import math,zlib
import numpy as np
from run_8441_v51 import Search as V51,run,scheduler
from run_8441_v33 import g
from graph_search_v25_exact import pack
from event_cover_8441_v52 import EventCover,label
class Search(V51):
    def __init__(self,a,db):
        self._v52_ready=False
        super().__init__(a,db)
        self.cover52=EventCover(db);db.commit()
        for k in ("V52 registered events","V52 dominated new events","V52 redundant existing events","V52 groups covered","V52 group fully covered"):
            self.stats.setdefault(k,0)
        self._v52_ready=True
        print("V52 exact integer-resource subset/time dominance; durable event cover",flush=True)
    def _make_certified_group(self,x,arr,bounds):
        if not self._v52_ready:return super()._make_certified_group(x,arr,bounds)
        arr=np.asarray(arr,dtype="<f8");bounds=np.asarray(bounds,dtype=float)
        labels=[label(x,row,self.max_rounds) for row in arr]
        good=np.asarray(self.cover52.register(labels),dtype=bool)
        self.stats["V52 registered events"]+=int(np.count_nonzero(good))
        self.stats["V52 dominated new events"]+=int(np.count_nonzero(~good))
        if not np.any(good):
            self.stats["V52 group fully covered"]+=1;return
        arr=arr[good];bounds=bounds[good]
        # Same V32 durable schema and transaction; mark this group covered
        # at insertion so its equal-time record cannot eliminate itself.
        phase=0 if x.r<2 else 1
        remain=sum(g.C[j] for j in range(37) if not x.m>>j&1)
        mx=min(remain,math.floor(float(np.max(arr[:,0]))))
        blob=zlib.compress(arr.tobytes(),1)
        epoch=self.db.execute("SELECT COALESCE(MAX(id),0) FROM learned").fetchone()[0]
        gid=self.db.execute("INSERT INTO rr_groups(parent,phase,maxbudget,endpos,events,epoch) VALUES(?,?,?,?,?,?)",(x.m,phase,mx,len(arr),blob,epoch)).lastrowid
        self.cache_events(gid,arr)
        self.db.execute("INSERT INTO rr_sets(gid,mask,c,n,score,purchase,eligible) VALUES(?,?,0,0,0,?,?)",(gid,x.m,pack(()),self.eligible(x.m,1)))
        self.db.execute("INSERT INTO v15_group_bounds VALUES(?,?)",(gid,float(np.min(bounds))))
        self.db.execute("INSERT INTO v52_covered_groups VALUES(?)",(gid,))
        self._remember_bounds(gid,bounds)
        self.stats["缓存组合"]+=1;self.stats["奖励事件"]+=len(arr)
        self.stats["V32 reused group arrays"]+=1;self.stats["V32 removed duplicate bounds"]+=2
        self.put(float(np.min(bounds)),1,x,gid)
    def expand(self,x,p,kind,gid):
        if not self._v52_ready or kind!=1:return super().expand(x,p,kind,gid)
        row=self.db.execute("SELECT endpos FROM rr_groups WHERE id=?",(gid,)).fetchone()
        if row is not None:
            end=row[0];arr=self.read_events(gid)
            marker=self.db.execute("SELECT 1 FROM v52_covered_groups WHERE gid=?",(gid,)).fetchone()
            if marker is None:
                # Lazy migration of old groups; no reconstruction or restart.
                done={i for i, in self.db.execute("SELECT i FROM rr_events WHERE gid=? AND done=1",(gid,))}
                ids=[i for i in range(end) if i not in done]
                labels=[label(x,arr[i],self.max_rounds) for i in ids]
                good=self.cover52.register(labels)
                self.db.execute("INSERT INTO v52_covered_groups VALUES(?)",(gid,))
                self.stats["V52 groups covered"]+=1
                self.stats["V52 registered events"]+=sum(good)
                for i,keep in zip(ids,good):
                    if not keep:
                        self.events26.mark_done(gid,i)
                        self.stats["V52 redundant existing events"]+=1
            else:
                # Check only the current low-bound events for newly arrived
                # strict dominators. Never self-eliminate an equal label.
                bounds,alive=self.remaining(x,gid,arr,end)
                ids=np.flatnonzero(alive&(bounds<self.best))
                if len(ids):
                    if len(ids)>8:ids=ids[np.argpartition(bounds[ids],7)[:8]]
                    bad=self.cover52.dominated([label(x,arr[i],self.max_rounds) for i in ids])
                    for i,drop in zip(ids,bad):
                        if drop:
                            self.events26.mark_done(gid,int(i))
                            self.stats["V52 redundant existing events"]+=1
        return super().expand(x,p,kind,gid)
    def drop_group(self,gid):
        if getattr(self,"_v52_ready",False):self.db.execute("DELETE FROM v52_covered_groups WHERE gid=?",(gid,))
        return super().drop_group(gid)
if __name__=="__main__":run(base=Search,scheduler_module=scheduler,version=52)
