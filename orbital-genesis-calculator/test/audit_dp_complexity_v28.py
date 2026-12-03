import time
import numpy as np
from round_relaxation_v24_trial import transitions
from dp_transitions_v28_trial import transitions_fast
from relaxation_v17 import TOTAL
rng=np.random.default_rng(28)
for n in (64,128,256,512,1024,2048,4096):
    bs=np.linspace(0,TOTAL,n)
    horizon=650
    # Long-running stress case with a wide interval of reachable budgets.
    # Validates kernel equivalence even when curves and future values
    # are nonmonotone. This is not a full solver benchmark.
    lb=rng.uniform(350,600,(n,2,41));lb[-1]=0.
    i=0;sidx=1;jmax=0;B=bs[0]
    fixed=np.minimum(TOTAL-1,np.linspace(B,TOTAL*.65,horizon+1))
    variable=np.minimum(TOTAL-1,np.linspace(0,TOTAL*.07,horizon+1))
    passive=np.zeros(horizon+1)
    a=lb.copy();b=lb.copy()
    transitions(fixed,variable,passive,bs,a,i,sidx,jmax,B,horizon)
    transitions_fast(fixed,variable,passive,bs,b,i,sidx,jmax,B,horizon)
    assert np.array_equal(a,b)
    repeats=3
    t=time.perf_counter()
    for _ in range(repeats):transitions(fixed,variable,passive,bs,a,i,sidx,jmax,B,horizon)
    old=(time.perf_counter()-t)/repeats
    t=time.perf_counter()
    for _ in range(repeats):transitions_fast(fixed,variable,passive,bs,b,i,sidx,jmax,B,horizon)
    new=(time.perf_counter()-t)/repeats
    print("GRID",n,"old_ms",old*1000,"new_ms",new*1000,"speed",old/new,flush=True)
for k in range(100):
    n=int(rng.integers(5,150));bs=np.linspace(0,TOTAL,n);i=int(rng.integers(n-1));B=bs[i]
    horizon=80;lb=rng.uniform(0,150,(n,3,41));lb[-1]=0
    fixed=rng.uniform(B,TOTAL,horizon+1);variable=rng.uniform(0,TOTAL-B,horizon+1);passive=rng.uniform(0,TOTAL,horizon+1)
    a=lb.copy();b=lb.copy();sidx=int(rng.integers(3));jmax=int(rng.integers(3))
    transitions(fixed,variable,passive,bs,a,i,sidx,jmax,B,horizon)
    transitions_fast(fixed,variable,passive,bs,b,i,sidx,jmax,B,horizon)
    assert np.array_equal(a,b)
print("RANDOM KERNEL EQUIVALENCE 100 PASS",flush=True)
