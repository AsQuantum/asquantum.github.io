"""Deterministic feasible-route neighborhood optimizer, not global proof."""
from solver8441 import bootstrap
from solve_trace_v8 import trace_segment,DT
from graph_search_v14_routes import order_to,child,terminal,cost
import graph_search_ranked_v5 as g
import numpy as np
import json,time,argparse
from pathlib import Path
from functools import lru_cache
ROOT=Path(__file__).resolve().parent
ALL=g.ALL
SOURCE=ROOT/"verified8441"/"best-route-8441.json"
OUT=ROOT/"verified8441"/"best-route-neighborhood.json"
@lru_cache(maxsize=192)
def trace(m,s,e,r,start,u,steps):
    a,_=trace_segment(m,s,e,r,False,steps,np.empty(0),True,start,u)
    return a[:,:8].copy()
def curve(x,ceiling):
    lim=ceiling-x.t-.5*(37-x.m.bit_count())
    if lim<=0:return np.empty((0,8))
    steps=int(lim*2.53*(1.25 if x.m>>28&1 else 1.)/DT+1e-10)
    steps=((steps+255)//256)*256
    a=trace(x.m,x.s,x.e,x.r,x.start,x.u,steps)
    return a[:np.searchsorted(a[:,0],lim+1e-10,side="right")]
def evaluate(plan,ceiling):
    x=g.State(0,0.,0.,0,0.,());prefix=[];best=None
    for target,reward in plan:
        a=curve(x,ceiling);end=terminal(x,a)
        if end and (best is None or end[0]<best[0]):best=end
        m,o=order_to(x.m,target)
        if m!=target or not o:return best,prefix
        c=cost(target^x.m)
        ix=np.flatnonzero((a[:,1]>=reward)&(a[:,1]>0)&(a[:,1]+a[:,3]>=c))
        if not len(ix):return best,prefix
        prefix.append((x,a,int(ix[0]),target))
        x=child(x,target,o,a[ix[0]])
    end=terminal(x,curve(x,ceiling))
    if end and (best is None or end[0]<best[0]):best=end
    return best,prefix
def genome(hist):
    return tuple((h["mask"],max(1,int(h["dust"]))) for h in hist if h["kind"]=="collapse" and h["mask"]!=ALL)
def variants(plan,prefix,radius):
    for j,(x,a,i,target) in enumerate(prefix):
        t=a[i,0];c=cost(target^x.m)
        ids=np.flatnonzero((a[:,0]>=max(0,t-radius))&(a[:,0]<=t+radius)&(a[:,1]>0)&(a[:,1]+a[:,3]>=c))
        for d in sorted(set(int(a[k,1]) for k in ids),key=lambda d:abs(d-plan[j][1])):
            if d!=plan[j][1]:
                z=list(plan);z[j]=(target,d);yield tuple(z),"reward"
    for j,(m,d) in enumerate(plan):
        prev=plan[j-1][0] if j else 0
        nextm=plan[j+1][0] if j+1<len(plan) else ALL
        for i in range(37):
            nm=m^(1<<i)
            if prev&~nm or nm&~nextm or nm==prev or nm==nextm:continue
            if order_to(prev,nm)[0]!=nm or order_to(nm,nextm)[0]!=nextm:continue
            for nd in (d,1):
                z=list(plan);z[j]=(nm,nd)
                if j+1<len(plan) and nd==1:z[j+1]=(z[j+1][0],1)
                yield tuple(z),"node"
def save(t,h,n,counts,baseline):
    data=dict(model="V5-reset-corrected-dt0.1",objective="earliest-37-stars",best=[t,h],baseline=baseline,trials=n,counts=counts,global_proof=False)
    tmp=OUT.with_suffix(".tmp");tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding="utf-8");tmp.replace(OUT)
def main():
    p=argparse.ArgumentParser();p.add_argument("--seconds",type=float,default=25);p.add_argument("--radius",type=float,default=12);p.add_argument("--trials",type=int,default=2000);p.add_argument("--beam",type=int,default=8);p.add_argument("--slack",type=float,default=8);a=p.parse_args()
    base,h=json.loads(SOURCE.read_text(encoding="utf-8"))["best"];plan=genome(h)
    replay,prefix=evaluate(plan,base+1)
    if replay is None or abs(replay[0]-base)>1e-6:raise SystemExit(f"baseline replay mismatch: {replay and replay[0]} vs {base}")
    print("Independent replay",f"{replay[0]:.9f}s",flush=True)
    best,bh=replay;seen=set();counts={"reward":0,"node":0,"feasible":0,"improvements":0,"beam_trials":0};n=0;start=time.monotonic()
    save(best,bh,n,counts,base)
    while n<a.trials and time.monotonic()-start<a.seconds:
        improved=False
        _,prefix=evaluate(plan,best+1)
        for z,kind in variants(plan,prefix,a.radius):
            if z in seen:continue
            if n>=a.trials or time.monotonic()-start>=a.seconds:break
            seen.add(z);n+=1;counts[kind]+=1
            result,_=evaluate(z,best+1e-6)
            if result:
                counts["feasible"]+=1
                if result[0]<best-1e-8:
                    best,bh=result;plan=genome(bh);counts["improvements"]+=1
                    print("IMPROVEMENT",f"{best:.9f}s",kind,"trial",n,flush=True);save(best,bh,n,counts,base);improved=True;break
        if not improved:break
    # Deterministic multi-coordinate search. Rank complete feasible routes,
    # including slightly slower routes, not speculative state lower bounds.
    # Expand distinct stage masks first to avoid crowding the beam.
    seen.clear()
    beam=[(best,plan)]
    for depth in range(3):
        if n>=a.trials or time.monotonic()-start>=a.seconds:break
        pool={}
        for score,parent in beam:
            if n>=a.trials or time.monotonic()-start>=a.seconds:break
            _,pp=evaluate(parent,best+a.slack)
            for z,kind in variants(parent,pp,a.radius):
                if z in seen:continue
                if n>=a.trials or time.monotonic()-start>=a.seconds:break
                seen.add(z);n+=1;counts[kind]+=1;counts["beam_trials"]+=1
                result,_=evaluate(z,best+a.slack)
                if not result:continue
                t,h=result;counts["feasible"]+=1;actual=genome(h)
                if actual not in pool or t<pool[actual]:pool[actual]=t
                if t<best-1e-8:
                    best,bh=t,h;counts["improvements"]+=1
                    print("IMPROVEMENT",f"{best:.9f}s","beam",depth+1,"trial",n,flush=True);save(best,bh,n,counts,base)
        if not pool:break
        ordered=sorted((t,z) for z,t in pool.items())
        diverse=[];used=set()
        for t,z in ordered:
            mask=tuple(m for m,d in z)
            if mask not in used:diverse.append((t,z));used.add(mask)
            if len(diverse)>=a.beam:break
        beam=(diverse+[a0 for a0 in ordered if a0 not in diverse])[:a.beam]
        print("BEAM",depth+1,"candidates",len(pool),"retained",len(beam),flush=True)
    save(best,bh,n,counts,base);print("DONE",f"{best:.9f}s",n,counts,"cache",trace.cache_info(),flush=True)
if __name__=="__main__":main()
