"""V48 exact-orbit conditional disjunction; experimental only."""
from functools import lru_cache
import math
import numpy as np
from numba import njit,prange
from pair_partition_8441_v48 import PREF,joint_costs
from conditional_fused_v30_trial import parent_paths,INDEX,signature
from round_dp_8441_v46 import fine_curve
from relaxation_v17 import TOTAL
@lru_cache(maxsize=30000)
def partition_orbits(parent,paid,B,parts):
    if not parent or not parent&1:raise ValueError("nonempty rooted parent required")
    cap=max(0,int(B-paid));paths=parent_paths(parent)
    cand=[i for i in PREF if not parent>>i&1 and paths[i]<=cap]
    cand.sort(key=lambda i:paths[i]/max(1,cap)-PREF.index(i)*.025,reverse=True)
    # Explicitly fix orbit 8 ownership whenever reachable. Root is already owned.
    if 17 in cand:cand.remove(17);cand.insert(0,17)
    chosen=tuple(sorted(cand[:2]))
    cuts=sorted(set([0,cap+1]+[(cap+1)*i//parts for i in range(1,parts)]))
    out=[]
    for flags in range(1<<len(chosen)):
        yes=tuple(i for k,i in enumerate(chosen) if flags>>k&1)
        no=tuple(i for k,i in enumerate(chosen) if not flags>>k&1)
        d=joint_costs(parent,yes,no)
        least=min(d)
        for low,end in zip(cuts,cuts[1:]):
            hi=end-1
            if least>hi:continue
            m=sum(1<<i for i,v in enumerate(d) if v<=hi)
            out.append((m,float(paid+max(low,least)),INDEX[signature(m)]))
    return tuple(dict.fromkeys(out))

@njit(cache=False)
def orbit_scan(m,B,st,paid,rf,ri,idx,bs,tab):
    # Use V46's proven mandatory-orbit envelope in each fixed-orbit class.
    q=.5
    tr=fine_curve(m,B,1300,st,paid,rf,q)
    best=650.
    for i in range(1,len(tr)):
        t=(i-1)*q
        if t>=best:break
        if tr[i,1]>=TOTAL:return min(best,t)
        e=tr[i,0]
        if e>B:
            j=min(len(bs)-1,np.searchsorted(bs,e+1e-7))
            best=min(best,1.+t+tab[j,idx,ri])
    return best
@njit(parallel=True,cache=False)
def batch_orbits(ms,bs0,st,p,rf,ri,idx,bs,tab):
    out=np.empty(len(ms),np.float64)
    for i in prange(len(ms)):
        out[i]=orbit_scan(ms[i],bs0[i],st[i],p[i],rf[i],ri[i],idx[i],bs,tab)
    return out
