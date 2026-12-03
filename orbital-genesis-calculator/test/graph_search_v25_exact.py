"""V25: unified bounds, lazy migration, modular scheduler, V24 compatibility."""
from graph_search_v24_exact import *
import graph_search_v24_exact as v24
from bounds_v25 import Bounds
from frontier_v25 import Frontier
import scheduler_v25

class Search(v24.Search):
    def __init__(self,a,db):
        self.engine25=None;self.frontier25=None
        # Only accept a completed V24 checkpoint. No silent model downgrade.
        row=db.execute("SELECT v FROM meta WHERE k='v24_migration_done'").fetchone()
        if not row or not unpack(row[0]):raise ValueError("Finish V24 migration first")
        super().__init__(a,db)
        self.engine25=Bounds(self)
        sig=hashlib.sha256(b"".join((ROOT/n).read_bytes() for n in (
            "graph_search_v25_exact.py","bounds_v25.py","frontier_v25.py","scheduler_v25.py","runtime_v25.py"))).hexdigest()
        old=self.meta("v25_signature")
        if old is not None and old!=sig:raise ValueError("V25 signature mismatch")
        self.setmeta("v25_signature",sig)
        self.best_name="best-route-v25"+("-"+Path(a.db).stem if a.db else "")+".json"
        self.config.update(mode="unified-exact",scheduler="V25-lazy-migration")
        for k in ("V25 migrated","V25 pruned","V25 events excluded","V25 bound calls","V25 old envelope skips","V25 adaptive groups","V25 adaptive events pruned"):self.stats.setdefault(k,0)
        self.frontier25=Frontier(self)
    def lower(self,x):
        if self.engine25 is None:return super().lower(x)
        return self.engine25.state(x,spent(x.m),self.finish_floor(x.m),EPS)
    def event_bounds(self,x,rows):
        if self.engine25 is None:return super().event_bounds(x,rows)
        return self.engine25.events(x,rows,spent(x.m),self.finish_floor(x.m),EPS)
    def refine_frontier(self,blocked,limit=128,seconds=.075):
        return self.frontier25.refine(blocked,min(limit,self.args.migration_batch),seconds)
    def select_work(self,kind,oldest,blocked):
        return self.frontier25.select(kind,oldest,blocked)
    def migrate(self):
        if self.frontier25.finished:return
        if self.meta("v25_warm_done"):return
        self.phase="V25 priority warmup"
        remaining=max(0,self.args.warm_migration-(self.meta("v25_warm_count") or 0))
        deadline=time.monotonic()+self.args.warm_seconds
        while remaining>0 and not self.frontier25.finished and time.monotonic()<deadline:
            n=self.frontier25.refine(limit=min(512,remaining),seconds=min(1.,max(0.,deadline-time.monotonic())))
            if not n:break
            remaining-=n;self.setmeta("v25_warm_count",self.args.warm_migration-remaining);self.checkpoint()
        self.setmeta("v25_warm_done",True);self.checkpoint()
        print("V25 priority warmup complete; normal search and migration now interleave",flush=True)
    def checkpoint(self):
        if self.engine25 is not None:
            self.stats["V25 bound calls"]+=self.engine25.calls
            self.stats["V25 old envelope skips"]+=self.engine25.old_skips
            self.stats["V25 adaptive groups"]+=self.engine25.refinements
            self.stats["V25 adaptive events pruned"]+=self.engine25.extra_pruned
            self.engine25.calls=self.engine25.old_skips=self.engine25.refinements=self.engine25.extra_pruned=0
        super().checkpoint()
    def run_queue(self):
        self.migrate()
        self.root_prepass()
        scheduler_v25.run(self)

if __name__=="__main__":
    from runtime_v25 import main
    main(Search)
