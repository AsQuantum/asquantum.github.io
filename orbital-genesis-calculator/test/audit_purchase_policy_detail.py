import json,math
from pathlib import Path
import numpy as np
from purchase_policy_trial import trace_segment
from graph_search_ranked_v5 import valid_order
T,h=json.loads(Path("best-route-exact.json").read_text(encoding="utf-8"))["best"]
EMPTY=np.empty(0)
def run(x,target,pol=0,sw=0.,mask=7,limit=1000.,resume=EMPTY):
 m,S,e,r,start,u=x;flow=2.53*(1.25 if m>>28&1 else 1.)
 return trace_segment(m,S,e,r,False,int(limit*flow/.1+1e-10),resume,False,start,u,pol,sw,target,mask)
x=(0,0.,0.,0,0,0)
switches=[295.5,173.5,61.5,6.6713438735177855]
for i,(row,sw) in enumerate(zip(h,switches)):
 m,S,e,r,start,u=x;flow=2.53*(1.25 if m>>28&1 else 1.)
 a,st=run(x,row["dust"],4,sw)
 base,_=run(x,row["dust"],0)
 t=float(a[-1,0]);k=int(np.searchsorted(base[:,0],t,side="right")-1)
 j=int(np.searchsorted(base[:,0],sw,side="right")-1)
 pre=base[max(j,0)]
 print("DETAIL",i+1,"switch",sw,"dust at switch",pre[1],"energy",pre[5],"peak",pre[2],"buys",sum(pre[9:17]),"wells",pre[8],"upgrade mask",int(pre[7]),"baseline time",base[-1,0],"new",t,"baseline reward at new time",base[k,1],"new reward",a[-1,1],"peak ratio",a[-1,2]/base[k,2],"wallet ratio",a[-1,5]/max(1.,base[k,5]),flush=True)
 # threshold strategy: exact first crossing of discrete reward values around timed switch.
 # compare the same starting state and target for each policy.
 best=(base[-1,0],0,0)
 candidates=set(int(z) for z in base[:,1] if z>0 and z<row["dust"])
 if len(candidates)>150:
  candidates=set(sorted(candidates)[::max(1,len(candidates)//150)])|{int(pre[1])}
 for d in sorted(candidates):
  q=int(np.searchsorted(base[:,1],d,side="left"))
  if q>=len(base):continue
  stop=float(base[q,0])
  for mask in (7,1,5):
   aa,_=run(x,row["dust"],4,stop,mask,limit=base[-1,0]+.1)
   if aa[-1,1]>=row["dust"] and aa[-1,0]<best[0]:best=(float(aa[-1,0]),d,mask)
 print("REWARD SWITCH",i+1,best,flush=True)
 nm,c=valid_order(m,row["bought"])
 x=(nm,float(a[-1,3]+a[-1,1]-c),float(a[-1,4]+a[-1,1]),r+1,m,int(a[-1,7]) if m>>13&1 else 0)
