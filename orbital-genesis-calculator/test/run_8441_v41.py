"""V41 global proof-aware group micro-yield with V40 math bounds."""
from run_8441_v40 import Search as V40,run
from event_frontier_8441_v41 import EventFrontier
import scheduler_8441_proof_v41 as scheduler
class Search(V40):
    def __init__(self,a,db):
        super().__init__(a,db)
        self.expansion_ceiling=float("inf")
        self.stats.setdefault("V41 group proof yields",0)
        self.events26=EventFrontier(self)
    def run_queue(self):
        self.migrate();self.root_prepass();scheduler.run(self)
if __name__=="__main__":run(base=Search,scheduler_module=scheduler,version=41)
