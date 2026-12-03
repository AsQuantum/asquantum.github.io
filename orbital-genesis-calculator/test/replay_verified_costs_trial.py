"""Re-evaluate the old best route at verified nominal costs, separate from old proof."""
from pathlib import Path
import json,numpy as np
from purchase_policy_trial import trace_segment
from graph_search_ranked_v5 import valid_order
costs=json.loads(Path("verified_star_costs_20261203.json").read_text(encoding="utf-8"))["costs"]
T,h=json.loads(Path("best-route-exact.json").read_text(encoding="utf-8"))["best"]
def replay(thresholds=None):
 x=(0,0.,0.,0,0,0);elapsed=0.;rows=[]
 for i,row in enumerate(h):
  m,S,e,r,start,u=x;flow=2.53*(1.25 if m>>28&1 else 1.)
  nm,_=valid_order(m,row["bought"]);c=sum(costs[j] for j in row["bought"])
  # Preserve route and old reward targets; affordability evaluated using actual new costs.
  target=max(row["dust"],c-S)
  def run(t,pol=0,sw=0.):
   return trace_segment(m,S,e,r,False,int(1000*flow/.1),np.empty(0),False,start,u,pol,sw,t,7)
  stop=0.
  if thresholds:
   a,_=run(thresholds[i]);assert a[-1,1]>=thresholds[i];stop=float(a[-1,0])
  a,_=run(target,4 if thresholds else 0,stop)
  assert a[-1,1]>=target
  t,d,H,s,e2,E,*_=a[-1];S=s+d-c;assert S>=0
  elapsed+=t+1+.5*len(row["bought"])
  rows.append(dict(time=float(t),dust=float(d),energy=float(H),before=float(s+d),after=float(S),bought=row["bought"],mask=nm,reset_mask=m,retained_upgrades=int(a[-1,7]) if m>>13&1 else 0,kind="collapse",stop=stop))
  x=(nm,float(S),float(e2+d),r+1,m,int(a[-1,7]) if m>>13&1 else 0)
 assert x[0]==(1<<37)-1
 return elapsed,rows
out={"costs":costs,"continuous":replay(),"stop_thresholds":replay([5,192,1605,3188])}
Path("best-route-verified-costs-trial.json").write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding="utf-8")
for k in ("continuous","stop_thresholds"):
 t,rows=out[k];print(k,t,[(r["dust"],r["after"],round(r["time"],3)) for r in rows],flush=True)
