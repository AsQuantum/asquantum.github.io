"""Unified V25 bound evaluation. Preserve all V24 certificates below incumbent."""
import numpy as np
from relaxation_v17 import INDEX,signature

class Bounds:
    def __init__(self,search):
        self.s=search
        r=search.round24
        # Round DP already contains elementwise max of V17/V20/V21/V22.
        # Keep both independent older models; combine aligned grids once.
        self.b=r.b
        self.table=r.lb.copy()
        if np.array_equal(search.relax.b,self.b) and np.array_equal(search.relax2.b,self.b):
            self.table=np.maximum(self.table,search.relax.lb[:,None,None])
            self.table=np.maximum(self.table,search.relax2.lb[:,:,None])
            self.aligned=True
        else:self.aligned=False
        self.calls=0;self.old_skips=0;self.refinements=0;self.extra_pruned=0
    def state(self,x,paid,floor,eps):
        s=self.s;B=max(x.e,x.s+paid)
        i=min(len(self.b)-1,int(np.searchsorted(self.b,max(0.,B)+1e-7)))
        v=float(self.table[i,INDEX[signature(x.start)],min(40,x.r)])
        if not self.aligned:v=max(v,s.relax.value(B),s.relax2.value(B,x.start))
        base=x.t+floor
        lb=base+v-eps
        if lb>=s.best:return lb
        return max(lb,base+s.conditional23.value(x.m,x.r,B,x.start)-eps)
    def events(self,x,rows,paid,floor,eps):
        a=np.asarray(rows,dtype=float)
        if not len(a):return np.empty(0)
        s=self.s;e=np.maximum(a[:,4],a[:,0]+paid)
        base=x.t+floor+1+a[:,1]-eps
        i=np.minimum(len(self.b)-1,np.searchsorted(self.b,np.maximum(0.,e)+1e-7))
        v=self.table[i,INDEX[signature(x.m)],min(40,x.r+1)]
        if not self.aligned:v=np.maximum(v,np.maximum(s.relax.values(e),s.relax2.values(e,x.m)))
        out=base+v
        self.calls+=1
        if not np.any(out<s.best):self.old_skips+=1;return out
        out=s.conditional23.values(x.m,x.r+1,e,base,s.best,out,parts=4)
        if not np.any(out<s.best):self.old_skips+=1;return out
        before=s.conditional.calls;hits=s.conditional.hits
        out=s.conditional.values(x.m,x.r+1,e,base,s.best,out,parts=4)
        if hasattr(s,"stats"):
            s.stats["V17条件包络"]+=s.conditional.calls-before
            s.stats["V17包络复用"]+=s.conditional.hits-hits
        if s.best-10. <= float(np.min(out)) < s.best:
            self.refinements+=1
            tighter=s.conditional23.values(x.m,x.r+1,e,base,s.best,out,parts=8)
            self.extra_pruned+=int(np.count_nonzero((out<s.best)&(tighter>=s.best)))
            out=tighter
        return out
