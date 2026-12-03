"""V48 trial: exact first-round trace + relaxed backward DP deadline certificate.
No writes to production or search databases. Uses the frozen integrator."""
from run_8441_perf import ROOT
from solve_trace_v8 import trace_segment,DT
from numba import njit,prange
import math,numpy as np
from run_8441_v33 import EPS
@njit(cache=False)
def exact_round(m,S,e,r,start,u,paid,idx,limit,bs,tab,jump):
    # limit excludes all remaining star purchases. The worker integrates
    # whole 256-step blocks, then slices by the true deadline.
    if S+paid>=bs[-1]:return 0.
    if limit<=0:return 0.
    flow=2.53*(1.25 if m>>28&1 else 1.)
    req=max(0,int(limit*flow/DT+1e-10))
    steps=((req+255)//256)*256
    tr,_=trace_segment(m,S,e,r,False,steps,np.empty(0),jump,start,u)
    best=limit
    nr=min(40,r+1)
    for k in range(len(tr)):
        tt,d,_,s,earned=tr[k,:5]
        if tt>limit+1e-10:break
        if tt-EPS>=best:break
        if s+paid>=bs[-1]:
            best=min(best,max(0.,tt-EPS));break
        if d<=0 or tt+1.-EPS>=best:continue
        B=max(earned+d,s+d+paid)
        j=min(len(bs)-1,np.searchsorted(bs,B+1e-7))
        # Exact reset signature, purchases in next round abstracted.
        best=min(best,max(0.,tt+1.+tab[j,idx,nr]-EPS))
    return best
@njit(parallel=True,cache=False)
def batch_exact_round(ms,S,e,r,start,u,paid,idx,limit,bs,tab,jump):
    ret=np.empty(len(ms),dtype=np.float64)
    for i in prange(len(ms)):
        ret[i]=exact_round(ms[i],S[i],e[i],r[i],start[i],u[i],paid[i],idx[i],limit[i],bs,tab,jump)
    return ret
