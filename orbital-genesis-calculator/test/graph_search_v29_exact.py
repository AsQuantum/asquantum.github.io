"""V29: compact Chinese reporting and safe incumbent-based dispatch.
No changes to physics, state keys, reward ranks, or admissible bounds.
"""
from graph_search_v27_exact import *
import graph_search_v27_exact as v27
import graph_search_v26_exact as v26
from canonical_catalog_v28_trial import CanonicalCatalog
from report_v29 import Report
from event_frontier_v27 import EventFrontier
from dp_transitions_v28_trial import transitions_fast
import round_relaxation_v24_trial as round_dp
import scheduler_v29
import time

class Search(v27.Search):
    def __init__(self,a,db):
        self.inherited27=0.;self.report29=None
        # Validate before inherited initializers can touch the checkpoint.
        meta={k:unpack(v) for k,v in db.execute("SELECT k,v FROM meta WHERE k IN ('solver_revision','solver_schema','v27_signature','v28_signature','v29_signature')")}
        if meta.get("solver_schema")!=1 or meta.get("solver_revision") not in (28,29):
            raise ValueError("需要 V28 长期数据库或 V29 断点")
        prior=hashlib.sha256(b"".join((ROOT/n).read_bytes() for n in (
            "graph_search_v27_exact.py","event_frontier_v27.py","scheduler_v27.py","runtime_v27.py"))).hexdigest()
        if meta.get("v27_signature")!=prior:raise ValueError("V27 signature mismatch")
        prevsig=hashlib.sha256(b"".join((ROOT/n).read_bytes() for n in (
            "graph_search_v28_exact.py","canonical_catalog_v28_trial.py","connected_enum_v28.py","dp_transitions_v28_trial.py"))).hexdigest()
        if meta.get("v28_signature")!=prevsig:raise ValueError("V28 signature mismatch")
        sig=hashlib.sha256(b"".join((ROOT/n).read_bytes() for n in (
            "graph_search_v29_exact.py","report_v29.py","runtime_v29.py","scheduler_v29.py"))).hexdigest()
        if meta.get("v29_signature",sig)!=sig:raise ValueError("V29 signature mismatch")
        # Equivalent DP kernel; cached full V24 table remains valid.
        round_dp.transitions=transitions_fast
        # Skip V27's revision guard (it intentionally refuses newer revisions).
        v26.Search.__init__(self,a,db)
        for k in ("V27 tail probes","V27 tail certificates","V27 tail candidates","V27 tail raised","V27 tail pruned","V27 pathmax events","V28 canonical batches","V28 canonical new sets","V28 canonical expanded","V29 已证排除"):
            self.stats.setdefault(k,0)
        self.events26=EventFrontier(self)
        self.catalog=CanonicalCatalog(db,self.combo_score)
        self.setmeta("v29_signature",sig)
        self.setmeta("solver_revision",29)
        self.setmeta("v29_migration_done",True)
        self.best_name="best-route-exact.json" if a.db is None else "best-route-v29-"+Path(a.db).stem+".json"
        self.config.update(mode="canonical-proof-exact",scheduler="V29-compact-report")
        self.checkpoint()
    
    def init_bound(self):
        super().init_bound()
        # Baseline is the committed checkpoint, never zero on resume.
        self.report29=Report(self,self.args.log_seconds)
        self.report29.snapshot()

    def checkpoint(self):
        super().checkpoint()
        if self.report29 is not None:self.report29.snapshot()

    def progress(self,force=False):
        if self.report29 is not None:self.report29.emit(force)
        if self.seconds and time.monotonic()-self.started>=self.seconds:raise KeyboardInterrupt

    def run_queue(self):
        self.migrate();self.root_prepass();scheduler_v29.run(self)

    def grow_one(self,*args,**kw):
        a,b=self.catalog.edges,self.catalog.expanded
        pending=super().grow_one(*args,**kw)
        self.stats["V28 canonical batches"]+=1
        self.stats["V28 canonical new sets"]+=self.catalog.edges-a
        self.stats["V28 canonical expanded"]+=self.catalog.expanded-b
        return pending

if __name__=="__main__":
    from runtime_v29 import main
    main(Search,version=29,previous=28)
