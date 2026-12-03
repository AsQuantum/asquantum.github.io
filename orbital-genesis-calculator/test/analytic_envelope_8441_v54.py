"""Analytic bounds for an event-free Euler interval. Not a fitted curve.
The bounds are mathematical (real arithmetic), not yet binary64 certificates.
Never use for proof pruning until numerical rounding is certified.
"""
import math
import numpy as np
from numba import njit
from solve_trace_v8 import DT, poly_energy, poly_orbits, dust_reward, has, full, period, uc

@njit(cache=True)
def phase(m,rounds,state,challenge=False):
    step,E,H,S,earned,L,gp,ct,active,buys=state[:10]
    N=state[10:18].copy()
    n=state[18:26].astype(np.int64)
    prices=state[26:34]
    U=state[34:44].astype(np.int64)
    maxorb=8 if has(m,17) else 7 if has(m,0) else 6
    v=min(prices[:maxorb])
    for i in range(10):
        if not U[i]:v=min(v,uc[i])
    if not challenge:v=min(v,gp)
    ms=0
    for i in range(37):ms+=has(m,i)
    allprod=(1.5 if has(m,0) else 1.)*(1+ms/25 if has(m,21) else 1.)*(1.5 if full(m,15,21) else 1.)
    mapspeed=(1.25 if has(m,22) else 1.)*(1.5 if full(m,22,28) else 1.)
    dm=(2. if has(m,29) else 1.)*(min(5.,1+rounds/10.) if has(m,30) else 1.)*(3. if has(m,32) else 1.)*(2. if full(m,29,36) else 1.)
    passive=full(m,8,14) and not challenge
    chargebase=45.*(.8 if has(m,2) else 1.)*(.7 if full(m,1,7) else 1.)
    if active<=1e-9:
        ct-=DT
        if ct<=1e-9:
            active=8.+4*has(m,4)
            ct=chargebase*(.75 if U[5] else 1.)
    A=active>1e-9
    span=max(1,math.ceil((active if A else ct)/DT-1e-9))
    G=(1+(.06+.01*U[7]+.02*has(m,23)+.03*has(m,26))*L)*(1.2 if U[2] else 1.)*mapspeed*allprod*(1.25+.25*has(m,5) if A else 1.)
    tier=2.+.1*U[4]+.1*has(m,18)
    p=.5+.1*has(m,20);q=2*has(m,19)
    em=(2. if U[0] else 1.)*(1+.02*buys if U[1] else 1.)*(5. if has(m,15) else 1.)*(1+math.log10(1+earned))**q*(1+S)**p*(1+L/10 if has(m,25) else 1.)
    if A:em*=(3+2*has(m,1))*(2. if has(m,6) else 1.)*(1.5 if full(m,1,7) else 1.)
    a=np.zeros(8)
    a[0]=tier**(n[0]//10)*G*em
    for i in range(1,maxorb):
        a[i]=G/period[i]*tier**(n[i]//10)*(1.5 if U[6] and i>=4 else 1.)*(2. if has(m,24) and i>=6 else 1.)
    clockscale=1.25 if has(m,28) else 1.
    w=min(10.,1+step*DT/(60*clockscale)) if has(m,16) else 1.
    b=DT/(60*clockscale) if has(m,16) and w<10. else 0.
    if b>0:span=min(span,max(1,math.floor((10-w)/b+1e-9)+1))
    if v-E<=1e-12*max(1.,v):span=0
    return E,H,S,earned,N,a,dm,p,q,passive,bool(U[8]),bool(U[9]),w,b,span,v

@njit(cache=True)
def energy_bounds(z,ticks,barrier):
    E,H,S,earned,N,a,dm,p,q,passive,log,pre,w,b,span,v=z
    # Before first crossing, E < barrier, H <= max(H0,barrier).
    # The crossing tick itself uses the preceding tick's feedback.
    a0=a.copy();a1=a.copy()
    if log:
        a0[0]*=1+max(0.,math.log10(max(E,1.)))
        a1[0]*=1+max(0.,math.log10(max(barrier,1.)))
    if passive:
        gain=dust_reward(max(H,barrier),dm,pre)*.01*DT*max(0,ticks-1)
        a1[0]*=((1+S+gain)/(1+S))**p
        a1[0]*=((1+math.log10(1+earned+gain))/(1+math.log10(1+earned)))**q
    return poly_energy(E,N,a0,DT,ticks,w,b),poly_energy(E,N,a1,DT,ticks,w,b)

@njit(cache=True)
def crossing_window(z,target,max_ticks):
    E,H,S,earned,N,a,dm,p,q,passive,log,pre,w,b,span,v=z
    cap=min(target,v-1e-12*max(1.,v))
    span=min(span,max_ticks)
    if span==0 or cap<=E:return 0,0,cap
    out=np.empty(2,np.int64)
    for i in range(2):
        which=1-i
        if energy_bounds(z,span,cap)[which]<cap:out[i]=span+1;continue
        l=0;r=span
        while r-l>1:
            mid=(l+r)//2
            if energy_bounds(z,mid,cap)[which]>=cap:r=mid
            else:l=mid
        out[i]=r
    return out[0],out[1],cap

def audit():
    import json
    from run_8441_perf import ROOT
    from solve_trace_v8 import trace_segment as ref
    from solve_trace_analytic_v54 import trace_segment as fast
    import graph_search_ranked_v5 as g
    _,hist=json.loads((ROOT/'best-route-8441-v47.json').read_text(encoding='utf8'))['best']
    st=(0,0.,0.,0,0,0);cases=[]
    for k,h in enumerate(hist):
        cases.append((f'round{k+1}',*st,h['time']))
        m,S,E,r,start,u=st
        st=(h['mask'],h['after'],E+h['dust'],r+1,h['reset_mask'],h['retained_upgrades'])
    cases.append(('all37',g.ALL,83.,8524.,4,g.ALL,1023,120.))
    rows=0;windows=0;exact=0;skip=0;wide=0
    for name,m,S,e,r,start,u,seconds in cases:
        flow=2.53*(1.25 if m>>28&1 else 1.)
        steps=int(seconds*flow/DT+1e-10)
        args=(m,S,e,r,False,steps,np.empty(0))
        tr,state=ref(*args,False,start,u)
        ft,fs=fast(*args,False,start,u)
        assert np.array_equal(tr,ft),name+' dense trace mismatch'
        assert np.array_equal(state,fs),name+' dense state mismatch'
        jt,js=ref(*args,True,start,u)
        kt,ks=fast(*args,True,start,u)
        assert np.array_equal(jt,kt),name+' jump trace mismatch'
        assert np.array_equal(js,ks),name+' jump state mismatch'
        rows+=len(tr)
        for k in np.linspace(1,min(steps,len(tr))-2,24,dtype=int):
            _,st=ref(m,S,e,r,False,int(k),np.empty(0),False,start,u)
            z=phase(m,r,st)
            nspan=min(z[-2],len(tr)-k)
            if nspan<1:continue
            lo,hi,cap=crossing_window(z,math.inf,nspan)
            future=tr[k:k+nspan,5]
            hits=np.flatnonzero(future>=cap)
            actual=int(hits[0])+1 if len(hits) else nspan+1
            assert lo<=actual<=hi,(name,k,lo,actual,hi)
            windows+=1;exact+=lo==hi;skip+=max(0,lo-1);wide=max(wide,hi-lo)
        print(name,'dense and jump bitwise equal',len(tr),'ticks',flush=True)
    print('total ticks',rows,'verified windows',windows,'exact brackets',exact,'no-event ticks',skip,'max bracket width',wide,flush=True)
if __name__=='__main__':audit()
