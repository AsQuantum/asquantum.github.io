"""V26: best-first reward-event search with batched exact rank cursors."""
from graph_search_v25_exact import *
import graph_search_v25_exact as v25
from event_frontier_v26 import EventFrontier

class Search(v25.Search):
    def __init__(self,a,db):
        self.events26=None;self.child_floor26=0.
        super().__init__(a,db)
        sig=hashlib.sha256(b"".join((ROOT/n).read_bytes() for n in (
            "graph_search_v26_exact.py","event_frontier_v26.py","rank_batch_v26.py","runtime_v26.py"))).hexdigest()
        old=self.meta("v26_signature")
        if old is not None and old!=sig:raise ValueError("V26 signature mismatch")
        self.setmeta("v26_signature",sig)
        self.best_name="best-route-v26"+("-"+Path(a.db).stem if a.db else "")+".json"
        self.config.update(mode="best-event-exact",scheduler="V26-best-event")
        for k in ("V26 priority batches","V26 event tightened","V26 event pruned","V26 event exhausted","V26 rank queries","V26 rank rows"):self.stats.setdefault(k,0)
        self.events26=EventFrontier(self)
        self.setmeta("v26_migration_done",True);self.checkpoint()
    def lower(self,x):
        return max(super().lower(x),self.child_floor26)
    def remaining(self,x,gid,arr=None,end=None):
        bounds,alive=super().remaining(x,gid,arr,end)
        if self.events26 is None:return bounds,alive
        return self.events26.remaining(gid,bounds,alive)
    def drop_group(self,gid):
        if self.events26 is not None:self.events26.drop(gid)
        super().drop_group(gid)
    def expand(self,x,p,kind,gid):
        return self.events26.expand(x,p,kind,gid)

if __name__=="__main__":
    from runtime_v26 import main
    main(Search,version=26,previous=25)
