import time,sqlite3,pickle,random,math
from pathlib import Path
import numpy as np
import relaxation_v17 as v
from relaxation_v21_trial import upper_curve
from solve_event_v5 import sim
t=time.perf_counter()
rng=random.Random(21);seen=points=0
with sqlite3.connect(Path('production-cache-v8.sqlite').resolve().as_uri()+'?mode=ro',uri=True,timeout=10) as db:
 descriptors=[]
 for _ in range(160):
  descriptors.extend(b for b, in db.execute('SELECT descriptor FROM curves WHERE k>=? ORDER BY k LIMIT 16',(rng.randbytes(32),)))
bs=sorted(set(range(81))|set(v.PATH)|{v.TOTAL}|set(int(math.ceil(z)) for z in np.geomspace(81,v.TOTAL,160)))
for raw in descriptors:
 sig,ch,jump,m,s,e,n,start,u=pickle.loads(raw)
 if ch or e>=v.TOTAL:continue
 paid=sum(v.C[i] for i in range(37) if m>>i&1);B=max(e,s+paid)
 if B>=v.TOTAL:continue
 b=bs[int(np.searchsorted(bs,B+1e-7))]
 match=[(mask,p) for mask,p in v.classes(b) if mask&m==m and p<=paid]
 assert match
 mask,p=min(match,key=lambda x:(x[0].bit_count(),-x[1]))
 horizon=math.ceil(rng.uniform(5,140))
 tr=sim(m,s,e,n,np.empty(0),trace_mode=True,limit=horizon,start_m=start,initial_u=u)
 up=upper_curve(mask,float(b),horizon,start,float(p),min(5.,1+n/10.))
 if len(tr):
  ts=np.minimum(horizon,np.ceil(tr[:,0]-1e-10).astype(int))
  assert np.all(np.minimum(v.TOTAL,tr[:,4]+tr[:,1])<=up[ts,0]+1e-7),(m,s,e,n,start,u)
  assert np.all(np.minimum(v.TOTAL,tr[:,4])<=up[ts,1]+1e-7)
  seen+=1;points+=len(tr)
print('ENVELOPE PASS',seen,points,'seconds',time.perf_counter()-t,flush=True)
old=np.load('bound-v20-650.npz')['lb']
v.upper_curve=upper_curve
r=v.Relaxation(650,cache=False)
for b in (0,3,9,20,50,100,200,300,500,1000,3000,5000,8000):
 i=min(len(r.b)-1,int(np.searchsorted(r.b,b+1e-7)))
 print('DP',b,old[i,v.INDEX[0]],r.value(b,0),flush=True)
print('DP time',time.perf_counter()-t,'min diff',np.min(r.lb-old),flush=True)
