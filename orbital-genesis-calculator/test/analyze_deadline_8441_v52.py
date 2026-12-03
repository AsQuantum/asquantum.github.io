"""Exact graph-frontier purchase counting + second-collapse deadline audit.
Independent, read-only; no production/search DB writes."""
from run_8441_perf import ROOT
from run_8441_v46 import load_dp
from run_8441_v45 import load_anchor_dp,anchor,NA
from run_8441_v33 import spent,signature,INDEX,EPS,g
from solve_trace_v8 import trace_segment,DT
from pathlib import Path
from collections import defaultdict,Counter
import numpy as np,math,json,time
N=len(g.C);ALL=g.ALL;TOTAL=sum(g.C)
A=[tuple(j for j in range(N) if g.A[i]>>j&1) for i in range(N)]
def topology():
    layers=[];F=[];states=[()]
    peak=0
    for v in range(N):
        live=F+[v];keep=[i for i,u in enumerate(live) if u==0 or any(w>v for w in A[u])]
        new=[];index={};trans=[]
        for labels in states:
            row=[]
            for pick in (0,1):
                if v==0 and not pick:row.append(-1);continue
                z=list(labels)+[0]
                if pick:
                    ns={z[i] for i,u in enumerate(F) if u in A[v] and z[i]}
                    label=min(ns) if ns else max(z)+1
                    z[-1]=label;z=[label if x in ns else x for x in z]
                kept=[z[i] for i in keep];present=set(kept)
                if any(x and x not in present for x in z):
                    row.append(-1);continue
                if v==N-1 and len(present-{0})!=1:row.append(-1);continue
                ren={};key=tuple(ren.setdefault(x,len(ren)+1) if x else 0 for x in kept)
                if key not in index:index[key]=len(new);new.append(key)
                row.append(index[key])
            trans.append(tuple(row))
        layers.append((len(new),tuple(trans)))
        F=[live[i] for i in keep];states=new;peak=max(peak,len(states))
    return layers,peak
LAYERS,PEAK=topology()
def prefix_counts(parent,cap):
    # Nonempty connected extensions; vertices in parent are forced, free.
    dp=np.ones((1,cap+1),dtype=np.int64);dp[0,1:]=0
    for v,(n,edges) in enumerate(LAYERS):
        out=np.zeros((n,cap+1),dtype=np.int64);forced=bool(parent>>v&1)
        c=0 if forced else int(g.C[v])
        for i,(a,b) in enumerate(edges):
            if a>=0 and not forced:out[a]+=dp[i]
            if b>=0 and c<=cap:out[b,c:]+=dp[i,:cap+1-c]
        dp=out
    prefix=np.cumsum(dp.sum(axis=0))
    if not parent:prefix+=1
    return prefix
def main():
    t0=time.perf_counter()
    assert int(prefix_counts(0,TOTAL)[-1])==25259297
    p=Path(__file__).with_name('root-deadline-8441-v50.json')
    root=json.loads(p.read_text(encoding='utf8'));T=root['deadline']
    bs,e,_=load_dp();b,a,_=load_anchor_dp();assert np.array_equal(bs,b)
    joint=np.maximum(a,e[:,:,None,:])
    groups=defaultdict(list);by_dust=Counter();raw_events=0;terminal=0;labels=defaultdict(list)
    for d,m in root['survivors']:
        paid=spent(m);t=root['events'][str(d)];base=t+1+18.5;L=T-base
        flow=2.53*(1.25 if m>>28&1 else 1.)
        req=max(0,int(L*flow/DT+1e-10))
        tr,_=trace_segment(m,float(d-paid),float(d),1,False,((req+255)//256)*256,np.empty(0),True,0,0)
        tr=tr[tr[:,0]<=L+1e-10]
        need=TOTAL-paid
        if np.any((tr[:,3]>=need)|((tr[:,1]+tr[:,3]>=need)&(tr[:,1]>0)&(tr[:,0]+1<=L))):terminal+=1
        # Discard repeated equivalent events only in nonpassive rounds.
        if not g.full(m,8,14):
            u=tr[:,7] if m>>13&1 else np.zeros(len(tr))
            first=np.r_[True,(tr[1:,1]!=tr[:-1,1])|(u[1:]!=u[:-1])]
        else:first=np.ones(len(tr),dtype=bool)
        ix=np.flatnonzero(first&(tr[:,1]>0)&(tr[:,0]+1<L+1e-10))
        raw_events+=len(ix)
        if not len(ix):continue
        q=tr[ix];B=np.maximum(q[:,4]+q[:,1],q[:,3]+q[:,1]+paid)
        j=np.minimum(len(bs)-1,np.searchsorted(bs,B+1e-7))
        cert=base+q[:,0]+1+joint[j,INDEX[signature(m)],anchor(m),2]-EPS
        for row in q[cert<T]:
            budget=min(TOTAL-paid,math.floor(row[1]+row[3]))
            groups[m].append((d,budget))
            earned=float(row[4]+row[1]);available=float(row[3]+row[1]+paid)
            assert earned==available and earned.is_integer(),(m,earned,available)
            start=m&g.START
            for hi in (34,33):
                if start>>hi&1:
                    start&=~sum(1<<j for j in (31,33) if j<hi);break
            u=int(row[7]) if m>>13&1 else 0
            key=(int(earned),start,u)
            labels[key].append((t+float(row[0])+2.,m,d,budget))
            by_dust[d]+=1
    print('geometry peak',PEAK,'root choices',len(root['survivors']),'unique parents',len(groups),'second reward events raw',raw_events,'after deadline bound',sum(by_dust.values()),'terminal witnesses',terminal,flush=True)
    antichain=defaultdict(list);dominated=0
    for key,events in labels.items():
        kept=[]
        for t,m,d,b in sorted(events,key=lambda z:(z[0],z[1].bit_count(),z[1])):
            if any((p&~m)==0 for p in kept):
                dominated+=1;continue
            kept.append(m);antichain[m].append((d,b))
    print('semantic event classes',len(labels),'dominated events',dominated,'surviving',sum(map(len,antichain.values())),flush=True)
    totals=Counter();after=Counter();max_choices=0;largest=None
    for m,events in groups.items():
        cap=max(b for d,b in events);p=prefix_counts(m,cap)
        # Check exact direct enumeration on a handful of small caps.
        if max_choices==0:assert int(p[min(5,cap)])==sum(1 for _ in g.combinations(m,min(5,cap)))
        for d,b in antichain[m]:after[d]+=int(p[b])
        for d,b in events:
            n=int(p[b]);totals[d]+=n
            if n>max_choices:max_choices=n;largest=(d,m,b)
    print('second legal purchases',sum(totals.values()),'max at one event',max_choices,'largest',largest,'elapsed',time.perf_counter()-t0,flush=True)
    print('after exact subset/time dominance',sum(after.values()),'avoided',sum(totals.values())-sum(after.values()),flush=True)
    print('by first dust',sorted(totals.items()),flush=True)
    out=Path(__file__).with_name('second-deadline-8441-v52.json')
    out.write_text(json.dumps(dict(deadline=T,root_choices=len(root['survivors']),raw_events=raw_events,remaining_events=sum(by_dust.values()),total_purchase_transitions=sum(totals.values()),by_first_dust=dict(totals),max_choices=max_choices,largest=largest,semantic_classes=len(labels),dominated_events=dominated,after_dominance=sum(after.values())),indent=2),encoding='utf8')
if __name__=='__main__':main()
