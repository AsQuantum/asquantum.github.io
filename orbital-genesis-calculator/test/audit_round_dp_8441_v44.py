"""Read-only mathematical DP audit: route replay, actual transitions, class coverage."""
from run_8441_perf import ROOT
from pathlib import Path
import sqlite3,random,math,json,sys
import numpy as np
from graph_search_v31_exact import unpack,spent
from graph_search_ranked_v5 import State,ALL,combinations,available
from solve_trace_v8 import trace_segment,DT
from relaxation_v17 import signature,INDEX,TOTAL,SIGS
from round_dp_8441_v43 import COMP,sig_classes,classes
from round_dp_8441_v44 import joint_classes,classes as classes44
rng=random.Random(8441)
def open_db(p):return sqlite3.connect(Path(p).resolve().as_uri()+'?mode=ro',uri=True)
p=Path(__file__).parent/'bench-v42'/'v42.sqlite'
db=open_db(p)
states=[]
for off in (0,10000,100000,500000):
 for raw, in db.execute('SELECT data FROM work WHERE kind=0 ORDER BY p,id LIMIT 100 OFFSET ?',(off,)):
  states.append(unpack(raw))
db.close()
print('states',len(states),flush=True)
# Every legal mask must be contained in some class with its exact signature
# and a paid-cost lower floor. Exhaustive small budgets plus sampled larger.
sc=joint_classes()
count=0
for B in (0,1,9,20,40,60,80,120):
 cs=classes44(B,sc)
 for m,c,o in combinations(0,B):
  qi=INDEX[signature(m)]
  assert any(q==qi and m&~um==0 and pc<=c for q,um,pc in cs),(B,m,c)
  count+=1
for _ in range(1000):
 B=rng.randrange(1,TOTAL+1)
 cs=classes44(B,sc);m=c=0
 while True:
  qi=INDEX[signature(m)]
  assert any(q==qi and m&~um==0 and pc<=c for q,um,pc in cs),(B,m,c)
  count+=1
  opts=[i for i in range(37) if available(m)>>i&1 and c+spent(1<<i)<=B]
  if not opts:break
  i=rng.choice(opts);m|=1<<i;c+=spent(1<<i)
print('exact signature and joint class coverage',count,flush=True)
with np.load(ROOT/'bound-v24-round-650.npz',allow_pickle=False) as d:obs=d['budget'];old=d['lb']
seed=json.loads((ROOT/'seed-route-8441.json').read_text(encoding='utf8'))['best']
for filename in sys.argv[1:]:
 with np.load(filename,allow_pickle=False) as d:
  bs=d['budget'];exact=d['exact'];optim=d['optimistic']
 def at(x,tab=exact,grid=bs):
  B=max(x.e,x.s+spent(x.m));i=min(len(grid)-1,int(np.searchsorted(grid,B+1e-7)))
  return float(tab[i,INDEX[signature(x.start)],min(40,x.r)])
 deltas=[at(x)-at(x,old,obs) for x in states]
 print(filename,'actual states gains',np.quantile(deltas,[0,.25,.5,.75,.9,1]),'mean',np.mean(deltas),'stronger',sum(v>0 for v in deltas),flush=True)
 print('optimistic increasing budget entries',np.sum(np.diff(optim,axis=0)>1.e-9),'decreasing optimism entries',sum(int(np.any(optim[:,q,:]>optim[:,s,:]+1e-9)) for s in range(16) for q in range(16) if COMP[s,q]),flush=True)
 # Witness checks: all suffixes of the certified incumbent.
 x=State(0,0.,0.,0,0.,());t=float(seed[0])
 for rec in seed[1]:
  budget_time=t-x.t-.5*(37-x.m.bit_count())
  val=at(x);print('seed suffix',x.r,x.m.bit_count(),val,'witness',budget_time,flush=True)
  assert val<=budget_time+1.e-6
  if rec['kind']!='collapse':break
  m=rec['mask'];x=State(m,rec['after'],x.e+rec['dust'],x.r+1,x.t+rec['time']+1+.5*len(rec['bought']),(),x.m,rec.get('retained_upgrades',0))
 checks=0;errors=0;worst=0.;terminal=0
 for x in states[:200]:
  lb=at(x);paid=spent(x.m);flow=2.53*(1.25 if x.m>>28&1 else 1.)
  tr,_=trace_segment(x.m,x.s,x.e,x.r,False,int(math.ceil(100*flow/DT)),np.empty(0),True,x.start,x.u)
  for row in tr[::max(1,len(tr)//100)]:
   tt,d,H,s,e,E,pre,u=row[:8]
   if max(e,s+paid)>=TOTAL:
    terminal+=1;assert lb<=tt+1e-6,(filename,lb,tt,x)
   if d<=0:continue
   B=max(e+d,s+d+paid);j=min(len(bs)-1,int(np.searchsorted(bs,B+1e-7)))
   rhs=tt+1+exact[j,INDEX[signature(x.m)],min(40,x.r+1)]
   checks+=1
   if lb>rhs+1e-6:errors+=1;worst=max(worst,lb-rhs)
   if B>=TOTAL:
    terminal+=1;assert lb<=tt+1+1e-6,(filename,lb,tt,x)
 print('actual collapse transition audit',checks,'inconsistent',errors,'worst',worst,'terminal witnesses',terminal,flush=True)
