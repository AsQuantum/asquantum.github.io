"""V39 parent-conditional spend partition: a disjunction of safe envelopes."""
import numpy as np
from numba import njit,prange
from conditional_fused_v30_trial import fused_scan,parent_paths,signature,INDEX
from functools import lru_cache
@lru_cache(maxsize=100000)
def partition(parent,paid,B,parts):
    # Child purchases cost an integer c. Every feasible child belongs
    # to exactly one interval [low,high]. All its nodes need a path
    # costing at most high, and at least low dust must be spent.
    cap=max(0,int(B-paid))
    cuts=sorted(set([0,cap+1]+[(cap+1)*i//parts for i in range(1,parts)]))
    paths=parent_paths(parent);out=[]
    for low,end in zip(cuts,cuts[1:]):
        hi=end-1
        m=sum(1<<i for i,v in enumerate(paths) if v<=hi)
        out.append((m,float(paid+low),INDEX[signature(m)]))
    return tuple(out)
@njit(parallel=True,cache=False)
def batch_partition(ms,bs0,st,p,rf,ri,idx,bs,tab):
    out=np.empty(len(ms),np.float64)
    for i in prange(len(ms)):
        out[i]=fused_scan(ms[i],bs0[i],650,st[i],p[i],rf[i],bs,tab[:,:,ri[i]],idx[i])
    return out
