"""V44 exact/optimistic DP overlay; existing durable frontier unchanged."""
import os,bisect,hashlib
from pathlib import Path
import numpy as np
from run_8441_v42 import Search as V42,run,scheduler
from run_8441_v33 import spent,EPS,signature,INDEX
from fixed_mask_8441_v38 import fixed_scan,batch_fixed
from run_8441_perf import ROOT
from relaxation_v17 import TOTAL
HERE=Path(__file__).resolve().parent
def load_dp():
    path=HERE/'bound-v44-0.5-450.npz'
    sig=hashlib.sha256((HERE/'round_dp_8441_v44.py').read_bytes()+(HERE/'bound-v43-intersect-650.npz').read_bytes()+(ROOT/'bound-v24-round-650.npz').read_bytes()).hexdigest()
    with np.load(path,allow_pickle=False) as d:
        if str(d['signature'])!=sig:raise ValueError('V44 DP signature mismatch')
        b=d['budget'].copy();exact=d['exact'].copy();opt=d['optimistic'].copy()
    if b[0]!=0 or b[-1]!=TOTAL or not np.all(np.diff(b)>0):raise ValueError('Invalid V44 budget grid')
    if exact.shape!=(len(b),16,41) or opt.shape!=exact.shape or not np.all(np.isfinite(exact)) or not np.all(np.isfinite(opt)):raise ValueError('Invalid V44 DP')
    if np.any(np.diff(opt,axis=0)>1.e-9):raise ValueError('V44 optimistic DP not budget-monotone')
    return b,exact,opt
class Search(V42):
    def __init__(self,a,db):
        self._v44_ready=False
        b,exact,opt=load_dp()
        super().__init__(a,db)
        self.exact_dp=exact
        self.round24.b=b;self.round24.lb=opt
        self.engine25.b=b;self.engine25.table=exact;self.engine25.aligned=False
        self._grid=tuple(map(float,b))
        self.conditional23.cache.clear();self.fixed_cache.clear();self.raw_lbs.clear()
        self.memo_single.clear();self.spend_cache.clear();self.bounds_hot.clear();self.bounds_bytes=0;self.prefetched.clear()
        self._v44_ready=True
        print('V44 DP: exact reset-signature and optimistic projection,',len(b),'budget points, 0.5s bins',flush=True)
    def _state_entries(self,states):
        if not getattr(self,'_v44_ready',False):return super()._state_entries(states)
        # Exact Bounds.state arithmetic; pathmax applied separately.
        s=self.engine25;c=self.conditional23;T=self.best
        values=[None]*len(states);pending={};placement=[]
        cache=self.raw_lbs
        for n,x in enumerate(states):
            paid=spent(x.m);B=max(x.e,x.s+paid);r=min(40,x.r);st=signature(x.start)
            key=(x.m,x.t,r,x.start,B,T)
            raw=cache.get(key)
            if raw is not None:
                cache.move_to_end(key);self.stats["V33 state cache hits"]+=1
                values[n]=raw;continue
            base=x.t+self.finish_floor(x.m)
            i=min(len(self._grid)-1,bisect.bisect_left(self._grid,max(0.,B)+1e-7))
            v=float(s.table[i,INDEX[st],r])
            if not s.aligned:v=max(v,self.relax.value(B),self.relax2.value(B,x.start))
            raw=base+v-EPS
            if raw<T:
                j=min(len(self._grid)-1,bisect.bisect_left(self._grid,max(paid,B)+1e-7))
                k=(x.m,r,j,st,True)
                if j==len(self._grid)-1:raw=max(raw,base-EPS)
                elif k in self.fixed_cache:
                    c.hits+=1;raw=max(raw,base+self.fixed_cache[k]-EPS)
                else:
                    if k not in pending:
                        pending[k]=(x.m,self._grid[j],st,float(paid),min(5.,1+r/10.),min(40,r+1),INDEX[signature(x.m)])
                        c.calls+=1
                    else:c.hits+=1
                    placement.append((n,key,k,base,raw));continue
            values[n]=raw;cache[key]=raw
        if pending:
            vals=list(pending.values())
            if len(vals)>1 and c.horizon==650:
                cols=[np.array(col,dtype=np.int64 if i in (0,2,5,6) else np.float64) for i,col in enumerate(zip(*vals))]
                result=batch_fixed(*cols,c.relax.b,self.exact_dp)
            else:
                result=[fixed_scan(m,B,c.horizon,st,p,f,c.relax.b,self.exact_dp[:,:,r],idx) for m,B,st,p,f,r,idx in vals]
            self.stats["V33 native state keys"]+=len(vals)
            cert=dict(zip(pending,result))
            for k,v in cert.items():
                if len(self.fixed_cache)>=150000:self.fixed_cache.clear()
                self.fixed_cache[k]=v
            for n,key,k,base,raw in placement:
                raw=max(raw,base+cert[k]-EPS)
                values[n]=raw;cache[key]=raw
        while len(cache)>100000:cache.popitem(last=False)
        return values
if __name__=='__main__':run(base=Search,scheduler_module=scheduler,version=44)
