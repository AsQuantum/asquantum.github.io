"""V48 experiment: batched exact first-round certificates on V47 frontier."""
import os,collections
import numpy as np
from run_8441_v47 import Search as V47,run,scheduler
from run_8441_v33 import spent,signature,INDEX,EPS
from exact_round_8441_v48 import batch_exact_round
class Search(V47):
    def __init__(self,a,db):
        self._v48_ready=False
        super().__init__(a,db)
        self._v48_cache=collections.OrderedDict()
        self._v48_ready=True
        self._v48_maxlimit=float(os.getenv("SOLVER_V48_MAXLIMIT","350"))
        for k in ("V48 exact states","V48 exact hits","V48 exact stronger","V48 exact exclusions"):
            self.stats.setdefault(k,0)
        print("V48 batched exact first-round decision certificates",flush=True)
    def _state_entries(self,states):
        out=super()._state_entries(states)
        if not self._v48_ready or self.max_rounds:return out
        pending={};places=[];T=self.best
        for n,x in enumerate(states):
            b=out[n]
            if b>=T:continue
            base=x.t+self.finish_floor(x.m)
            limit=T-base
            if limit<=0 or limit>self._v48_maxlimit:continue
            key=(x.m,x.s,x.e,x.r,x.start,x.u,base,T,self.jump)
            v=self._v48_cache.get(key)
            if v is not None:
                self._v48_cache.move_to_end(key)
                self.stats["V48 exact hits"]+=1
                out[n]=max(b,v)
            elif len(states)>1:
                pending[key]=(x.m,x.s,x.e,x.r,x.start,x.u,float(spent(x.m)),INDEX[signature(x.m)],limit)
                places.append((n,key,base,b))
        if pending:
            cols=[np.asarray(c,dtype=np.int64 if i in (0,3,4,5,7) else np.float64) for i,c in enumerate(zip(*pending.values()))]
            v=batch_exact_round(*cols,self.round24.b,self.exact_dp,self.jump)
            self.stats["V48 exact states"]+=len(v)
            for key,value in zip(pending,v):
                base=key[6]
                # A deadline result is a capped lower bound, not a route.
                # Do not round a value smaller than the cap upward.
                absolute=T if value==T-base else base+float(value)
                self._v48_cache[key]=absolute
            for n,key,base,b in places:
                q=self._v48_cache[key]
                self.stats["V48 exact stronger"]+=int(q>b+1.e-8)
                self.stats["V48 exact exclusions"]+=int(q>=T)
                out[n]=max(b,q)
        while len(self._v48_cache)>150000:self._v48_cache.popitem(last=False)
        return out
if __name__=="__main__":run(base=Search,scheduler_module=scheduler,version=48)
