"""V59 on-demand old reward-group dominance; durable V52 schema unchanged."""
import sys,time
import run_8441_v58 as v58
from event_cover_8441_v59 import LazyCover
from event_frontier_8441_v59 import EventFrontier
class Search(v58.Search):
    def __init__(self,a,db):
        self._last59=time.monotonic();self._prev59={}
        super().__init__(a,db)
        self.cover59=LazyCover(db,self.cover52)
        self.events26=EventFrontier(self)
        for k in ("V59 checked events","V59 lazy registered events","V59 covered events","V59 lazy group visits"):self.stats.setdefault(k,0)
        print("V59 lazy reward-event dominance; no full old-group migration",flush=True)
    def drop_group(self,gid):
        if hasattr(self,"cover59"):self.cover59.drop(gid)
        return super().drop_group(gid)
    def progress(self,force=False):
        super().progress(force)
        now=time.monotonic()
        if not hasattr(self,"cover59") or now-self._last59<30:return
        keys=("V59 checked events","V59 lazy registered events","V59 covered events","V59 lazy group visits")
        d=[self.stats.get(k,0)-self._prev59.get(k,0) for k in keys]
        print(f"  V59 lazy cover | checked {d[0]:,} / registered {d[1]:,} / dominated {d[2]:,} | old group visits {d[3]:,}",flush=True)
        self._prev59={k:self.stats.get(k,0) for k in keys};self._last59=now
if __name__=="__main__":
    if "--kernel-check" in sys.argv:
        assert all(v58.v56.kernel_check())
        print("V59 imports and V56 kernels verified")
    else:
        v58.v56.v55.v54.run(base=Search,scheduler_module=v58.v56.v55.v54.scheduler,version=52)
