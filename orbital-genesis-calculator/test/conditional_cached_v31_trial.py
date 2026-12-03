"""Exact fusion of V22 optimistic envelope and V23/V24 scan; unchanged arithmetic."""
import math,numpy as np
from numba import njit
from relaxation_v22_trial import h,full,TOTAL,DT,base,growth,period,BUDGETS,COUNTS,UPGRADES,WELLS
@njit(cache=False)
def counts_until(E,gift,maxorb,retain,free,fast,n,U):
    gi=1 if gift else 0
    budget=E*(1.+1e-8)
    j0=np.searchsorted(BUDGETS[gi,0,retain,free,0],budget,side="right")-1
    nxt=BUDGETS[gi,0,retain,free,0,j0+1]
    for i in range(6):n[i]=COUNTS[gi,0,retain,free,0,j0,i]
    um=UPGRADES[gi,0,retain,free,0,j0]
    for i in range(10):U[i]=(um>>i)&1
    for i in range(6,maxorb):
        j=np.searchsorted(BUDGETS[gi,i-5,retain,free,0],budget,side="right")-1
        n[i]=COUNTS[gi,i-5,retain,free,0,j,i]
        nxt=min(nxt,BUDGETS[gi,i-5,retain,free,0,j+1])
    buys=0
    for i in range(maxorb):buys+=n[i]
    jl=j0 if not fast else np.searchsorted(BUDGETS[gi,0,retain,free,1],budget,side="right")-1
    nxt=min(nxt,BUDGETS[gi,0,retain,free,fast,jl+1])
    L=WELLS[gi,0,retain,free,fast,jl]
    return buys,L,nxt
@njit(cache=False)
def cached_scan(m,B,seconds,start,paid,round_factor,bs,lb,idx):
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
    out=float(seconds)
    step=0
    nxt=0.;buys=0;L=0;wallet_cap=np.inf
    for sec in range(1,seconds+1):
        end=int(math.ceil(sec*flow/DT))
        while step<end:
            if e>=TOTAL or E>=1e150:
                return min(out,float(sec-1))
            # E is monotone. Exact same searchsorted indices until the next threshold.
            if E*(1.+1e-8)>=nxt:
                buys,L,nxt=counts_until(E,gift,maxorb,h(start,13),h(m,14),h(m,27),n,U)
                wallet_cap=np.inf
                if buys-4*gift+L+10<2000:
                    for i in range(6):
                        wallet_cap=min(wallet_cap,base[i]*growth[i]**n[i]*(1.+1e-8))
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
            wallet=min(E,wallet_cap)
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
        if e>=TOTAL:return min(out,float(sec-1))
        value=min(TOTAL,e+D)
        if value>B or value>=TOTAL:
            j=min(len(bs)-1,np.searchsorted(bs,value+1e-7))
            out=min(out,sec+lb[j,idx])
        if sec-1>=out:return out
        if e+D>=TOTAL and not passive:
            return min(out,float(sec)+lb[len(bs)-1,idx])
    return out

