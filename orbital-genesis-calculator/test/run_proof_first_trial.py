from graph_search_v31_exact import Search
from runtime_v29 import main
import scheduler_proof_first_trial as scheduler
class Trial(Search):
    def run_queue(self):
        self.migrate();self.root_prepass();scheduler.run(self)
if __name__=="__main__":main(Trial,version=31,previous=30)
