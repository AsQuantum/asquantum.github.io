import json,math
from pathlib import Path
import numpy as np
from purchase_phase_trial import trace_segment
from graph_search_ranked_v5 import valid_order
T,h=json.loads(Path("best-route-exact.json").read_text(encoding="utf-8"))["best"]
def run(x,target=0,stop=None,limit=400.):
 m,S,e,r,start,u=x;flow=2.53*(1.25 if m>>28&1 else 1.)
 return trace_segment(m,S,e,r,False,int(limit*flow/.1+1e-10),np.empty(0),False,start,u,0 if stop is None else 4,0. if stop is None else stop,target,7)[0]
def intervals(a):
 A=a[:,18]>0;starts=np.flatnonzero(A&~np.r_[False,A[:-1]]);ends=np.flatnonzero(A&~np.r_[A[1:],False])
 return [(float(a[i,17]),float(a[j,0]),bool(a[j,19]<=1e-9)) for i,j in zip(starts,ends)]
x=(0,0.,0.,0,0,0)
switches=[295.5,173.5,61.5,6.6713438735177855]
for i,(row,sw) in enumerate(zip(h,switches)):
 target=row["dust"];limit=row["time"]+35.
 a=run(x,target,sw,limit);t=float(a[-1,0])
 b=run(x,0,None,limit);c=run(x,0,sw,limit)
 ix=int(np.searchsorted(c[:,17],sw-1e-9));stop=float(c[ix,17])
 base_hit=b[np.flatnonzero(b[:,1]>=target)[0],0]
 print("ROUND",i+1,"baseline",base_hit,"stop",stop,"hit",t,"active@stop/hit",c[ix,18],a[-1,18],flush=True)
 print("BASE PHASES",[(round(l,3),round(r,3)) for l,r,_ in intervals(b) if r>=stop-35 and l<=t+15],flush=True)
 print("STOP PHASES",[(round(l,3),round(r,3),round(float(c[np.searchsorted(c[:,0],r-1e-9),1]),2)) for l,r,complete in intervals(c) if complete and r>=stop-35 and l<=t+15],flush=True)
 candidates=[]
 for l,r,complete in intervals(b):
  if l>base_hit:break
  p=run(x,0,l,limit)
  hit=np.flatnonzero(p[:,1]>=target)
  if not len(hit):continue
  k=int(hit[0]);tt=float(p[k,0])
  ends=[end for st,end,done in intervals(p) if done and end>=tt-1e-9 and st>=l-1e-6]
  if ends:candidates.append((tt,float(ends[0]),l,float(p[np.searchsorted(p[:,0],ends[0]-1e-9),1])))
 if candidates:
  print("BEST START immediate",min(candidates),"BEST START END",min(candidates,key=lambda q:q[1]),flush=True)
 nm,cost=valid_order(x[0],row["bought"])
 x=(nm,float(a[-1,3]+a[-1,1]-cost),float(a[-1,4]+a[-1,1]),x[3]+1,x[0],int(a[-1,7]) if x[0]>>13&1 else 0)
