"""Actual trajectory envelope audit for V46 joint classes."""
from run_8441_perf import ROOT
from pathlib import Path
import sqlite3,math
import numpy as np
from graph_search_v31_exact import unpack,spent
from solve_trace_v8 import trace_segment,DT
from relaxation_v17 import signature,INDEX,TOTAL
from round_dp_8441_v46 import joint_classes,classes,fine_curve
from round_dp_8441_v45 import anchor
p=Path(__file__).parent/'bench-v44'/'v44.sqlite'
db=sqlite3.connect(p.resolve().as_uri()+'?mode=ro',uri=True)
states=[]
for off in (0,1000,10000,100000,500000):
 for raw, in db.execute('SELECT data FROM work WHERE kind=0 ORDER BY p,id LIMIT 65 OFFSET ?',(off,)):
  states.append(unpack(raw))
db.close()
with np.load('bound-v46-known-orbits-0.5.npz',allow_pickle=False) as d:
 bs=d['budget'];exact=d['exact'];optim=d['optimistic']
with np.load('bound-v44-0.5-450.npz',allow_pickle=False) as d:old=d['exact']
sc=joint_classes();cache={};tested=0;gains=[]
for x in states:
 paid=spent(x.m);B=max(x.e,x.s+paid);i=min(len(bs)-1,int(np.searchsorted(bs,B+1.e-7)))
 r=min(40,x.r);st=signature(x.start)
 gains.append(exact[i,INDEX[st],r]-old[i,INDEX[st],r])
 if i==len(bs)-1:continue
 b=int(bs[i]);cs=cache.setdefault(b,classes(b,sc))
 qi=INDEX[signature(x.m)];a=anchor(x.m)
 eligible=[(m,pc) for q,m,pc in cs if q==qi and anchor(m)==a and x.m&~m==0 and pc<=paid]
 assert eligible,('missing class',x.m,paid,b)
 m,pc=min(eligible,key=lambda z:(z[0].bit_count(),-z[1]))
 assert (8 if m>>17&1 else 7 if m&1 else 6)==(8 if x.m>>17&1 else 7 if x.m&1 else 6)
 up=fine_curve(m,float(b),200,st,float(pc),5. if ((m>>8)&127)==127 else min(5.,1+r/10.),.5)
 flow=2.53*(1.25 if x.m>>28&1 else 1.)
 tr,_=trace_segment(x.m,x.s,x.e,x.r,False,int(math.floor(100*flow/DT)),np.empty(0),True,x.start,x.u)
 for row in tr:
  t,d,h,s,e,E,pre,u=row[:8];j=min(200,int(math.ceil(t/.5-1e-10)))
  reward=min(TOTAL,max(e+d,s+d+paid));direct=min(TOTAL,max(e,s+paid))
  assert reward<=up[j,0]+1.e-6 and direct<=up[j,1]+1.e-6,('envelope',x.m,m,b,t,reward,direct,up[j])
  tested+=1
print('actual states',len(states),'gains vs V44',np.quantile(gains,[0,.25,.5,.75,.9,1]),'mean',np.mean(gains),'stronger',sum(x>0 for x in gains),flush=True)
print('actual envelope rows',tested,'all covered; optimistic monotonic violations',int(np.count_nonzero(np.diff(optim,axis=0)>1.e-9)),flush=True)
