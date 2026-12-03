"""V62 fixes the actual dispatch entry; V61 prefetch is now executed."""
import sys,time
import run_8441_v61 as v61
scheduler=v61.scheduler
class Search(v61.Search):
    def __init__(self,a,db):
        super().__init__(a,db)
        # Existing queue stats are cumulative. First period must use the
        # restored baseline rather than pretend older work happened now.
        groups=(
            ("_previous58",("V58 child bound batches","V58 child bound states","V58 reused tail bounds","V58 merged reward-group reads")),
            ("_prev59",("V59 checked events","V59 lazy registered events","V59 covered events","V59 lazy group visits")),
            ("_prev60",("V60 coarse checked","V60 coarse dominated","V60 whole groups closed")),
            ("_prev61",("V61 submitted groups","V61 returned groups","V61 cover hits","V61 cover misses")),
        )
        for name,keys in groups:setattr(self,name,{k:self.stats.get(k,0) for k in keys})
        now=time.monotonic()
        self._last58=self._last59=self._last60=self._last61=now
        self._profile58.clear()
    def run_queue(self):
        self.migrate();self.root_prepass()
        print("V62 active scheduler: V61 idle-worker cover prefetch",flush=True)
        return scheduler.run(self)
if __name__=="__main__":
    if "--kernel-check" in sys.argv:
        assert all(v61.v60.v59.v58.v56.kernel_check())
        # Check actual dispatch, not just imports.
        s=Search.__new__(Search);calls=[]
        s.migrate=lambda:calls.append("migrate")
        s.root_prepass=lambda:calls.append("root")
        old=scheduler.run
        try:
            scheduler.run=lambda obj:calls.append("v61_scheduler")
            s.run_queue()
        finally:scheduler.run=old
        assert calls==["migrate","root","v61_scheduler"],calls
        print("V62 actual queue dispatch verified")
    else:
        v61.v60.v59.v58.v56.v55.v54.run(base=Search,scheduler_module=scheduler,version=52)
