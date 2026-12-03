"""Exact event extraction in native code; original event order preserved."""
import numpy as np
from numba import njit
@njit(cache=True)
def events(trace,elapsed,best,passive,retain,cap=-1.,floor=0.):
    out=np.empty((len(trace),6),np.float64);n=0
    lastd=-1.;lastu=-1
    for i in range(len(trace)):
        tt,d,h,s,e,E,pre,u=trace[i]
        if d<=0:continue
        if cap>=0 and lastd>=cap:break
        ku=int(u) if retain else 0
        if (not passive or cap>=0) and d==lastd and ku==lastu:continue
        lastd=d;lastu=ku
        t=elapsed+tt+1.
        if t>=best:break
        if t+floor>=best:continue
        out[n,0]=s+d;out[n,1]=tt;out[n,2]=d;out[n,3]=h;out[n,4]=e+d;out[n,5]=int(u);n+=1
    return out[:n]
