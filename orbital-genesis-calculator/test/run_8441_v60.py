"""V60 bulk strict-cover elimination before reward-group lower bounds."""
import sys,time,os
import run_8441_v59 as v59
from event_frontier_8441_v60 import EventFrontier
class Search(v59.Search):
    def __init__(self,a,db):
        self._cover60_cap=max(8,min(8192,int(os.getenv("SOLVER_V60_COVER_CAP","2048"))))
        self._last60=time.monotonic();self._prev60={}
        super().__init__(a,db)
        self.events26=EventFrontier(self)
        for k in ("V60 coarse checked","V60 coarse dominated","V60 whole groups closed"):self.stats.setdefault(k,0)
        print(f"V60 bulk strict cover before bounds, cap {self._cover60_cap}; direct whole-group closure",flush=True)
    def progress(self,force=False):
        super().progress(force)
        now=time.monotonic()
        if not hasattr(self,"events26") or now-self._last60<30:return
        keys=("V60 coarse checked","V60 coarse dominated","V60 whole groups closed")
        d=[self.stats.get(k,0)-self._prev60.get(k,0) for k in keys]
        print(f"  V60 bulk cover | checked {d[0]:,} / dominated {d[1]:,} | whole groups closed {d[2]:,}",flush=True)
        self._prev60={k:self.stats.get(k,0) for k in keys};self._last60=now
if __name__=="__main__":
    if "--kernel-check" in sys.argv:
        assert all(v59.v58.v56.kernel_check())
        print("V60 imports verified")
    else:
        v59.v58.v56.v55.v54.run(base=Search,scheduler_module=v59.v58.v56.v55.v54.scheduler,version=52)
