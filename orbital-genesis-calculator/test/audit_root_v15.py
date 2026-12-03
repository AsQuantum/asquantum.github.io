"""Root-bound audit, no mutation of any production/search database."""
import json,math,time,collections
from pathlib import Path
import numpy as np
import graph_search_ranked_v5 as g
from solve_event_v5 import sim,adjust_trace
from relaxation_v15 import Relaxation,TOTAL
def main():
    t0=time.perf_counter()
    T,h=json.loads(Path('best-route-v14.json').read_text(encoding='utf-8'))['best']
    r=Relaxation(math.ceil(T)+2)
    tr=sim(0,0.,0.,0,np.empty(0),trace_mode=True,limit=T-19.5,start_m=0,initial_u=0)
    rows={}
    for tt,d,H,b,e,E,pre,u in tr:
        if d>0:rows.setdefault(int(d),(float(tt),float(d),float(H),float(b),float(e),int(u)))
    groups=collections.defaultdict(list)
    n=0;cheap=0
    for d,(tt,D,H,b,e,u) in rows.items():
        for m,c,o in g.combinations(0,d):
            n+=1;x=g.State(m,b+D-c,e+D,1,tt+1+.5*len(o),(),0,0)
            floor=.5*(37-m.bit_count())
            if x.t+floor+r.value(x.e)>=T:cheap+=1;continue
            groups[g.normal_key(x)].append(x)
    print('bound',T,'root',n,'cheap prune',cheap,'unique physics',len(groups),flush=True)
    # Deterministic stratified sample, across all reward/production classes.
    gs=list(groups.values());sample=gs[::max(1,len(gs)//1800)]
    tested=dead=0;rewards=collections.Counter();pruned=collections.Counter()
    for states in sample:
        x=states[0];lim=max(T-v.t-.5*(37-v.m.bit_count()) for v in states)
        tr=sim(x.m,x.s,x.e,x.r,np.empty(0),trace_mode=True,limit=lim,start_m=x.start,initial_u=x.u)
        for v in states:
            floor=.5*(37-v.m.bit_count());limit=T-v.t-floor
            cut=tr[:np.searchsorted(tr[:,0],limit+1e-10,side='right')]
            if not g.full(v.m,8,14):cut=adjust_trace(cut,v.m,v.r,v.e)
            tested+=1;rewards[int(v.e)]+=1
            c=TOTAL-sum(g.C[i] for i in range(37) if v.m>>i&1)
            possible=v.s>=c or (len(cut) and np.any(cut[:,3]>=c))
            if not possible and len(cut):
                ix=cut[:,1]>0
                if np.any(ix):
                    a=cut[ix]
                    lb=v.t+floor+1+a[:,0]+r.values(a[:,4]+a[:,1])
                    possible=bool(np.any(lb<T))
            if not possible:dead+=1;pruned[int(v.e)]+=1
    print('sample',tested,'pruned',dead,'fraction',dead/max(1,tested),'elapsed',time.perf_counter()-t0,flush=True)
    print('reward buckets',[(k,rewards[k],pruned[k]) for k in sorted(rewards) if k in (2,3,5,7,9,12,20,30,40,50,60,70)],flush=True)
if __name__=='__main__':main()
