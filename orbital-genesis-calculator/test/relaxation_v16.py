"""Provably optimistic dust-budget abstraction for the fixed V8 model.
No energy spending, individually affordable stars free, maximal syzygy,
optimistic reset gifts, and rounded-up cumulative dust. Time rounded down.
"""
import math, heapq
import numpy as np
from numba import njit
import graph_search_ranked_v5 as g
from solve_trace_v8 import base,growth,period,uc,DT
TOTAL=sum(g.C)
def path_costs():
    d=[math.inf]*37;d[0]=g.C[0];q=[(d[0],0)]
    while q:
        c,i=heapq.heappop(q)
        if c!=d[i]:continue
        for j in range(37):
            if g.A[i]>>j&1 and c+g.C[j]<d[j]:
                d[j]=c+g.C[j];heapq.heappush(q,(d[j],j))
    return d
PATH=path_costs()
@njit(cache=True)
def h(m,i):return (m>>i)&1
@njit(cache=True)
def full(m,a,b):return (m>>a)&((1<<(b-a+1))-1)==(1<<(b-a+1))-1
@njit(cache=True)
def upper_curve(m,B,seconds,start,paid,round_factor):
    # Cumulative generated energy never decreases; it bounds every actual
    # purchase expenditure, so each independent price threshold is safe.
    flow=2.53*(1.25 if h(m,28) else 1.)
    gift=10 if h(start,12) else 0
    E=1e9 if h(start,34) else 1e6 if h(start,33) else 1e3 if h(start,31) else 10.
    Ngen=np.zeros(8);n=np.zeros(8,np.int64);N=np.zeros(8)
    e=float(B);S=max(0.,float(B)-paid)
    U=np.zeros(10,np.int64)
    maxorb=8 if h(m,17) else 7 if h(m,0) else 6
    ms=0
    for i in range(37):ms+=h(m,i)
    # A complete constellation also requires its entire price, not merely
    # that every individual node has some affordable path.
    lyra=full(m,1,7) and B>=660
    pyxis=full(m,8,14) and B>=1180
    fornax=full(m,15,21) and B>=1464
    clock=full(m,22,28) and B>=1468
    phoenix=full(m,29,36) and B>=3680
    allprod=(1.5 if h(m,0) else 1.)*(1+ms/25 if h(m,21) else 1.)*(1.5 if fornax else 1.)
    speed=(1.25 if h(m,22) else 1.)*(1.5 if clock else 1.)
    dm=(2. if h(m,29) else 1.)*(round_factor if h(m,30) else 1.)*(3. if h(m,32) else 1.)*(2. if phoenix else 1.)
    passive=pyxis
    out=np.zeros((seconds+1,2));out[0,0]=B;out[0,1]=B
    step=0
    for sec in range(1,seconds+1):
        end=int(math.ceil(sec*flow/DT))
        while step<end:
            if e>=TOTAL or E>=1e150:
                out[sec:,0]=TOTAL;out[sec:,1]=TOTAL;return out
            for i in range(10):
                U[i]=1 if h(start,13) or E>=uc[i]*(1.-1e-10) else 0
            buys=0
            for i in range(maxorb):
                # Max purchased count: ceil(log price) + one deliberately
                # overcounts borderline prices. Gifts can only increase count.
                # Paid cumulative geometric cost is bounded by total
                # generated energy, even though energy is never deducted here.
                free=gift if i<4 else 0
                n[i]=max(free,int(math.floor(math.log(growth[i]**free+E*(1.+1e-8)*(growth[i]-1.)/base[i])/math.log(growth[i]))))
                N[i]=n[i]+Ngen[i];buys+=n[i]
            gr=7. if h(m,27) else 10.
            if h(m,14):L=max(0,int(math.floor(math.log(E*(1.+1e-8)/1000.)/math.log(gr)))+1)
            else:L=max(0,int(math.floor(math.log(1.+E*(1.+1e-8)*(gr-1.)/1000.)/math.log(gr))))
            # Earliest possible first activation: even if the charge upgrade
            # were granted at time zero, no syzygy precedes this point.
            active=step*DT+DT+1e-6>=45.*(.8 if h(m,2) else 1.)*(.7 if lyra else 1.)*.75
            G=(1+(.06+.01*U[7]+.02*h(m,23)+.03*h(m,26))*L)*(1.2 if U[2] else 1.)*speed*allprod*((1.25+.25*h(m,5)) if active else 1.)
            tier=2.+.1*U[4]+.1*h(m,18)
            em=(2. if U[0] else 1.)*(1+.02*buys if U[1] else 1.)*(5. if h(m,15) else 1.)*(1+math.log10(1+e))**(2*h(m,19))*(1+S)**(.5+.1*h(m,20))*(1+L/10 if h(m,25) else 1.)
            if active:em*=(3+2*h(m,1))*(2. if h(m,6) else 1.)*(1.5 if lyra else 1.)
            wind=min(10.,1+step*DT/60.) if h(m,16) else 1.
            logmul=1+max(0.,math.log10(max(E,1.))) if U[8] else 1.
            E+=(1+N[0]*tier**(n[0]//10)*G*em*wind*logmul)*DT
            E*=1.000000000001
            for i in range(1,maxorb):
                Ngen[i-1]+=N[i]*G/period[i]*tier**(n[i]//10)*(1.5 if U[6] and i>=4 else 1.)*(2. if h(m,24) and i>=6 else 1.)*DT
                Ngen[i-1]*=1.000000000001
            D=math.ceil(dm*(2. if U[9] else 1.)*(E/1e12)**.12) if E>=1e12 else 0.
            if passive:
                gain=D*.01*DT;S+=gain;e+=gain
            step+=1
        out[sec,0]=min(TOTAL,e+D);out[sec,1]=min(TOTAL,e)
        if e+D>=TOTAL and not passive:
            out[sec:,0]=TOTAL;out[sec:,1]=B;return out
    return out


START= sum(1<<i for i in (12,13,31,33,34))
def signature(m):
    m&=START
    if m>>34&1:m&=~((1<<31)|(1<<33))
    elif m>>33&1:m&=~(1<<31)
    return m
SIGS=tuple(signature((1<<12 if a else 0)|(1<<13 if b else 0)|gift) for a in (0,1) for b in (0,1) for gift in (0,1<<31,1<<33,1<<34))
INDEX={m:i for i,m in enumerate(SIGS)}
class Relaxation:
    def __init__(self,horizon=650):
        self.b=np.array(sorted(set(range(0,81))|set(PATH)|{TOTAL}|set(int(math.ceil(v)) for v in np.geomspace(81,TOTAL,160))),dtype=float)
        self.b=self.b[self.b<=TOTAL]
        self.lb=np.zeros((len(self.b),len(SIGS)));self.mask=[sum(1<<j for j,c in enumerate(PATH) if c<=B) for B in self.b]
        for i in range(len(self.b)-2,-1,-1):
            B=self.b[i];m=self.mask[i];smax=signature(m);jmax=INDEX[smax]
            # Maximal initial state first: same-budget reset can improve
            # reset rewards for other signatures, but not for this one.
            ordered=[smax]+[s for s in SIGS if s!=smax]
            for s in ordered:
                tr=upper_curve(m,B,horizon,s,0.,5.)
                best=float(horizon)
                j=int(np.searchsorted(tr[:,1],TOTAL))
                if j<len(tr):best=min(best,max(0,j-1))
                js=np.searchsorted(tr[:,0],self.b[i:-1],side="right")
                for j,k in zip(range(i+1,len(self.b)),js):
                    if k<len(tr):
                        best=min(best,1+max(0,int(k)-1)+self.lb[j,jmax])
                if s!=smax and js[0]<len(tr):
                    best=min(best,1+max(0,int(js[0])-1)+self.lb[i,jmax])
                self.lb[i,INDEX[s]]=best
        self.lb=np.minimum.accumulate(self.lb,axis=0)
    def value(self,e,start):
        i=min(len(self.b)-1,int(np.searchsorted(self.b,max(0.,e)+1e-7)))
        return float(self.lb[i,INDEX[signature(start)]])
    def values(self,e,start):
        i=np.minimum(len(self.b)-1,np.searchsorted(self.b,np.maximum(0.,e)+1e-7))
        return self.lb[i,INDEX[signature(start)]]
if __name__=="__main__":
    import time
    t=time.perf_counter();r=Relaxation()
    for B in (0,2,3,9,20,50,100,300,500,1000,3000,5000,8000):
        print(B,r.value(B,0),r.value(B,START))
    print("seconds",time.perf_counter()-t)
