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
# Cheapest-first mandatory costs for orbits, one-off upgrades and wells.
# For a purchase at price p, all strictly cheaper still-available items
# were processed earlier. A free well still requires p in the wallet.
# A tie group is granted together at its cheapest necessary threshold.
# The cap excludes optional orbit types for individual upper counts.
def purchase_tables():
    shape=(2,3,2,2,2,4096)
    budgets=np.full(shape,np.inf)
    counts=np.zeros(shape+(8,),np.int16)
    upgrades=np.zeros(shape,np.int16)
    wells=np.zeros(shape,np.int16)
    for gi in range(2):
        for oi in range(3):
            for retain in range(2):
                for free in range(2):
                    for fast in range(2):
                        k=oi+6;gr=7. if fast else 10.
                        idx=(gi,oi,retain,free,fast)
                        n=np.zeros(8,np.int16);n[:4]=10*gi
                        q=[]
                        for i in range(k):
                            price=base[i]
                            for _ in range(int(n[i])):price*=growth[i]
                            heapq.heappush(q,(price,i))
                        if not retain:
                            for i,p in enumerate(uc):heapq.heappush(q,(p,9+i))
                        heapq.heappush(q,(1000.,8))
                        u=1023 if retain else 0;L=0;cost=0.
                        budgets[idx+(0,)]=0.;counts[idx+(0,)]=n
                        upgrades[idx+(0,)]=u
                        for j in range(1,4096):
                            price=q[0][0]
                            threshold=cost+price
                            if threshold>1e151:break
                            # Conservative ordering for floating-point ties.
                            while q and q[0][0]<=price*(1.+1e-10):
                                v,i=heapq.heappop(q)
                                if i<8:
                                    n[i]+=1;cost+=v
                                    heapq.heappush(q,(v*growth[i],i))
                                elif i==8:
                                    L+=1
                                    if not free:cost+=v
                                    heapq.heappush(q,(v*gr,i))
                                else:
                                    u|=1<<(i-9);cost+=v
                            budgets[idx+(j,)]=threshold
                            counts[idx+(j,)]=n;upgrades[idx+(j,)]=u;wells[idx+(j,)]=L
                        else:raise RuntimeError("purchase table too small")
    return budgets,counts,upgrades,wells
BUDGETS,COUNTS,UPGRADES,WELLS=purchase_tables()
@njit(cache=False)
def shared_counts(E,gift,maxorb,retain,free,fast,n,U):
    gi=1 if gift else 0
    budget=E*(1.+1e-8)
    # Slow well growth has less mandatory spend below each price threshold.
    # Use gr=10 for orbit/upgrade bounds, gr=7 for well count if allowed.
    j0=np.searchsorted(BUDGETS[gi,0,retain,free,0],budget,side="right")-1
    for i in range(6):n[i]=COUNTS[gi,0,retain,free,0,j0,i]
    um=UPGRADES[gi,0,retain,free,0,j0]
    for i in range(10):U[i]=(um>>i)&1
    j=j0
    for i in range(6,maxorb):
        j=np.searchsorted(BUDGETS[gi,i-5,retain,free,0],budget,side="right")-1
        n[i]=COUNTS[gi,i-5,retain,free,0,j,i]
    # Independent count maxima give a conservative total, even for ties.
    buys=0
    for i in range(maxorb):buys+=n[i]
    jl=j0 if not fast else np.searchsorted(BUDGETS[gi,0,retain,free,1],budget,side="right")-1
    L=WELLS[gi,0,retain,free,fast,jl]
    return buys,L
@njit(cache=False)
def upper_curve(m,B,seconds,start,paid,round_factor):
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
            buys,L=shared_counts(E,gift,maxorb,h(start,13),h(m,14),h(m,27),n,U)
            for i in range(maxorb):
                N[i]=n[i]+Ngen[i]
            # Earliest possible first activation: even if the charge upgrade
            # were granted at time zero, no syzygy precedes this point.
            active=step*DT+DT+1e-6>=45.*(.8 if h(m,2) else 1.)*(.7 if lyra else 1.)*.75
            G=(1+(.06+.01*U[7]+.02*h(m,23)+.03*h(m,26))*L)*(1.2 if U[2] else 1.)*speed*allprod*((1.25+.25*h(m,5)) if active else 1.)
            tier=2.+.1*U[4]+.1*h(m,18)
            em=(2. if U[0] else 1.)*(1+.02*buys if U[1] else 1.)*(5. if h(m,15) else 1.)*(1+math.log10(1+e))**(2*h(m,19))*(1+S)**(.5+.1*h(m,20))*(1+L/10 if h(m,25) else 1.)
            if active:em*=(3+2*h(m,1))*(2. if h(m,6) else 1.)*(1.5 if lyra else 1.)
            wind=min(10.,1+step*DT/60.) if h(m,16) else 1.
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
        out[sec,0]=min(TOTAL,e+D);out[sec,1]=min(TOTAL,e)
        if e+D>=TOTAL and not passive:
            out[sec:,0]=TOTAL;out[sec:,1]=B;return out
    return out
