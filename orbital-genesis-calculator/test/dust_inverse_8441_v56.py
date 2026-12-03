"""Inverse of the integer dust reward. Real-arithmetic closed form,
plus adjacent binary64 crossing bracket using the unchanged reward function.
The bisection assumes monotonicity of the reference pow implementation.
"""
import math
import numpy as np
from numba import njit
from solve_trace_v8 import dust_reward

@njit(cache=True)
def real_threshold(d,dm,pre):
    if d<=0:return 0.
    return max(1e12,1e12*(d/(dm*(2. if pre else 1.)))**(25./3.))

@njit(cache=True)
def float_threshold(d,dm,pre):
    if d<=0:return 0.,0.
    if dust_reward(1e12,dm,pre)>=d:return np.nextafter(1e12,0.),1e12
    h=real_threshold(d,dm,pre)
    lo=max(1e12,h*(1.-1e-6));hi=h*(1.+1e-6)
    if dust_reward(lo,dm,pre)>=d:lo=1e12
    while dust_reward(hi,dm,pre)<d:hi*=2.
    while np.nextafter(lo,math.inf)<hi:
        mid=lo+(hi-lo)*.5
        if mid<=lo or mid>=hi:break
        if dust_reward(mid,dm,pre)>=d:hi=mid
        else:lo=mid
    return lo,hi

@njit(cache=True)
def audit_all():
    count=0;err=0.;bad=0
    for dm in (1.,2.,3.,7.2,14.4,30.):
        for pre in (False,True):
            for d in range(1,8442):
                lo,hi=float_threshold(d,dm,pre)
                if np.nextafter(lo,math.inf)!=hi or dust_reward(lo,dm,pre)>=d or dust_reward(hi,dm,pre)<d:bad+=1
                err=max(err,abs(hi-real_threshold(d,dm,pre))/hi)
                count+=1
    return count,bad,err
if __name__=='__main__':print(audit_all())
