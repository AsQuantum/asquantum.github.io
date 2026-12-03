"""V27: certificate propagation and bounded exact-tail refinement."""
from graph_search_v26_exact import *
import graph_search_v26_exact as v26
from event_frontier_v27 import EventFrontier
import scheduler_v27

class Search(v26.Search):
    def __init__(self,a,db):
        self.inherited27=0.
        row=db.execute("SELECT v FROM meta WHERE k='v26_signature'").fetchone()
        if not row:raise ValueError("Need a valid V26 checkpoint")
        rev=db.execute("SELECT v FROM meta WHERE k='solver_revision'").fetchone()
        if rev and unpack(rev[0])>27:raise ValueError("Checkpoint is from a newer solver; use the newer entry point")
        super().__init__(a,db)
        sig=hashlib.sha256(b"".join((ROOT/n).read_bytes() for n in (
            "graph_search_v27_exact.py","event_frontier_v27.py","scheduler_v27.py","runtime_v27.py"))).hexdigest()
        old=self.meta("v27_signature")
        if old is not None and old!=sig:raise ValueError("V27 signature mismatch")
        self.setmeta("v27_signature",sig)
        self.setmeta("solver_schema",1)
        self.setmeta("solver_revision",27)
        self.setmeta("v27_migration_done",True)
        self.best_name="best-route-exact.json" if a.db is None else "best-route-v27-"+Path(a.db).stem+".json"
        self.config.update(mode="proof-refinement-exact",scheduler="V27-pathmax-tail")
        for k in ("V27 tail probes","V27 tail certificates","V27 tail candidates","V27 tail raised","V27 tail pruned","V27 pathmax events"):self.stats.setdefault(k,0)
        self.events26=EventFrontier(self)
        self.checkpoint()
    def event_bounds(self,x,rows):
        b=super().event_bounds(x,rows)
        if self.inherited27:
            if hasattr(self,"stats"):
                self.stats["V27 pathmax events"]=self.stats.get("V27 pathmax events",0)+int(np.count_nonzero(b<self.inherited27))
            return np.maximum(b,self.inherited27)
        return b
    def goal(self,t,hist,kind):
        if self.inherited27 and t+1e-5<self.inherited27:
            raise RuntimeError("Existing certificate contradicts a feasible terminal path")
        return super().goal(t,hist,kind)
    def run_queue(self):
        self.migrate();self.root_prepass();scheduler_v27.run(self)

if __name__=="__main__":
    from runtime_v27 import main
    main(Search,version=27,previous=26)
