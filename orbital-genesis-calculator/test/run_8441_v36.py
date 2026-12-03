"""V36: larger complete-tail certificates defer expensive child materialization."""
import collections
from run_8441_v35 import Search as V35,run,scheduler
from event_frontier_8441_v36 import EventFrontier
class Search(V35):
    def __init__(self,a,db):
        super().__init__(a,db)
        self.events26=EventFrontier(self)
        self.tail_minimum=collections.OrderedDict()
        for key in ("V36 repeated tail avoided","V36 complete tail batches","V36 complete tail rows","V36 deferred rows"):
            self.stats.setdefault(key,0)
if __name__=="__main__":run(base=Search,scheduler_module=scheduler,version=36)
