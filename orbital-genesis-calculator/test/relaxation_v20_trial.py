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
# Prefix of cheapest-first orbit purchases; upgrades/gravity are free in
# this relaxation. Separate 6/7/8-orbit tables avoid assuming optional
# orbits were available in the actual trace.
def purchase_tables():
    budgets=np.full((2,3,4096),np.inf)
    counts=np.zeros((2,3,4096,8),np.int64)
    for gi in range(2):
        for oi in range(3):
            k=oi+6
            n=np.zeros(8,np.int64);n[:4]=10*gi
            prices=base.copy()
            for i in range(4):
                for _ in range(10*gi):prices[i]*=growth[i]
            cost=0.
            last=np.zeros(4096)
            budgets[gi,oi,0]=0.;counts[gi,oi,0]=n
            for j in range(1,4096):
                i=int(np.argmin(prices[:k]))
                cost+=prices[i]
                if cost>1e151:break
                budgets[gi,oi,j]=cost
                last[j]=prices[i]
                n[i]+=1;counts[gi,oi,j]=n
                prices[i]*=growth[i]
            # Near-tied prices may be ordered differently by floating
            # point arithmetic. Grant every tied unit if a prefix reaches
            # the tie group (but keep the actual prefix length for buys).
            end=int(np.isfinite(budgets[gi,oi]).sum())
            for j in range(end-2,0,-1):
                if last[j+1]<=last[j]*(1.+1e-10):
                    counts[gi,oi,j]=counts[gi,oi,j+1]
    return budgets,counts
BUDGETS,COUNTS=purchase_tables()
@njit(cache=True)
def shared_counts(E,gift,maxorb,n):
    gi=1 if gift else 0
    # For each orbit, use the fewest orbit types that must actually
    # be unlocked if that orbit exists. Extra orbit types consume budget.
    j0=np.searchsorted(BUDGETS[gi,0],E*(1.+1e-8),side="right")-1
    for i in range(6):n[i]=COUNTS[gi,0,j0,i]
    j=j0
    for i in range(6,maxorb):
        j=np.searchsorted(BUDGETS[gi,i-5],E*(1.+1e-8),side="right")-1
        n[i]=COUNTS[gi,i-5,j,i]
    # Total count grows weakly with the number of eligible item types.
    return j+4*gift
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
            buys=shared_counts(E,gift,maxorb,n)
            for i in range(maxorb):
                N[i]=n[i]+Ngen[i]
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
