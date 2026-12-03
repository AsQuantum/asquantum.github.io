import time,numpy as np
import relaxation_v17 as v
from relaxation_v20_trial import upper_curve
t=time.perf_counter()
old=v.Relaxation(650)
print('baseline loaded',time.perf_counter()-t,flush=True)
upper_curve(0,0.,2,0,0.,5.)
v.upper_curve=upper_curve
r=v.Relaxation(650,cache=False)
for b in (0,3,9,20,50,100,200,300,500,1000,3000,5000,8000):
 print('DP',b,old.value(b,0),r.value(b,0),flush=True)
print('DP time',time.perf_counter()-t,'min diff',np.min(r.lb-old.lb),flush=True)
