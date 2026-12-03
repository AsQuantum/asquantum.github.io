"""Compare fixed purchase policies against the same four-round route.
Separate experimental simulator; no production cache or search DB writes."""
import json,math,time
from pathlib import Path
import numpy as np
from purchase_policy_trial import trace_segment
from solve_trace_v8 import trace_segment as original
from graph_search_ranked_v5 import valid_order
T,h=json.loads(Path("best-route-exact.json").read_text(encoding="utf-8"))["best"]
EMPTY=np.empty(0)
def run(x,target,policy=0,stop=0.,limit=1000.,pause_mask=7):
    m,S,e,r,start,u=x
    flow=2.53*(1.25 if m>>28&1 else 1.)
    a,st=trace_segment(m,S,e,r,False,int(limit*flow/.1+1e-10),EMPTY,False,start,u,policy,stop,target,pause_mask)
    hit=bool(len(a) and a[-1,1]>=target)
    return (float(a[-1,0]) if hit else math.inf),a,st
def optimize(x,target,baseline):
    # Single irreversible switch, scanned at 0.25s then refined at exact grid.
    # Use an identical reference prefix and resume snapshot per switch.
    m,S,e,r,start,u=x;flow=2.53*(1.25 if m>>28&1 else 1.)
    limit=baseline+.1
    best=(baseline,baseline,0)
    for mask in (7,1,5):
        # no extra categories after switch: 7 all, 1 orbits, 5 orbits/wells
        for sw in np.arange(0.,baseline,.5):
            t,_,_=run(x,target,4,float(sw),limit,mask)
            if t<best[0]:best=(t,float(sw),mask)
    if best[2]:
        old=best
        for sw in np.arange(max(0.,old[1]-.55),old[1]+.55,.1/flow):
            t,_,_=run(x,target,4,float(sw),limit,old[2])
            if t<best[0]:best=(t,float(sw),old[2])
    return best
x=(0,0.,0.,0,0,0);states=[]
for i,row in enumerate(h):
    states.append(x);t,a,st=run(x,row["dust"])
    m,S,e,r,start,u=x;flow=2.53*(1.25 if m>>28&1 else 1.)
    ref,_=original(m,S,e,r,False,int((t+.01)*flow/.1+1e-10),EMPTY,False,start,u)
    assert np.array_equal(a,ref[:len(a)]),(i,np.max(abs(a-ref[:len(a)])))
    assert abs(t-row["time"])<1e-7,(i,t,row["time"])
    nm,c=valid_order(m,row["bought"])
    x=(nm,float(a[-1,3]+a[-1,1]-c),float(a[-1,4]+a[-1,1]),r+1,m,int(a[-1,7]) if m>>13&1 else 0)
print("Baseline exactly reproduced",T,flush=True)
results=[]
for i,(x,row) in enumerate(zip(states,h)):
    target=row["dust"];baseline=row["time"];a=[]
    for mode in (0,1,2,3,5):
        t,tr,st=run(x,target,mode,limit=max(1000.,baseline*2))
        a.append(t)
    opt=optimize(x,target,baseline)
    results.append(opt)
    print("ROUND",i+1,"target",target,"policy seconds",a,"best switch",opt,flush=True)
for mode in (0,1,2,5,4):
    x=(0,0.,0.,0,0,0);elapsed=0;rows=[]
    for i,row in enumerate(h):
        m,S,e,r,start,u=x;nm,c=valid_order(m,row["bought"])
        target=max(row["dust"],c-S)
        if mode==4:
            baseline,_,_=run(x,target)
            opt=optimize(x,target,baseline)
            pol=4 if opt[2] else 0;sw=opt[1];mask=opt[2] or 7
        else:pol=mode;sw=0.;mask=7
        t,tr,st=run(x,target,pol,sw,pause_mask=mask)
        if not math.isfinite(t):elapsed=math.inf;break
        dust=tr[-1,1];balance=tr[-1,3]+dust-c;earned=tr[-1,4]+dust
        elapsed+=t+1+.5*len(row["bought"])
        rows.append((t,dust,balance,elapsed,sw,mask))
        x=(nm,float(balance),float(earned),r+1,m,int(tr[-1,7]) if m>>13&1 else 0)
    print("ROUTE",mode,elapsed,rows,flush=True)
