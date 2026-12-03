"""V49 trial: exact small-disjunction deadline certificates before catalog expansion."""
import os,collections,math
from functools import lru_cache
from itertools import islice
import numpy as np
from run_8441_v48 import Search as V48,run,scheduler
from run_8441_v33 import spent,signature,INDEX,g
from exact_round_8441_v48 import batch_exact_round

@lru_cache(maxsize=30000)
def small_sets(parent,budget,cap):
    choices=tuple(islice(g.combinations(parent,budget),cap+1))
    return choices if len(choices)<=cap else None

class Search(V48):
    def __init__(self,a,db):
        self._v49_ready=False
        super().__init__(a,db)
        self._v49_ready=True
        self._v49_cache=collections.OrderedDict()
        self._v49_cap=max(1,min(256,int(os.getenv("SOLVER_V49_CAP","64"))))
        for k in ("V49 exact groups","V49 exact children","V49 exact group hits","V49 group tightened","V49 group excluded"):
            self.stats.setdefault(k,0)
        print("V49 exact small purchase disjunction, cap",self._v49_cap,flush=True)
    def exact_events_many(self,x,arr,ids):
        out=super().exact_events_many(x,arr,ids)
        if not self._v49_ready or self.max_rounds:return out
        vals=list(out);T=self.best
        jobs=[];ranges=[]
        p=spent(x.m)
        for n,i in enumerate(ids):
            if vals[n]>=T:continue
            row=tuple(map(float,arr[i]))
            base=x.t+row[1]+1.+self.finish_floor(x.m)
            limit=T-base
            if limit<=0 or limit>self._v48_maxlimit:continue
            key=(x.m,x.r,x.t,row,T,self.jump)
            hit=self._v49_cache.get(key)
            if hit is not None:
                vals[n]=max(vals[n],hit);self._v49_cache.move_to_end(key)
                self.stats["V49 exact group hits"]+=1;continue
            choices=small_sets(x.m,math.floor(row[0]),self._v49_cap)
            if not choices:continue
            if any(m==g.ALL for m,c,o in choices):continue
            r=x.r+1;u=int(row[5]) if x.m&(1<<13) else 0
            begin=len(jobs)
            jobs.extend((m,row[0]-c,row[4],r,x.m,u,float(p+c),INDEX[signature(m)],limit) for m,c,o in choices)
            ranges.append((begin,len(jobs),n,key,base,limit))
        if jobs:
            cols=[np.asarray(c,dtype=np.int64 if i in (0,3,4,5,7) else np.float64) for i,c in enumerate(zip(*jobs))]
            v=batch_exact_round(*cols,self.round24.b,self.exact_dp,self.jump)
            self.stats["V49 exact groups"]+=len(ranges);self.stats["V49 exact children"]+=len(jobs)
            for begin,end,n,key,base,limit in ranges:
                value=float(np.min(v[begin:end]))
                q=T if value==limit else base+value
                self._v49_cache[key]=q
                self.stats["V49 group tightened"]+=int(q>vals[n]+1.e-8)
                self.stats["V49 group excluded"]+=int(q>=T)
                vals[n]=max(vals[n],q)
        while len(self._v49_cache)>100000:self._v49_cache.popitem(last=False)
        return vals
if __name__=="__main__":run(base=Search,scheduler_module=scheduler,version=49)
