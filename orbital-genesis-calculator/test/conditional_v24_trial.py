"""Intersect parent reachability with global Steiner spending classes."""
from conditional_v23 import Conditional as Old,parent_paths,scan,C
from relaxation_v17 import INDEX,signature,TOTAL
from relaxation_v22_trial import upper_curve
from functools import lru_cache
import numpy as np

@lru_cache(maxsize=100000)
def spent(m):return sum(C[i] for i in range(37) if m>>i&1)

class Conditional(Old):
    def __init__(self,relax,horizon=650,mode="classes"):
        super().__init__(relax,horizon)
        self.mode=mode
        self.curves=0
    def value(self,parent,rounds,B,start=None,fixed=False):
        if start is None:start=parent
        start=signature(start)
        paid=spent(parent)
        j=min(len(self.relax.b)-1,int(np.searchsorted(self.relax.b,max(paid,B)+1e-7)))
        if j==len(self.relax.b)-1:return 0.
        b=float(self.relax.b[j]);r=min(40,rounds)
        k=(parent,r,j,start,fixed)
        if k in self.cache:self.hits+=1;return self.cache[k]
        self.calls+=1
        m=sum(1<<i for i,c in enumerate(parent_paths(parent)) if c<=b-paid)
        if fixed:
            classes=((parent,paid),)
        else:
            # Each actual next mask is a subset of one Steiner class
            # AND the parent-relative reachability mask. Lower paid bound
            # is valid independently for both restrictions.
            classes=set()
            for mm,p in self.relax.groups[j]:
                if parent&~mm:continue
                mm &= m
                classes.add((mm,max(p,paid)))
            if not classes:classes={(m,paid)}
            # Eliminate classes dominated by a superset with no higher cost.
            classes=sorted(classes,key=lambda x:(x[1],-x[0].bit_count()))
            keep=[]
            for mm,p in classes:
                if not any(mm&~om==0 for om,op in keep):keep.append((mm,p))
            classes=keep
        bound=float(self.horizon)
        for mm,p in classes:
            tr=upper_curve(mm,b,self.horizon,start,p,min(5.,1+r/10.))
            self.curves+=1
            h=scan(tr,self.relax.b,self.relax.lb,INDEX[signature(mm)],b,self.horizon)
            bound=min(bound,h)
        if len(self.cache)>=150000:self.cache.clear()
        self.cache[k]=bound
        return bound
    def values(self,parent,rounds,e,base,T,existing,parts=4):
        return super().values(parent,rounds,e,base,T,existing,parts)
