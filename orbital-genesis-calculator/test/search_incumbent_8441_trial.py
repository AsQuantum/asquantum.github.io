"""Independent heuristic upper-bound search; no formal queue/cache writes."""
from run_8441_perf import ROOT
from graph_search_ranked_v5 import State,available,valid_order,C,ALL
from solve_trace_v8 import trace_segment,DT
from pathlib import Path
from functools import lru_cache
import json,math,random,time,sys
import numpy as np
rng=random.Random(8441)
source=json.loads((ROOT/'seed-route-8441.json').read_text(encoding='utf8'))['best']
def cost(m):return sum(c for i,c in enumerate(C) if m>>i&1)
@lru_cache(maxsize=30000)
def order_to(m,target):
    o=[]
    while m!=target:
        f=available(m)&target
        if not f:break
        i=(f&-f).bit_length()-1;o.append(i);m|=1<<i
    return m,tuple(o)
def normalize(plan):
    out=[];m=0
    for target,d in plan:
        n,_=order_to(m,target|m)
        if n==ALL:break
        out.append((n,max(1,int(d))));m=n
    return tuple(out)
def genome(hist):return normalize([(h['mask'],round(h['dust'])) for h in hist if h['kind']=='collapse' and h['mask']!=ALL])
@lru_cache(maxsize=80)
def trace(m,s,e,r,start,u,steps,jump):
    tr,_=trace_segment(m,s,e,r,False,steps,np.empty(0),jump,start,u)
    return tr[:,:8].copy()
def child(x,m,o,row):
    tt,d,H,b,e,E,pre,u=map(float,row);c=cost(m^x.m)
    rec=dict(kind='collapse',time=tt,dust=d,energy=H,before=b+d,after=b+d-c,bought=list(o),mask=m,reset_mask=x.m,retained_upgrades=int(u) if x.m>>13&1 else 0)
    return State(m,b+d-c,e+d,x.r+1,x.t+tt+1+.5*len(o),x.hist+(rec,),x.m,rec['retained_upgrades'])
def terminal(x,tr):
    _,o=order_to(x.m,ALL);c=cost(ALL^x.m);op=.5*len(o);best=None
    if x.s>=c:
        best=(x.t+op,x.hist+(dict(kind='buy_full',time=0.,dust=0.,energy=None,before=x.s,after=x.s-c,bought=list(o),mask=ALL,reset_mask=x.start,retained_upgrades=x.u),))
    else:
        ids=np.flatnonzero(tr[:,3]>=c)
        if len(ids):
            tt,d,H,b,e,E,pre,u=map(float,tr[ids[0]])
            best=(x.t+tt+op,x.hist+(dict(kind='buy_full',time=tt,dust=0.,energy=H,before=b,after=b-c,bought=list(o),mask=ALL,reset_mask=x.start,retained_upgrades=int(u)),))
    ids=np.flatnonzero((tr[:,1]>0)&(tr[:,1]+tr[:,3]>=c))
    if len(ids):
        y=child(x,ALL,o,tr[ids[0]])
        if best is None or y.t<best[0]:best=(y.t,y.hist)
    return best
def evaluate(plan,limit,jump=True):
    x=State(0,0.,0.,0,0.,());best=None
    for k in range(len(plan)+1):
        horizon=limit-x.t-.5*(37-x.m.bit_count())
        if horizon<=0:break
        flow=2.53*(1.25 if x.m>>28&1 else 1.)
        tr=trace(x.m,x.s,x.e,x.r,x.start,x.u,max(1,int(horizon*flow/DT+1e-9)+1),jump)
        tr=tr[:np.searchsorted(tr[:,0],horizon+1e-10,side='right')]
        if not len(tr):break
        t=terminal(x,tr)
        if t is not None and (best is None or t[0]<best[0]):best=t
        if k==len(plan):break
        m,d=plan[k];n,o=order_to(x.m,m)
        if n!=m:break
        c=cost(m^x.m)
        ids=np.flatnonzero((tr[:,1]>=d)&(tr[:,3]+tr[:,1]>=c))
        if not len(ids):break
        x=child(x,m,o,tr[ids[0]])
    return best
def mutate(plan):
    seq=list(plan)
    if not seq:return genome(source[1])
    j=rng.randrange(len(seq));m,d=seq[j];prev=seq[j-1][0] if j else 0
    mode=rng.randrange(10)
    if mode<4:
        if mode==0:nd=d+rng.choice((-4,-2,-1,1,2,4,8))
        elif mode==1:nd=round(d*math.exp(rng.uniform(-.4,.4)))
        elif mode==2:nd=cost(m^prev)+rng.choice((0,1,2,5,10,30))
        else:nd=d+rng.randint(-max(1,d//20),max(1,d//20))
        seq[j]=(m,max(1,nd))
    elif mode in (4,5):
        f=available(m)
        if f:
            bits=[i for i in range(37) if f>>i&1]
            i=rng.choice(bits);seq[j]=(m|1<<i,d)
    elif mode in (6,7):
        bits=[i for i in range(37) if (m^prev)>>i&1]
        if bits:seq[j]=(m&~(1<<rng.choice(bits)),d)
    elif mode==8 and len(seq)>1:
        del seq[j]
    elif len(seq)<6:
        target=prev
        for _ in range(rng.randrange(1,5)):
            f=available(target)&m
            if not f:break
            choices=[i for i in range(37) if f>>i&1];target|=1<<rng.choice(choices)
        if target!=m:seq.insert(j,(target,max(1,cost(target^prev))))
    return normalize(seq)
seed=genome(source[1]);result=evaluate(seed,source[0]+20,False)
if result is None or abs(result[0]-source[0])>1e-7:raise RuntimeError(('seed exact replay mismatch',None if result is None else result[0],source[0]))
print('Seed replay full grid:',result[0],'cost',sum(C),flush=True)
best=result;pop={seed:result[0]};seen={seed};start=time.monotonic();last=start;trials=0
limit=float(sys.argv[1]) if len(sys.argv)>1 else 90.
# On every improvement, replay the complete candidate at the original fixed grid.
while time.monotonic()-start<limit:
    pool=sorted(pop,key=pop.get)[:96]
    parent=rng.choice(pool[:max(1,min(len(pool),rng.choice((4,16,96))))])
    plan=mutate(parent)
    if plan in seen:continue
    seen.add(plan);trials+=1
    res=evaluate(plan,best[0]+15)
    if res is not None:
        t,hist=res
        if t<best[0]-1e-8:
            exact=evaluate(genome(hist),t+1.,False)
            if exact is not None and exact[0]<best[0]-1e-8:
                best=exact;print('IMPROVED exact grid',best[0],'rewards',[h['dust'] for h in best[1]],flush=True)
                p=Path(__file__).parent/'bench-v33'/'candidate-route.json'
                p.write_text(json.dumps(dict(model='verified8441',best=best,trials=trials),ensure_ascii=False,indent=2),encoding='utf8')
        if t<=best[0]+12:pop[plan]=t
        if len(pop)>200:pop={p:pop[p] for p in sorted(pop,key=pop.get)[:120]}
    now=time.monotonic()
    if now-last>=10:print('trial',trials,'elapsed',round(now-start,1),'best',best[0],'population',len(pop),'trace cache',trace.cache_info(),flush=True);last=now
print('END',trials,'best',best[0],flush=True)
