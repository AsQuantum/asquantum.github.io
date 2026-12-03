"""Batch independent conditional V24 calls; only missing cache keys sent to native threads."""
import numpy as np
from numba import njit,prange
from conditional_fused_v30_trial import Fused24,fused_scan,parent_paths,C,INDEX,signature
@njit(parallel=True,cache=False)
def batch(ms,bs0,st,p,rf,ri,idx,bs,tab):
 out=np.empty(len(ms),np.float64)
 for i in prange(len(ms)):
  out[i]=fused_scan(ms[i],bs0[i],650,st[i],p[i],rf[i],bs,tab[:,:,ri[i]],idx[i])
 return out

class Parallel24(Fused24):
    def values(self,parent,rounds,e,base,T,existing,parts=4):
        out=existing.copy()
        if not len(e) or not np.any(out<T):return out
        paid=sum(C[i] for i in range(37) if parent>>i&1)
        st=signature(parent);r=min(40,rounds);bs=self.relax.b
        pending={};groups=[]
        for ids in np.array_split(np.arange(len(e)),min(parts,len(e))):
            if not len(ids) or not np.any(out[ids]<T):continue
            j=min(len(bs)-1,int(np.searchsorted(bs,max(paid,float(np.max(e[ids])))+1e-7)))
            key=(parent,r,j,st,False)
            if j==len(bs)-1:v=0.
            elif key in self.cache:self.hits+=1;v=self.cache[key]
            else:
                if key not in pending:
                    m=sum(1<<i for i,c in enumerate(parent_paths(parent)) if c<=bs[j]-paid)
                    pending[key]=(m,float(bs[j]),st,float(paid),min(5.,1+r/10.),min(40,r+1),INDEX[signature(m)])
                    self.calls+=1
                else:self.hits+=1
                groups.append((ids,key));continue
            out[ids]=np.maximum(out[ids],base[ids]+v)
        if pending:
            vals=list(pending.values())
            if len(vals)==1:
                m,b,st,p,f,rr,idx=vals[0]
                results=[fused_scan(m,b,self.horizon,st,p,f,bs,self.relax.lb[:,:,rr],idx)]
            else:
                cols=list(zip(*vals))
                args=[np.array(c,dtype=np.int64 if i in (0,2,5,6) else np.float64) for i,c in enumerate(cols)]
                # Production horizon is 650; retain scalar API for other horizons.
                if self.horizon==650:results=batch(*args,bs,self.relax.lb)
                else:results=[fused_scan(m,b,self.horizon,st,p,f,bs,self.relax.lb[:,:,rr],idx) for m,b,st,p,f,rr,idx in vals]
            values=dict(zip(pending,results))
            for key,v in values.items():
                if len(self.cache)>=150000:self.cache.clear()
                self.cache[key]=v
            for ids,key in groups:out[ids]=np.maximum(out[ids],base[ids]+values[key])
        return out
