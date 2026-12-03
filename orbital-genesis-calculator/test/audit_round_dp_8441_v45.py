"""Read-only V45 anchor DP audit on real queued states and collapse transitions."""
from run_8441_perf import ROOT
from pathlib import Path
import sqlite3,random,math,json
import numpy as np
from graph_search_v31_exact import unpack,spent
from graph_search_ranked_v5 import State,combinations,available
from solve_trace_v8 import trace_segment,DT
from relaxation_v17 import signature,INDEX,TOTAL,SIGS
from round_dp_8441_v43 import COMP
from round_dp_8441_v45 import joint_classes,classes,anchor,NA
rng=random.Random(8441)
p=Path(__file__).parent/'bench-v44'/'v44.sqlite'
db=sqlite3.connect(p.resolve().as_uri()+'?mode=ro',uri=True)
states=[]
for off in (0,10000,100000,500000):
 for raw, in db.execute('SELECT data FROM work WHERE kind=0 ORDER BY p,id LIMIT 100 OFFSET ?',(off,)):
  states.append(unpack(raw))
db.close()
sc=joint_classes();count=0
for B in (0,1,9,20,40,60,80,120):
 cs=classes(B,sc)
 for m,c,o in combinations(0,B):
  qi=INDEX[signature(m)];a=anchor(m)
  assert any(q==qi and a==b and m&~um==0 and pc<=c for q,b,um,pc in cs),(B,m,c)
  count+=1
for _ in range(1000):
 B=rng.randrange(1,TOTAL+1);cs=classes(B,sc);m=c=0
 while True:
  qi=INDEX[signature(m)];a=anchor(m)
  assert any(q==qi and a==b and m&~um==0 and pc<=c for q,b,um,pc in cs),(B,m,c)
  count+=1
  opts=[i for i in range(37) if available(m)>>i&1 and c+spent(1<<i)<=B]
  if not opts:break
  i=rng.choice(opts);m|=1<<i;c+=spent(1<<i)
print('joint signature + exact anchor class coverage',count,flush=True)
with np.load('bound-v44-0.5-450.npz',allow_pickle=False) as d:bs=d['budget'];old=d['exact']
with np.load('bound-v45-anchors.npz',allow_pickle=False) as d:
 assert np.array_equal(bs,d['budget'])
 exact=d['exact'];optim=d['optimistic']
def at(x):
 B=max(x.e,x.s+spent(x.m));i=min(len(bs)-1,int(np.searchsorted(bs,B+1e-7)))
 return float(exact[i,INDEX[signature(x.start)],anchor(x.start),min(40,x.r)])
def prev(x):
 B=max(x.e,x.s+spent(x.m));i=min(len(bs)-1,int(np.searchsorted(bs,B+1e-7)))
 return float(old[i,INDEX[signature(x.start)],min(40,x.r)])
deltas=[at(x)-prev(x) for x in states]
print('actual states gains',np.quantile(deltas,[0,.25,.5,.75,.9,1]),'mean',np.mean(deltas),'stronger',sum(v>0 for v in deltas),flush=True)
print('optimistic budget violations',np.sum(np.diff(optim,axis=0)>1.e-9),flush=True)
assert not np.any(np.diff(optim,axis=0)>1.e-9)
seed=json.loads((ROOT/'seed-route-8441.json').read_text(encoding='utf8'))['best']
x=State(0,0.,0.,0,0.,());t=float(seed[0])
for rec in seed[1]:
 budget_time=t-x.t-.5*(37-x.m.bit_count())
 val=at(x);print('seed suffix',x.r,x.m.bit_count(),val,'witness',budget_time,flush=True)
 assert val<=budget_time+1.e-6
 if rec['kind']!='collapse':break
 x=State(rec['mask'],rec['after'],x.e+rec['dust'],x.r+1,x.t+rec['time']+1+.5*len(rec['bought']),(),x.m,rec.get('retained_upgrades',0))
checks=0;errors=0;worst=0.;terminal=0
for x in states[:200]:
 lb=at(x);paid=spent(x.m);flow=2.53*(1.25 if x.m>>28&1 else 1.)
 tr,_=trace_segment(x.m,x.s,x.e,x.r,False,int(math.ceil(100*flow/DT)),np.empty(0),True,x.start,x.u)
 for row in tr[::max(1,len(tr)//100)]:
  tt,d,H,s,e,E,pre,u=row[:8]
  if max(e,s+paid)>=TOTAL:
   terminal+=1;assert lb<=tt+1e-6
  if d<=0:continue
  B=max(e+d,s+d+paid);j=min(len(bs)-1,int(np.searchsorted(bs,B+1e-7)))
  rhs=tt+1+exact[j,INDEX[signature(x.m)],anchor(x.m),min(40,x.r+1)]
  checks+=1
  if lb>rhs+1e-6:errors+=1;worst=max(worst,lb-rhs)
  if B>=TOTAL:
   terminal+=1;assert lb<=tt+1+1e-6
print('actual collapse transition audit',checks,'inconsistent',errors,'worst',worst,'terminal witnesses',terminal,flush=True)
