"""V58 batch expansion overlay. No changed physics or proof thresholds."""
import sys,time
import run_8441_v56 as v56
from run_8441_v52 import Search as V52
from graph_search_v25_exact import pack,unpack,g,ALL
from event_frontier_8441_v58 import EventFrontier
class Search(V52):
    def __init__(self,a,db):
        self._children58=None;self._keys58=set();self._prebounds58={}
        self._profile58={};self._last58=time.monotonic();self._previous58={}
        super().__init__(a,db)
        self.events26=EventFrontier(self)
        for k in ("V58 merged reward-group reads","V58 reused tail bounds","V58 child bound batches","V58 child bound states"):
            self.stats.setdefault(k,0)
        print("V58 batched child bounds; single reward-group read; tail certificate reuse",flush=True)
    def _record58(self,name,elapsed):
        if hasattr(self,"_profile58"):
            self._profile58[name]=self._profile58.get(name,0.)+elapsed
    def progress(self,force=False):
        super().progress(force)
        now=time.monotonic()
        if not hasattr(self,"_profile58") or now-self._last58<30:return
        total=sum(self._profile58.values())
        if total>0:
            parts=" / ".join(f"{k} {v:.2f}s ({100*v/total:.0f}%)" for k,v in sorted(self._profile58.items(),key=lambda kv:-kv[1]))
            names=("V58 child bound batches","V58 child bound states","V58 reused tail bounds","V58 merged reward-group reads")
            delta=[self.stats.get(k,0)-self._previous58.get(k,0) for k in names]
            print(f"  V58 expansion breakdown {parts} | child bounds {delta[1]} states/{delta[0]} batches | tail reuse {delta[2]} | merged reads {delta[3]}",flush=True)
            self._previous58={k:self.stats.get(k,0) for k in names}
        self._profile58.clear();self._last58=now
    @staticmethod
    def _physical_batch_key(x):
        return (x.m,x.s,x.e,x.r,x.t,x.start,x.u)
    def expand(self,x,p,kind,gid):
        if not getattr(self,"_v52_ready",False) or kind!=1:return super().expand(x,p,kind,gid)
        return self.events26.expand(x,p,kind,gid)
    def consume_many(self,x,kind,row,items,prebounds=None):
        assert self._children58 is None
        self._children58=[];self._keys58.clear();self._prebounds58=prebounds or {}
        started=time.perf_counter()
        old=sum(self._profile58.get(k,0.) for k in ("child bounds","child SQLite")) if hasattr(self,"_profile58") else 0.
        try:
            for sc,nn,c,m,raw in items:self.consume(x,kind,row,m,c,unpack(raw))
            self._flush_children58()
        finally:
            self._children58=None;self._keys58.clear();self._prebounds58={}
            if hasattr(self,"_profile58"):
                new=sum(self._profile58.get(k,0.) for k in ("child bounds","child SQLite"))
                self._record58("child prefilter/history",max(0.,time.perf_counter()-started-(new-old)))
    def add_state(self,x,seed=False,history=None):
        if self._children58 is None:return super().add_state(x,seed,history)
        if x.t+self.finish_floor(x.m)>=self.best:
            self.stats["时间剪枝"]+=1;return
        if x.m==ALL:
            self._flush_children58()
            if history:x.hist=history()
            self.goal(x.t,x.hist,"collapse");return
        k=self.statekey(x)
        if k in self._keys58:self._flush_children58()
        if self.duplicate(k,x.t):
            self.stats["精确去重"]+=1
            if history:self.stats["V19延迟历史构建"]+=1
            return
        self._children58.append((x,k,seed,history))
        self._keys58.add(k)
    def _flush_children58(self):
        batch=self._children58
        if not batch:return
        self._children58=[];self._keys58.clear()
        vals=[None]*len(batch);jobs=[];indices=[]
        for i,(x,k,seed,history) in enumerate(batch):
            v=self._prebounds58.get(self._physical_batch_key(x))
            if v is not None:
                vals[i]=max(float(v),self.child_floor26)
                self.stats["V58 reused tail bounds"]+=1
            else:
                jobs.append(x);indices.append(i)
        if jobs:
            self.stats["V58 child bound batches"]+=1
            self.stats["V58 child bound states"]+=len(jobs)
            t=time.perf_counter()
            res=self.lower_many(jobs) if len(jobs)>1 else [self.lower(jobs[0])]
            self._record58("child bounds",time.perf_counter()-t)
            for i,v in zip(indices,res):vals[i]=v
        t=time.perf_counter()
        for (x,k,seed,history),lb in zip(batch,vals):
            self._insert_child58(x,k,seed,history,lb)
        self._record58("child SQLite",time.perf_counter()-t)
    def _insert_child58(self,x,k,seed,history,lb):
        if lb>=self.best:
            self.stats["松弛状态剪枝"]+=1;return
        if history:x.hist=history()
        self.db.execute("INSERT INTO seen VALUES(?,?) ON CONFLICT(k) DO UPDATE SET t=excluded.t",(k,x.t))
        self.remember(k,x.t)
        p=-1000.-x.r if seed else lb
        self.db.execute("INSERT INTO work(p,kind,data,cur,lb) VALUES(?,0,?,NULL,?)",(p,pack(x),lb))
        self.pending+=1;self.counts[0]+=1;self.stats["入队"]+=1

if __name__=="__main__":
    if "--kernel-check" in sys.argv:
        assert all(v56.kernel_check())
        print("V58 imports and V56 kernel aliases verified")
    else:
        v56.v55.v54.run(base=Search,scheduler_module=v56.v55.v54.scheduler,version=52)
