"""Finite boundary audit for the shared-count envelope versus independent counts."""
import math,numpy as np
from numba import njit
from relaxation_v22_trial import BUDGETS,COUNTS,UPGRADES,WELLS,shared_counts,base,growth,uc
@njit
def check():
    n=np.zeros(8,np.int64);U=np.zeros(10,np.int64)
    tested=0;bad=0;first=np.zeros(10)
    for gi in range(2):
      for oi in range(3):
       for retain in range(2):
        for free in range(2):
         for fast in range(2):
          # Each shared count/upgrade/well changes only at one of these thresholds.
          for si in range(4):
           o=si if si<=2 else 0
           if si<=2 and o>oi:continue
           f=fast if si==3 else 0
           for j in range(1,BUDGETS.shape[-1]):
            v=BUDGETS[gi,o,retain,free,f,j]
            if not np.isfinite(v) or v>=1e150:break
            E=v/(1.+1e-8)
            # Smallest representable E at which searchsorted admits threshold.
            while E*(1.+1e-8)<v:E=np.nextafter(E,np.inf)
            while np.nextafter(E,0.)*(1.+1e-8)>=v:E=np.nextafter(E,0.)
            buys,L=shared_counts(E,10*gi,oi+6,retain,free,fast,n,U)
            tested+=1
            fail=-1
            for i in range(oi+6):
             gift=10*gi if i<4 else 0
             old=max(gift,int(math.floor(math.log(growth[i]**gift+E*(1.+1e-8)*(growth[i]-1.)/base[i])/math.log(growth[i]))))
             if n[i]>old:fail=i;break
            if fail<0:
             for i in range(10):
              old=1 if retain or E>=uc[i]*(1.-1e-10) else 0
              if U[i]>old:fail=9+i;break
            gr=7. if fast else 10.
            oldL=max(0,int(math.floor(math.log(E*(1.+1e-8)/1000.)/math.log(gr)))+1) if free else max(0,int(math.floor(math.log(1.+E*(1.+1e-8)*(gr-1.)/1000.)/math.log(gr))))
            if fail<0 and L>oldL:fail=8
            if fail>=0:
             if bad==0:
              first[:]=np.array([gi,oi,retain,free,fast,si,j,E,fail,L],dtype=np.float64)
             bad+=1
    return tested,bad,first
print("thresholds",check(),flush=True)
