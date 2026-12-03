"""V61 reuses idle simulation processes for read-only cover prefetch."""
import sys,time,os,collections
import run_8441_v60 as v60
import scheduler_8441_proof_v61 as scheduler
from event_frontier_8441_v61 import EventFrontier
from cover_prefetch_8441_v61 import prefetch,fingerprint
from graph_search_v25_exact import unpack
class Search(v60.Search):
    def __init__(self,a,db):
        self._pref61=collections.OrderedDict();self._jobs61={};self._inflight61=set();self._next61=0.
        self._last61=time.monotonic();self._prev61={}
        super().__init__(a,db)
        self._db61=db.execute("PRAGMA database_list").fetchone()[2]
        self._workers61=max(0,min(4,int(os.getenv("SOLVER_COVER_WORKERS","4")),a.workers-2))
        self.events26=EventFrontier(self)
        for k in ("V61 submitted groups","V61 returned groups","V61 cover hits","V61 cover misses"):self.stats.setdefault(k,0)
        print(f"V61 idle simulation workers: up to {self._workers61} read-only cover tasks; no extra processes",flush=True)
    def _cover61_take(self,gid,x,arr,end):
        key=(gid,x.m,x.r,x.t,end)
        hit=self._pref61.pop(key,None)
        if hit is not None and hit[0]==fingerprint(arr,end):
            self.stats["V61 cover hits"]+=1
            return hit[1]
        self.stats["V61 cover misses"]+=1
        return None
    def _cover61_poll(self,pool,ncalc):
        for future,jobs in list(self._jobs61.items()):
            if not future.done():continue
            self._jobs61.pop(future,None)
            self._inflight61.difference_update(jobs)
            try:result=future.result()
            except Exception:continue
            for key,digest,ids in result:
                self._pref61[key]=(digest,ids);self._pref61.move_to_end(key)
                self.stats["V61 returned groups"]+=1
            while len(self._pref61)>256:self._pref61.popitem(last=False)
        now=time.monotonic()
        slots=min(self._workers61,max(0,self.args.workers-ncalc-2))-len(self._jobs61)
        if slots<=0 or now<self._next61 or not self._db61:return
        self._next61=now+.2
        # Query only the closest groups. No queue rows are reserved or altered.
        rows=self.db.execute("SELECT data,cur FROM work WHERE kind=1 ORDER BY p,id LIMIT 64").fetchall()
        cached={key[:4] for key in self._pref61}
        todo=[]
        for blob,raw in rows:
            x=unpack(blob);job=(unpack(raw),x.m,x.r,x.t)
            if job in cached or job in self._inflight61:continue
            todo.append(job)
            if len(todo)>=slots*8:break
        for j in range(0,len(todo),8):
            jobs=tuple(todo[j:j+8])
            try:f=pool.submit(prefetch,self._db61,jobs,self.max_rounds,self._cover60_cap)
            except Exception:break
            self._jobs61[f]=jobs;self._inflight61.update(jobs)
            self.stats["V61 submitted groups"]+=len(jobs)
    def progress(self,force=False):
        super().progress(force)
        now=time.monotonic()
        if not hasattr(self,"_workers61") or now-self._last61<30:return
        keys=("V61 submitted groups","V61 returned groups","V61 cover hits","V61 cover misses")
        d=[self.stats.get(k,0)-self._prev61.get(k,0) for k in keys]
        print(f"  V61 worker cover | submitted {d[0]:,} / ready {d[1]:,} / hits {d[2]:,} / fallback {d[3]:,} | active {len(self._jobs61)}",flush=True)
        self._prev61={k:self.stats.get(k,0) for k in keys};self._last61=now
if __name__=="__main__":
    if "--kernel-check" in sys.argv:
        assert all(v60.v59.v58.v56.kernel_check())
        print("V61 scheduler and proof kernels imported")
    else:
        v60.v59.v58.v56.v55.v54.run(base=Search,scheduler_module=scheduler,version=52)
