from run_8441_perf import ROOT
from run_8441_v46 import load_dp
from run_8441_v33 import spent,signature,INDEX,EPS
from graph_search_v6 import unpack
from exact_round_8441_v48 import batch_exact_round
from solve_trace_v8 import trace_segment,DT
import graph_search_ranked_v5 as g
import sqlite3,numpy as np,time,os,json,math
from numba import set_num_threads
set_num_threads(4)
bs,ex,opt=load_dp();T,hist=json.loads((ROOT/'best-route-8441-v47.json').read_text(encoding='utf8'))['best']
x=g.State(0,0.,0.,0,0.,());route=[x]
for rec in hist:
 x=g.State(rec['mask'],rec['after'],x.e+rec['dust'],x.r+1,x.t+rec['time']+1+.5*len(rec['bought']),(),rec['reset_mask'],rec['retained_upgrades'])
 if x.m!=g.ALL:route.append(x)
db=sqlite3.connect((ROOT/'search-8441.sqlite').resolve().as_uri()+'?mode=ro',uri=True,timeout=3)
sample=[unpack(r[0]) for r in db.execute('select data from work where kind=0 order by lb,id limit 160')]
xs=route+sample
base=np.array([x.t+.5*(37-x.m.bit_count()) for x in xs])
limit=np.maximum(0,T+10-base)
cols=[np.asarray(c,dtype=np.int64 if i in (0,3,4,5,7) else np.float64) for i,c in enumerate(zip(*[(x.m,x.s,x.e,x.r,x.start,x.u,float(spent(x.m)),INDEX[signature(x.m)],l) for x,l in zip(xs,limit)]))]
nr=batch_exact_round(*cols,bs,ex,True)
# Reference: full exact trace with worker-aligned grid, independent vector reductions.
for i,(x,L,ref) in enumerate(zip(xs,limit,nr)):
 p=spent(x.m);flow=2.53*(1.25 if x.m>>28&1 else 1.)
 steps=((max(0,int(L*flow/DT+1e-10))+255)//256)*256
 tr,_=trace_segment(x.m,x.s,x.e,x.r,False,steps,np.empty(0),True,x.start,x.u)
 tr=tr[tr[:,0]<=L+1e-10]
 ix=np.minimum(len(bs)-1,np.searchsorted(bs,np.maximum(tr[:,4]+tr[:,1],tr[:,3]+tr[:,1]+p)+1e-7))
 opts=tr[:,0]+1+ex[ix,INDEX[signature(x.m)],min(40,x.r+1)]-EPS
 want=min(L,0. if x.s+p>=bs[-1] else np.inf,np.min(np.where(tr[:,1]>0,opts,np.inf),initial=np.inf),np.min(np.where(tr[:,3]+p>=bs[-1],tr[:,0]-EPS,np.inf),initial=np.inf))
 assert abs(ref-want)<1e-8,(i,ref,want)
 if i<len(route):
  assert base[i]+ref<=T+1e-8,(i,base[i]+ref,T)
  print('route prefix',i,'certificate',base[i]+ref,'<=',T,flush=True)
print('PASS exact vector reference',len(xs),'route replay prefixes',len(route),flush=True)
os._exit(0)
