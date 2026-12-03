import json
from pathlib import Path
import numpy as np
from purchase_policy_trial import trace_segment
from graph_search_ranked_v5 import valid_order
T,h=json.loads(Path("best-route-exact.json").read_text(encoding="utf-8"))["best"]
def simulate(thresholds,mask=7):
 x=(0,0.,0.,0,0,0);elapsed=0;rows=[]
 for row,th in zip(h,thresholds):
  m,S,e,r,start,u=x;flow=2.53*(1.25 if m>>28&1 else 1.)
  def run(target,mode=0,sw=0.):
   return trace_segment(m,S,e,r,False,int(1000*flow/.1),np.empty(0),False,start,u,mode,sw,target,mask)
  pre,_=run(th)
  assert pre[-1,1]>=th
  stop=pre[-1,0]
  nm,c=valid_order(m,row["bought"])
  a,_=run(max(row["dust"],c-S),4,stop)
  assert a[-1,1]>=row["dust"]
  t,d,H,s,e2,E,*_=a[-1]
  S=s+d-c;elapsed+=t+1+.5*len(row["bought"])
  rows.append((float(stop),float(t),float(d),float(S),float(elapsed)))
  x=(nm,float(S),float(e2+d),r+1,m,int(a[-1,7]) if m>>13&1 else 0)
 return elapsed,rows
for th in ([5,192,1605,3188],[6,192,1605,3188],[5,190,1600,3000]):
 for mask in (7,1,5):
  t,rows=simulate(th,mask)
  print(th,"mask",mask,"total",t,"rows",rows,flush=True)
