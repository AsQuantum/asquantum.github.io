"""V47 batch proof-front rekeying with V46 stronger global DP."""
from run_8441_v46 import Search as V46,run
import scheduler_8441_proof_v47 as scheduler
class Search(V46):
    def __init__(self,a,db):
        super().__init__(a,db)
        for key in ("V47 rekey batches","V47 rekey candidates","V47 rekey raised","V47 rekey certified exclusions"):
            self.stats.setdefault(key,0)
    def run_queue(self):
        self.migrate();self.root_prepass();scheduler.run(self)
if __name__=="__main__":run(base=Search,scheduler_module=scheduler,version=47)
