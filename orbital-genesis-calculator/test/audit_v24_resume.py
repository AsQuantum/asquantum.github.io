import sqlite3,pickle,math,time,random
from pathlib import Path
import numpy as np
import graph_search_v24_exact as v
from conditional_v24 import Conditional
from relaxation_v22_trial import upper_curve
from solve_event_v5 import sim
t=time.perf_counter()
r=v.load_round(v.v23.v22.shared_relaxation())
c=Conditional(r)
if Path('bound-v24-round-trial.npz').exists():
 with np.load('bound-v24-round-trial.npz') as d:
  assert np.array_equal(r.lb,d['lb'])
print('ROUND TABLE REPRODUCED',r.lb.shape,r.lb.nbytes,flush=True)
# Validate scaled first-round envelopes against explicitly simulated factors.
rng=random.Random(24);seen=0
for _ in range(1000):
 i=rng.randrange(len(r.b)-1);B=float(r.b[i])
 m,p=rng.choice(r.groups[i]);start=v.v23.v22.v21.r17.signature(r.mask[i])
 rounds=rng.randrange(41);factor=1+rounds/10.
 passive=(m>>8)&127==127 and B>=1180
 a=upper_curve(m,B,120,start,float(p),5. if passive else 1.)
 b=upper_curve(m,B,120,start,float(p),factor)
 if not passive and m>>30&1:a[:,0]=np.minimum(v.v23.v22.v21.r17.TOTAL,B+np.ceil((a[:,0]-B)*factor))
 assert np.all(a+1e-7>=b),(i,m,p,rounds)
 seen+=1
print('ROUND SCALING PASS',seen,flush=True)
with sqlite3.connect(Path('search-v23-exact.sqlite').resolve().as_uri()+'?mode=ro',uri=True) as db:
 T,h=pickle.loads(db.execute("SELECT v FROM meta WHERE k='record'").fetchone()[0])
x=v.g.State(0,0.,0.,0,0.,())
for rec in h:
 B=max(x.e,x.s+v.spent(x.m));floor=.5*(37-x.m.bit_count())
 assert x.t+floor+max(r.value(B,x.start,x.r),c.value(x.m,x.r,B,x.start))<=T+1e-6,(x.r,x.m,B)
 m,cost=v.g.valid_order(x.m,rec["bought"])
 tr=sim(x.m,x.s,x.e,x.r,np.empty(0),trace_mode=True,limit=rec["time"]+.05,start_m=x.start,initial_u=x.u)
 j=int(np.argmin(abs(tr[:,0]-rec["time"])))
 tt,D,H,s,e,E,pre,u=map(float,tr[j])
 if rec["kind"]=="collapse":
  B=e+D
  assert x.t+tt+1+floor+max(r.value(B,x.m,x.r+1),c.value(x.m,x.r+1,B))<=T+1e-6
  x=v.g.State(m,s+D-cost,e+D,x.r+1,x.t+tt+1+.5*len(rec["bought"]),(),x.m,int(u) if x.m>>13&1 else 0)
 else:x=v.g.State(m,s-cost,e,x.r,x.t+tt+.5*len(rec["bought"]),(),x.start,int(u))
assert x.m==v.ALL and abs(x.t-T)<1e-6
print('INCUMBENT PASS',T,'seconds',time.perf_counter()-t,flush=True)
