"""Read-only audit of V38 exact fixed-mask envelopes."""
from run_8441_perf import ROOT
from pathlib import Path
import sqlite3,time,math
from numba import njit,set_num_threads
import numpy as np
from fixed_mask_8441_v38 import *
from graph_search_v31_exact import unpack,spent
from conditional_fused_v30_trial import INDEX,signature,fused_scan
from parallel_bounds_v31_trial import batch
from solve_trace_v8 import trace_segment
@njit(cache=False)
def fixed_curve(m,B,seconds,start,paid,round_factor):
    # Cumulative generated energy never decreases; it bounds every actual
    # purchase expenditure, so each independent price threshold is safe.
    flow=2.53*(1.25 if h(m,28) else 1.)
    gift=10 if h(start,12) else 0
    E=1e9 if h(start,34) else 1e6 if h(start,33) else 1e3 if h(start,31) else 10.
    H=E
    Ngen=np.zeros(8);n=np.zeros(8,np.int64);N=np.zeros(8)
    e=float(B);S=max(0.,float(B)-paid)
    U=np.zeros(10,np.int64)
    maxorb=8 if h(m,17) else 7 if h(m,0) else 6
    ms=0
    for i in range(37):ms+=h(m,i)
    # A complete constellation also requires its entire price, not merely
    # that every individual node has some affordable path.
    lyra=full(m,1,7) and B>=LYRA
    pyxis=full(m,8,14) and B>=PYXIS
    fornax=full(m,15,21) and B>=FORNAX
    clock=full(m,22,28) and B>=CLOCK
    phoenix=full(m,29,36) and B>=PHOENIX
    allprod=(1.5 if h(m,0) else 1.)*(1+ms/25 if h(m,21) else 1.)*(1.5 if fornax else 1.)
    speed=(1.25 if h(m,22) else 1.)*(1.5 if clock else 1.)
    dm=(2. if h(m,29) else 1.)*(round_factor if h(m,30) else 1.)*(3. if h(m,32) else 1.)*(2. if phoenix else 1.)
    passive=pyxis
    out=np.full((seconds+1,2),float(B))
    step=0
    for sec in range(1,seconds+1):
        end=int(math.ceil(sec*flow/DT))
        while step<end:
            if e>=TOTAL or E>=1e150:
                out[sec:,:]=TOTAL;return out
            buys,L=fixed_counts(E,gift,maxorb,h(start,13),h(m,14),h(m,27),n,U)
            for i in range(maxorb):
                N[i]=n[i]+Ngen[i]
            # Earliest possible first activation: even if the charge upgrade
            # were granted at time zero, no syzygy precedes this point.
            active=possible_active(step,45.*(.8 if h(m,2) else 1.)*(.7 if lyra else 1.),8.+4*h(m,4))
            G=(1+(.06+.01*U[7]+.02*h(m,23)+.03*h(m,26))*L)*(1.2 if U[2] else 1.)*speed*allprod*((1.25+.25*h(m,5)) if active else 1.)
            tier=2.+.1*U[4]+.1*h(m,18)
            em=(2. if U[0] else 1.)*(1+.02*buys if U[1] else 1.)*(5. if h(m,15) else 1.)*(1+math.log10(1+e))**(2*h(m,19))*(1+S)**(.5+.1*h(m,20))*(1+L/10 if h(m,25) else 1.)
            if active:em*=(3+2*h(m,1))*(2. if h(m,6) else 1.)*(1.5 if lyra else 1.)
            wind=min(10.,1+step*DT/(60.*(1.25 if h(m,28) else 1.))) if h(m,16) else 1.
            # After cheapest-first buys, the wallet is below every next
            # price, unless the 2000-iteration cap was hit. The upper
            # counts also upper-bound the total possible loop iterations.
            wallet=E
            if buys-4*gift+L+10<2000:
                for i in range(6):
                    wallet=min(wallet,base[i]*growth[i]**n[i]*(1.+1e-8))
            logmul=1+max(0.,math.log10(max(wallet,1.))) if U[8] else 1.
            delta=(1+N[0]*tier**(n[0]//10)*G*em*wind*logmul)*DT
            E=(E+delta)*1.000000000001
            H=max(H,min(E,(wallet+delta)*1.000000000001))
            for i in range(1,maxorb):
                Ngen[i-1]+=N[i]*G/period[i]*tier**(n[i]//10)*(1.5 if U[6] and i>=4 else 1.)*(2. if h(m,24) and i>=6 else 1.)*DT
                Ngen[i-1]*=1.000000000001
            D=math.ceil(dm*(2. if U[9] else 1.)*(H/1e12)**.12) if H>=1e12 else 0.
            if passive:
                gain=D*.01*DT;S+=gain;e+=gain
            step+=1
        out[sec,0]=min(TOTAL,e+D)
        out[sec,1]=min(TOTAL,e)
    return out

set_num_threads(8)
with np.load(ROOT/'bound-v24-round-650.npz',allow_pickle=False) as d:bs=d['budget'];tab=d['lb']
p=Path(__file__).parent/'bench-v33'/'v37.sqlite'
db=sqlite3.connect(p.resolve().as_uri()+'?mode=ro',uri=True)
states=[]
for off in (0,10000,100000,250000):
 for raw, in db.execute('SELECT data FROM work WHERE kind=0 ORDER BY p,id LIMIT 1500 OFFSET ?',(off,)):
  states.append(unpack(raw))
db.close()
keys={};sample=[]
for x in states:
 paid=spent(x.m);B=max(x.e,x.s+paid);r=min(40,x.r);st=signature(x.start)
 j=min(len(bs)-1,int(np.searchsorted(bs,max(paid,B)+1e-7)))
 if j==len(bs)-1:continue
 k=(x.m,r,j,st)
 if k not in keys:
  keys[k]=(x.m,float(bs[j]),st,float(paid),min(5.,1+r/10.),min(40,r+1),INDEX[signature(x.m)])
  sample.append(x)
vals=list(keys.values());cols=[np.array(c,dtype=np.int64 if i in (0,2,5,6) else np.float64) for i,c in enumerate(zip(*vals))]
print('unique',len(vals),'samples',len(states),flush=True)
a=time.perf_counter();old=batch(*cols,bs,tab);print('old',time.perf_counter()-a,flush=True)
a=time.perf_counter();new=batch_fixed(*cols,bs,tab);print('new',time.perf_counter()-a,flush=True)
diff=new-old
print('stronger',int((diff>0).sum()),'equal',int((diff==0).sum()),'weaker',int((diff<0).sum()),'mean',float(diff.mean()),'quantile',np.quantile(diff,[0,.25,.5,.75,.9,.99,1]),flush=True)
assert np.all(diff>=0)
rng=np.random.default_rng(8441)
ids=rng.choice(len(sample),min(len(sample),300),replace=False)
tested=0
for i in ids:
 x=sample[i];m,B,st,paid,rf,ri,idx=vals[i]
 flow=2.53*(1.25 if m>>28&1 else 1.)
 limit=90
 tr,_=trace_segment(m,x.s,x.e,x.r,False,int(math.ceil(limit*flow/DT)),np.empty(0),True,x.start,x.u)
 upper=fixed_curve(m,B,limit,st,paid,rf)
 for row in tr:
  sec=min(limit,int(math.ceil(row[0]-1e-10)))
  reward=min(TOTAL,max(row[4]+row[1],row[3]+paid+row[1]))
  direct=min(TOTAL,max(row[4],row[3]+paid))
  if reward>upper[sec,0]+1e-6 or direct>upper[sec,1]+1e-6:
   raise AssertionError(('actual exceeded envelope',x,sec,reward,direct,upper[sec]))
  tested+=1
print('actual trace envelope rows',tested,'states',len(ids),'all covered',flush=True)
