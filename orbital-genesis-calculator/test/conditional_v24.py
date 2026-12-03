"""One real-parent conditional optimistic round before the V17 DP.
The group bound is valid for every possible next purchase subset.
"""
import heapq,math
from functools import lru_cache
import numpy as np
from numba import njit
import graph_search_ranked_v5 as g
from relaxation_v17 import INDEX,signature,TOTAL
from relaxation_v22_trial import upper_curve
C=tuple(map(int,g.C))
@lru_cache(maxsize=100000)
def parent_paths(parent):
    # The purchased set is connected; its entire cost is already committed.
    d=[10**9]*37;q=[]
    for i in range(37):
        if parent>>i&1:d[i]=0;q.append((0,i))
    if not q:d[0]=C[0];q=[(C[0],0)]
    heapq.heapify(q)
    while q:
        c,i=heapq.heappop(q)
        if c!=d[i]:continue
        f=g.A[i]
        while f:
            b=f&-f;f-=b;j=b.bit_length()-1
            nd=c+(0 if parent>>j&1 else C[j])
            if nd<d[j]:d[j]=nd;heapq.heappush(q,(nd,j))
    return tuple(d)
@njit(cache=True)
def scan(tr,bs,lb,idx,B,horizon):
    out=float(horizon)
    for i in range(1,len(tr)):
        if tr[i,1]>=TOTAL:
            out=min(out,float(i-1));break
        # A positive collapse is the only transition to a new reset.
        # Starting B is rounded up: whenever an actual reward is positive,
        # the relaxed envelope must exceed B, or already reach TOTAL.
        if tr[i,0]>B or tr[i,0]>=TOTAL:
            e=min(TOTAL,tr[i,0])
            j=min(len(bs)-1,np.searchsorted(bs,e+1e-7))
            out=min(out,i+lb[j,idx])
        if i-1>=out:break
    return out
class Conditional:
    def __init__(self,relax=None,horizon=650):
        assert relax is not None;self.relax=relax;self.horizon=horizon
        self.cache={};self.hits=0;self.calls=0
    def value(self,parent,rounds,B,start=None,fixed=None):
        if fixed is None:fixed=start is not None
        if start is None:start=parent
        start=signature(start)
        paid=sum(C[i] for i in range(37) if parent>>i&1)
        j=min(len(self.relax.b)-1,int(np.searchsorted(self.relax.b,max(paid,B)+1e-7)))
        if j==len(self.relax.b)-1:return 0.
        b=float(self.relax.b[j]);r=min(40,rounds)
        k=(parent,r,j,start,fixed)
        if k in self.cache:self.hits+=1;return self.cache[k]
        self.calls+=1
        m=parent if fixed else sum(1<<i for i,c in enumerate(parent_paths(parent)) if c<=b-paid)
        tr=upper_curve(m,b,self.horizon,start,paid,min(5.,1+r/10.))
        bound=scan(tr,self.relax.b,self.relax.lb[:,:,min(40,r+1)],INDEX[signature(m)],b,self.horizon)
        # A valid current-round abstract continuation may also take a
        # same-budget reset: scan includes positive rewards rounded up.
        if len(self.cache)>=150000:self.cache.clear()
        self.cache[k]=bound
        return bound
    def values(self,parent,rounds,e,base,T,existing,parts=4):
        # Group upward by budget. First cheap coarse bound over entire group,
        # then split surviving rows to sharpen it, with a fixed work budget.
        out=existing.copy();active=np.flatnonzero(out<T)
        if not len(active):return out
        for ids in np.array_split(np.arange(len(e)),min(parts,len(e))):
            if not len(ids) or not np.any(out[ids]<T):continue
            B=float(np.max(e[ids]));h=self.value(parent,rounds,B)
            out[ids]=np.maximum(out[ids],base[ids]+h)
        return out
