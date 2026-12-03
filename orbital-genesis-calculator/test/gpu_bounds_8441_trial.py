"""V33 experimental GPU conditional scan. NEVER used as a pruning certificate.
Derived from frozen V30 fused_scan; no fastmath, explicit FP64.
"""
import math, numpy as np
from numba import cuda,float64,int64
from model_costs import LYRA,PYXIS,FORNAX,CLOCK,PHOENIX
from relaxation_v22_trial import TOTAL,DT,base,growth,period,BUDGETS,COUNTS,UPGRADES,WELLS

@cuda.jit(device=True,inline=True)
def h(m,i):return (m>>i)&1
@cuda.jit(device=True,inline=True)
def full(m,a,b):return (m>>a)&((1<<(b-a+1))-1)==(1<<(b-a+1))-1
@cuda.jit(device=True,inline=True)
def lower_bound(a,v):
    lo=0;hi=len(a)
    while lo<hi:
        mid=(lo+hi)//2
        if a[mid]<v:lo=mid+1
        else:hi=mid
    return lo
@cuda.jit(device=True,inline=True)
def upper_bound(a,v):
    lo=0;hi=len(a)
    while lo<hi:
        mid=(lo+hi)//2
        if a[mid]<=v:lo=mid+1
        else:hi=mid
    return lo
@cuda.jit(device=True)
def device_counts(E,gift,maxorb,retain,free,fast,n,U,budgets,counts,upgrades,wells):
    gi=1 if gift else 0
    budget=E*(1.+1e-8)
    j0=upper_bound(budgets[gi,0,retain,free,0],budget)-1
    for i in range(6):n[i]=counts[gi,0,retain,free,0,j0,i]
    um=upgrades[gi,0,retain,free,0,j0]
    for i in range(10):U[i]=(um>>i)&1
    for i in range(6,maxorb):
        j=upper_bound(budgets[gi,i-5,retain,free,0],budget)-1
        n[i]=counts[gi,i-5,retain,free,0,j,i]
    buys=0
    for i in range(maxorb):buys+=n[i]
    jl=j0 if not fast else upper_bound(budgets[gi,0,retain,free,1],budget)-1
    return buys,wells[gi,0,retain,free,fast,jl]
@cuda.jit(device=True,fastmath=False)
def device_scan(m,B,seconds,start,paid,round_factor,bs,lb,idx,rr,budgets,counts,upgrades,wells):
    # Cumulative generated energy never decreases; it bounds every actual
    # purchase expenditure, so each independent price threshold is safe.
    flow=2.53*(1.25 if h(m,28) else 1.)
    gift=10 if h(start,12) else 0
    E=1e9 if h(start,34) else 1e6 if h(start,33) else 1e3 if h(start,31) else 10.
    H=E
    Ngen=cuda.local.array(8,float64);n=cuda.local.array(8,int64);N=cuda.local.array(8,float64)
    for i in range(8):Ngen[i]=0.;n[i]=0;N[i]=0.
    e=float(B);S=max(0.,float(B)-paid)
    U=cuda.local.array(10,int64)
    for i in range(10):U[i]=0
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
    out=float(seconds)
    step=0
    for sec in range(1,seconds+1):
        end=int(math.ceil(sec*flow/DT))
        while step<end:
            if e>=TOTAL or E>=1e150:
                return min(out,float(sec-1))
            buys,L=device_counts(E,gift,maxorb,h(start,13),h(m,14),h(m,27),n,U,budgets,counts,upgrades,wells)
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
        if e>=TOTAL:return min(out,float(sec-1))
        value=min(TOTAL,e+D)
        if value>B or value>=TOTAL:
            j=min(len(bs)-1,lower_bound(bs,value+1e-7))
            out=min(out,sec+lb[j,idx,rr])
        if sec-1>=out:return out
        if e+D>=TOTAL and not passive:
            return min(out,float(sec)+lb[len(bs)-1,idx,rr])
    return out


@cuda.jit(fastmath=False)
def kernel(ms,b,st,p,rf,rr,idx,bs,tab,budgets,counts,upgrades,wells,out):
    i=cuda.grid(1)
    if i<len(ms):
        out[i]=device_scan(ms[i],b[i],650,st[i],p[i],rf[i],bs,tab,idx[i],rr[i],budgets,counts,upgrades,wells)

class GPUScan:
    def __init__(self,bs,tab):
        self.common=[cuda.to_device(np.ascontiguousarray(a)) for a in (bs,tab,BUDGETS,COUNTS,UPGRADES,WELLS)]
    def run(self,*cols):
        d=[cuda.to_device(np.ascontiguousarray(a)) for a in cols]
        out=cuda.device_array(len(cols[0]),np.float64)
        kernel[(len(cols[0])+127)//128,128](*d,*self.common,out)
        return out.copy_to_host()
