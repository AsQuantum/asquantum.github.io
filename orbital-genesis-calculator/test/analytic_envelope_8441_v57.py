"""Refined coupled production envelope. Mathematical bounds on the same
discrete recurrence; no fitted curves or substituted continuous ODE.
Research only: no binary64 interval-rounding certificate yet.
"""
import math
import numpy as np
from numba import njit
from solve_trace_v8 import DT,poly_energy,poly_orbits,dust_reward
from analytic_envelope_8441_v54 import phase,crossing_window

@njit(cache=True)
def multiplier(E,S,e,S0,e0,p,q,log):
    x=((1+S)/(1+S0))**p
    if q:x*=((1+math.log10(1+e))/(1+math.log10(1+e0)))**q
    if log:x*=1+max(0.,math.log10(max(E,1.)))
    return x

@njit(cache=True)
def subblock(z,N,w,n,cap,loE,hiE,loH,hiH,loS,hiS,loe,hie):
    E,H,S,earned,_,a,dm,p,q,passive,log,pre,_,b,span,v=z
    al=a.copy();au=a.copy()
    al[0]*=multiplier(loE,loS,loe,S,earned,p,q,log)
    low=poly_energy(loE,N,al,DT,n,w,b)
    # An upper bound valid through the first crossing. For n=1 all
    # feedback is evaluated at the initial endpoint, not the barrier.
    localcap=hiE if n==1 else cap
    high=math.inf
    for _ in range(3):
        gain=dust_reward(max(hiH,localcap),dm,pre)*.01*DT*(n-1) if passive else 0.
        au[0]=a[0]*multiplier(localcap,hiS+gain,hie+gain,S,earned,p,q,log)
        high=poly_energy(hiE,N,au,DT,n,w,b)
        if n==1 or high>=localcap or high>=cap:break
        localcap=max(hiE,high)
    return low,high

@njit(cache=True)
def refined_window(z,target,max_ticks,block=4):
    E,H,S,e,N0,a,dm,p,q,passive,log,pre,w,b,span,v=z
    oldlo,oldhi,cap=crossing_window(z,target,max_ticks)
    span=min(span,max_ticks)
    if oldlo==oldhi or span<=0:return oldlo,oldhi,cap
    N=N0.copy()
    loE=hiE=E;loH=hiH=H;loS=hiS=S;loe=hie=e
    earliest=span+1;latest=span+1;pos=0
    while pos<span:
        n=min(block,span-pos)
        ww=w+b*pos
        L,U=subblock(z,N,ww,n,cap,loE,hiE,loH,hiH,loS,hiS,loe,hie)
        if earliest==span+1 and U>=cap:
            l=0;r=n
            while r-l>1:
                mid=(l+r)//2
                _,upper=subblock(z,N,ww,mid,cap,loE,hiE,loH,hiH,loS,hiS,loe,hie)
                if upper>=cap:r=mid
                else:l=mid
            earliest=pos+r
        if L>=cap:
            l=0;r=n
            while r-l>1:
                mid=(l+r)//2
                lower,_=subblock(z,N,ww,mid,cap,loE,hiE,loH,hiH,loS,hiS,loe,hie)
                if lower>=cap:r=mid
                else:l=mid
            latest=pos+r
            break
        # Conditional on no crossing yet, clamp upper to the barrier.
        # Orbit cascade is independent of feedback during this phase.
        loE=L;hiE=min(U,cap)
        if passive:
            gl=dust_reward(loH,dm,pre)*.01*DT*n
            gh=dust_reward(max(hiH,hiE),dm,pre)*.01*DT*n
            loS+=gl;loe+=gl;hiS+=gh;hie+=gh
        loH=max(loH,loE);hiH=max(hiH,hiE)
        poly_orbits(N,a,DT,n)
        pos+=n
    return max(oldlo,earliest),min(oldhi,latest),cap

def audit():
    import json
    from run_8441_perf import ROOT
    from solve_trace_v8 import trace_segment
    import graph_search_ranked_v5 as g
    _,hist=json.loads((ROOT/'best-route-8441-v47.json').read_text(encoding='utf8'))['best']
    st=(0,0.,0.,0,0,0);cases=[]
    for k,h in enumerate(hist):
        cases.append((f'round{k+1}',*st,h['time']))
        m,S,E,r,start,u=st
        st=(h['mask'],h['after'],E+h['dust'],r+1,h['reset_mask'],h['retained_upgrades'])
    cases.append(('all37',g.ALL,83.,8524.,4,g.ALL,1023,120.))
    cases.append(('no_passive',g.ALL^(1<<14),83.,8524.,4,g.ALL^(1<<14),1023,120.))
    count=oldexact=newexact=improved=oldwidth=newwidth=0
    for name,m,S,e,r,start,u,seconds in cases:
        flow=2.53*(1.25 if m>>28&1 else 1.)
        steps=int(seconds*flow/DT+1e-10)
        tr,_=trace_segment(m,S,e,r,False,steps,np.empty(0),False,start,u)
        state=np.empty(0);local=[0,0,0]
        for k in np.unique(np.linspace(1,len(tr)-2,120,dtype=int)):
            _,state=trace_segment(m,S,e,r,False,int(k),state,False,start,u)
            z=phase(m,r,state)
            nspan=min(z[-2],len(tr)-k)
            if nspan<1:continue
            oldlo,oldhi,cap=crossing_window(z,math.inf,nspan)
            lo,hi,_=refined_window(z,math.inf,nspan)
            future=tr[k:k+nspan,5]
            hits=np.flatnonzero(future>=cap)
            actual=int(hits[0])+1 if len(hits) else nspan+1
            assert oldlo<=actual<=oldhi,(name,k,oldlo,actual,oldhi)
            assert lo<=actual<=hi,(name,k,lo,actual,hi)
            count+=1;oldexact+=oldlo==oldhi;newexact+=lo==hi
            improved+=hi-lo<oldhi-oldlo;oldwidth+=oldhi-oldlo;newwidth+=hi-lo
            local[0]+=1;local[1]+=oldhi-oldlo;local[2]+=hi-lo
        print(name,'windows / old width / refined width',local,flush=True)
    print('total',count,'exact old/new',oldexact,newexact,'improved',improved,'sum width old/new',oldwidth,newwidth,flush=True)
if __name__=='__main__':audit()
