"""V34 global best-bound scheduler trial; original model untouched."""
from run_8441_v33 import Search as V33,run
import scheduler_8441_proof as scheduler
class Search(V33):
    def run_queue(self):
        self.migrate();self.root_prepass();scheduler.run(self)
if __name__=="__main__":run(base=Search,scheduler_module=scheduler,version=34)
