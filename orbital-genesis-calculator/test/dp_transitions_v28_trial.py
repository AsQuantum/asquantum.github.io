import math
import numpy as np
from numba import njit
from relaxation_v17 import TOTAL
@njit(cache=True)
def transitions_fast(fixed,variable,passive,bs,lb,i,sidx,jmax,B,horizon):
    # lb[budget,reset signature,round]. The next round is min(r+1,40).
    # For a collapse the earliest end of each 1-second bucket is i-1;
    # a reset costs one additional second.
    for r in range(40,-1,-1):
        nr=min(r+1,40)
        factor=1.+r/10.
        out=float(horizon)
        prefix=np.empty(len(bs))
        filled=i
        best_prefix=np.inf
        for t in range(1,horizon+1):
            if t-1>=out:break
            if passive[t]>=TOTAL:
                out=min(out,float(t-1));break
            # variable stores a ceil-rounded reward at factor=1.
            # Multiplying that integer is deliberately optimistic.
            e=min(TOTAL,max(fixed[t],B+math.ceil(variable[t]*factor)))
            if e<=B:continue
            j=min(len(bs)-1,np.searchsorted(bs,e+1e-7))
            # DP must account for every reachable rounded budget, not
            # only the largest if an intermediate table is nonmonotone.
            # A reset at same rounded budget can change round/signature.
            if r<40 or sidx!=jmax:
                out=min(out,t+lb[i,jmax,nr])
            if j>i:
                for z in range(filled+1,j+1):
                    best_prefix=min(best_prefix,lb[z,jmax,nr])
                    prefix[z]=best_prefix
                filled=max(filled,j)
                out=min(out,t+prefix[j])
        lb[i,sidx,r]=out
