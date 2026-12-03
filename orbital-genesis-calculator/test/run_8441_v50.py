"""V50: lazy exact decision certificate on the proof frontier only.
Never pays for the extra exact simulation during speculative child enqueue."""
import os
import numpy as np
from run_8441_v47 import Search as V47,run
from run_8441_v33 import spent,signature,INDEX
from exact_round_8441_v48 import batch_exact_round
import scheduler_8441_proof_v50 as scheduler
class Search(V47):
    def __init__(self,a,db):
        super().__init__(a,db)
        self._v50_maxlimit=float(os.getenv("SOLVER_V50_MAXLIMIT","350"))
        for k in ("V50 exact batches","V50 exact states","V50 exact raised","V50 exact excluded","V50 fallback"):
            self.stats.setdefault(k,0)
        print("V50 lazy exact proof-front certificates",flush=True)
    def proof_lower_many(self,states,old):
        T=self.best;out=list(old)
        if self.max_rounds:return self.lower_many(states)
        jobs=[];pos=[];fallback=[]
        for n,x in enumerate(states):
            base=x.t+self.finish_floor(x.m);limit=T-base
            if limit<=0:out[n]=max(out[n],base);continue
            if limit>self._v50_maxlimit:
                fallback.append(n);continue
            jobs.append((x.m,x.s,x.e,x.r,x.start,x.u,float(spent(x.m)),INDEX[signature(x.m)],limit))
            pos.append((n,base,limit))
        if fallback:
            for n,v in zip(fallback,self.lower_many([states[i] for i in fallback])):
                out[n]=max(out[n],v)
            self.stats["V50 fallback"]+=len(fallback)
        if jobs:
            cols=[np.asarray(c,dtype=np.int64 if i in (0,3,4,5,7) else np.float64) for i,c in enumerate(zip(*jobs))]
            v=batch_exact_round(*cols,self.round24.b,self.exact_dp,self.jump)
            self.stats["V50 exact batches"]+=1;self.stats["V50 exact states"]+=len(v)
            for (n,base,limit),b in zip(pos,v):
                q=T if b==limit else base+float(b)
                self.stats["V50 exact raised"]+=int(q>out[n]+1.e-8)
                self.stats["V50 exact excluded"]+=int(q>=T)
                out[n]=max(out[n],q)
        return out
if __name__=="__main__":run(base=Search,scheduler_module=scheduler,version=50)
