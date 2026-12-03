import json,math
from pathlib import Path
import numpy as np
from purchase_phase_trial import trace_segment
from graph_search_ranked_v5 import valid_order
T,h=json.loads(Path("best-route-exact.json").read_text(encoding="utf-8"))["best"]
def run(x,target=0,stop=None,limit=400.):
 m,S,e,r,start,u=x;flow=2.53*(1.25 if m>>28&1 else 1.)
 return trace_segment(m,S,e,r,False,int(limit*flow/.1+1e-10),np.empty(0),False,start,u,0 if stop is None else 4,0. if stop is None else stop,target,7)[0]
def spans(a):
 A=a[:,18]>0
 return list(zip(np.flatnonzero(A&~np.r_[False,A[:-1]]),np.flatnonzero(A&~np.r_[A[1:],False])))
for strategy in ("start-end","end-only","start-hit"):
 x=(0,0.,0.,0,0,0);elapsed=0.
 for i,row in enumerate(h):
  m,S,e,r,start,u=x;nm,cost=valid_order(m,row["bought"]);target=max(row["dust"],cost-S);limit=row["time"]+45
  b=run(x,0,None,limit)
  hit=np.flatnonzero(b[:,1]>=target)
  if not len(hit):print("UNREACHABLE",strategy,i+1);break
  base=float(b[hit[0],0])
  choices=[]
  for j,k in spans(b):
   l=float(b[j,17])
   if l>base+15:break
   p=b if strategy=="end-only" else run(x,0,l,limit)
   if strategy=="start-hit":
    hs=np.flatnonzero(p[:,1]>=target)
    if len(hs):choices.append((float(p[hs[0],0]),l,p[hs[0]].copy()))
   else:
    # Only collapse at the end of the same syzygy where stop occurs.
    for jj,kk in spans(p):
     if abs(p[jj,17]-l)<1e-6 and p[kk,19]<=1e-9 and p[kk,1]>=target:
      choices.append((float(p[kk,0]),l,p[kk].copy()))
      break
  if i==3 or not choices:
   # No syzygy before the normal target in the last very short round.
   t=base;l=math.nan;a=b[hit[0]]
   tag="buy-until-target fallback"
  else:
   t,l,a=min(choices,key=lambda z:z[0]);tag="syzygy"
  S=float(a[3]+a[1]-cost);e=float(a[4]+a[1]);elapsed+=t+1+.5*len(row["bought"])
  print(strategy,i+1,"stop",round(l,3),"time",round(t,3),"reward",a[1],"balance",S,"total",round(elapsed,3),tag,flush=True)
  x=(nm,S,e,r+1,m,int(a[7]) if m>>13&1 else 0)
 print("TOTAL",strategy,elapsed,flush=True)
