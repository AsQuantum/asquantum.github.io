import math, numpy as np
from numba import njit
names=['北极星','竖琴之弦','织女星','双双星','余响','共鸣弦','渐台三','渐台二','第一个齿轮','第二个齿轮','调速器','设计图','备用轨道','罗针','指北之针','余烬','风箱','窑口','坩埚','天苑增三','炉床','炉心','摆锤','擒纵机构','分针','时针','齿轮组','发条','最后一刻','火鸟六','重生之翼','灰烬余温','朱红之尾','火焰之羽','残火','不灭之焰','转生']
cost=np.array([1,2,5,12,30,60,150,400,2,5,12,30,80,250,800,2,6,15,40,100,300,1000,2,5,20,40,300,100,1000,2,12,5,80,30,250,800,2500],dtype=np.int64)
edges=[(0,1),(1,2),(2,3),(2,4),(3,4),(4,5),(4,7),(5,6),(6,7),(0,8),(8,9),(9,10),(10,11),(11,12),(12,13),(13,14),(0,15),(15,16),(15,17),(17,18),(17,19),(19,20),(19,21),(19,7),(0,22),(22,23),(23,24),(24,25),(25,26),(25,27),(26,28),(14,23),(0,29),(29,30),(29,31),(30,36),(30,22),(31,33),(33,32),(32,16),(32,34),(34,35),(33,35),(35,36)]
adj=[0]*37
for a,b in edges: adj[a]|=1<<b;adj[b]|=1<<a
base=np.array([10,1e2,1e4,1e6,1e8,1e10,1e13,1e17]); growth=np.array([1.5,2.3,3.6,6.,9.,13.,20.,30.]); period=np.array([1,2,3.5,5.5,8,11,15,20.]); uc=np.array([100,3e3,1e5,1e6,1e7,1e8,1e9,1e10,1e11,5e11])
@njit(cache=True)
def has(m,i): return (m>>i)&1
@njit(cache=True)
def full(m,a,b): return ((m>>a)&((1<<(b-a+1))-1))==((1<<(b-a+1))-1)

# V5 corrected fixed-grid reference and analytically skipped intervals.
DT=.1
MAX_ENERGY=1e130
@njit(cache=True)
def dust_reward(H,dm,pre):
    return math.floor(dm*(2. if pre else 1.)*(H/1e12)**.12) if H>=1e12 else 0.

@njit(cache=True)
def poly_energy(E,N,a,h,m,w,b):
    # a[0] excludes windbox; w,b are windbox value and increase per grid step.
    # sum_{r=0}^{m-1} binom(r,k)=binom(m,k+1)
    # r*binom(r,k)=k*binom(r,k)+(k+1)*binom(r,k+1)
    p=1.; choose=1.; total=E+m*h
    for j in range(8):
        p*=h*a[j]
        choose*=max(0.,m-j)/(j+1)
        following=choose*max(0.,m-j-1)/(j+2)
        total+=N[j]*p*((w+b*j)*choose+b*(j+1)*following)
    return total

@njit(cache=True)
def poly_orbits(N,a,h,m):
    # Low-to-high update in the original Euler scheme uses old upper counts.
    for i in range(7):
        p=1.; choose=1.; delta=0.
        for k in range(1,8-i):
            p*=h*a[i+k]
            choose*=max(0.,m-k+1)/k
            delta+=N[i+k]*p*choose
        N[i]+=delta

@njit(cache=True)
def crosses(E,H,c,target,energy_mode,dm,pre,passive):
    HH=max(E,H)
    return (E>=c or (math.isfinite(c) and c-E<=1e-12*max(1.,c))) or (HH>=target if energy_mode else dust_reward(HH,dm,pre)>=target) or (passive and HH>=1e12)

@njit(cache=True)
def sim(m,S,earned,rounds,targets,challenge=False,retain=False,dt=DT,energy_mode=False,limit=1800.,trace_mode=False,jump=True,metrics=False,start_m=-1,initial_u=-1,disable_group=-1):
    flow=2.53*(1.25 if has(m,28) else 1.)
    clockscale=1.25 if has(m,28) else 1.
    steps=max(0,int(limit*flow/dt+1e-10))
    out=np.full((steps,8),np.inf) if trace_mode else np.full((len(targets),6),np.inf)
    N=np.zeros(8);n=np.zeros(8,np.int64);prices=base.copy();U=np.zeros(10,np.int64)
    if start_m<0:start_m=m
    if has(start_m,12):
        N[:4]=10.;n[:4]=10
        for i in range(4):prices[i]*=growth[i]**10
    if initial_u>=0:
        for i in range(10):U[i]=(initial_u>>i)&1
    elif retain and has(start_m,13):U[:]=1
    E=1e9 if has(start_m,34) else (1e6 if has(start_m,33) else (1e3 if has(start_m,31) else 10.))
    H=E;L=0;gp=1000.;gr=7. if has(m,27) else 10.
    ms=0
    for i in range(37):ms+=has(m,i)
    allprod=(1.5 if has(m,0) else 1.)*(1+ms/25 if has(m,21) else 1.)*(1.5 if (full(m,15,21) and disable_group!=15) else 1.)
    mapspeed=(1.25 if has(m,22) else 1.)*(1.5 if (full(m,22,28) and disable_group!=22) else 1.)
    dm=(2. if has(m,29) else 1.)*(min(5.,1+rounds/10.) if has(m,30) else 1.)*(3. if has(m,32) else 1.)*(2. if (full(m,29,36) and disable_group!=29) else 1.)
    passive=(full(m,8,14) and disable_group!=8) and not challenge
    chargebase=45.*(.8 if has(m,2) else 1.)*(.7 if (full(m,1,7) and disable_group!=1) else 1.)
    ct=chargebase*(.75 if U[5] else 1.);active=0.
    buys=np.sum(n);D=0.;step=0;idx=0;iterations=0;skipped=0;traceidx=0
    maxorb=8 if has(m,17) else (7 if has(m,0) else 6)
    a=np.zeros(8)
    while step<steps:
        iterations+=1;t=step*dt
        # Manual and automatic purchase use the same conditional buy-all policy.
        # Free well retains energy threshold; no independent cooldown.
        nextcost=np.inf
        for j in range(2000):
            v=np.inf;k=-1
            for i in range(maxorb):
                if prices[i]<v:v=prices[i];k=i
            for i in range(10):
                if not U[i] and uc[i]<v:v=uc[i];k=9+i
            if not challenge and gp<v:v=gp;k=8
            if k<0 or v-E>1e-12*max(1.,v):
                nextcost=v;break
            if k<8:E=max(0.,E-v);n[k]+=1;N[k]+=1;prices[k]*=growth[k];buys+=1
            elif k==8:
                if not has(m,14):E=max(0.,E-v)
                L+=1;gp*=gr
            else:
                E=max(0.,E-v);U[k-9]=1
                if k==14:ct*=.75
        if active<=1e-9:
            ct-=dt
            if ct<=1e-9:
                active=8.+4*has(m,4)
                ct=chargebase*(.75 if U[5] else 1.)
        A=active>1e-9
        G=(1+(.06+.01*U[7]+.02*has(m,23)+.03*has(m,26))*L)*(1.2 if U[2] else 1.)*mapspeed*allprod*(1.25+.25*has(m,5) if A else 1.)
        tier=2.+.1*U[4]+.1*has(m,18)
        em=(2. if U[0] else 1.)*(1+.02*buys if U[1] else 1.)*(5. if has(m,15) else 1.)*(1+math.log10(1+earned))**(2*has(m,19))*(1+S)**(.5+.1*has(m,20))*(1+L/10 if has(m,25) else 1.)
        if A:em*=(3+2*has(m,1))*(2. if has(m,6) else 1.)*(1.5 if (full(m,1,7) and disable_group!=1) else 1.)
        a[0]=tier**(n[0]//10)*G*em
        for i in range(1,8):
            a[i]=G/period[i]*tier**(n[i]//10)*(1.5 if U[6] and i>=4 else 1.)*(2. if has(m,24) and i>=6 else 1.) if i<maxorb else 0.
        w=min(10.,1+t/(60*clockscale)) if has(m,16) else 1.
        b=dt/(60*clockscale) if has(m,16) and w<10. else 0.
        count=1
        if jump and not U[8] and (not passive or H<1e12) and (not trace_mode or H<1e12):
            # Polynomial interval ends before a charge/active or windbox boundary.
            span=min(steps-step,max(1,int(math.ceil(active/dt-1e-9)) if A else int(math.ceil(ct/dt-1e-9))))
            if b>0.:span=min(span,max(1,int(math.floor((10.-w)/b+1e-9))+1))
            if span>=3:
                target=1e12 if trace_mode else (targets[idx] if idx<len(targets) else np.inf)
                if not crosses(poly_energy(E,N,a,dt,1,w,b),H,nextcost,target,trace_mode or challenge or energy_mode,dm,U[9],passive):
                    lo=1;hi=span
                    if crosses(poly_energy(E,N,a,dt,hi,w,b),H,nextcost,target,trace_mode or challenge or energy_mode,dm,U[9],passive):
                        while hi-lo>1:
                            mid=(lo+hi)//2
                            if crosses(poly_energy(E,N,a,dt,mid,w,b),H,nextcost,target,trace_mode or challenge or energy_mode,dm,U[9],passive):hi=mid
                            else:lo=mid
                    count=hi
        if count>1:
            E=poly_energy(E,N,a,dt,count,w,b);poly_orbits(N,a,dt,count);skipped+=count-1
        else:
            logmul=1+max(0.,math.log10(max(E,1.))) if U[8] else 1.
            E+=(1+N[0]*a[0]*w*logmul)*dt
            for i in range(1,maxorb):N[i-1]+=N[i]*a[i]*dt
        if A:active-=count*dt
        else:ct-=(count-1)*dt
        step+=count;H=max(H,E);D=dust_reward(H,dm,U[9])
        if passive and H>=1e12:
            gain=D*.01*dt;S+=gain;earned+=gain
        tt=step*dt/flow
        if trace_mode:
            out[traceidx,0]=tt;out[traceidx,1]=D;out[traceidx,2]=H;out[traceidx,3]=S;out[traceidx,4]=earned;out[traceidx,5]=E;out[traceidx,6]=U[9]
            uu=0
            for i in range(10):uu|=int(U[i])<<i
            out[traceidx,7]=uu;traceidx+=1
        else:
            while idx<len(targets) and (H>=targets[idx] if challenge or energy_mode else D>=targets[idx]):
                out[idx,0]=tt;out[idx,1]=D;out[idx,2]=H;out[idx,3]=S;out[idx,4]=earned;out[idx,5]=E;idx+=1
            if idx>=len(targets):break
        if H>MAX_ENERGY:break
    if metrics:
        result=np.zeros((1,6));result[0,0]=iterations;result[0,1]=skipped;result[0,2]=step;return result
    return out[:traceidx] if trace_mode else out

@njit(cache=True)
def reward_rows(trace,m,rounds,earned,targets,energy_mode,limit,dt=DT):
    out=np.full((len(targets),6),np.inf);idx=0
    dm=(2. if has(m,29) else 1.)*(min(5.,1+rounds/10.) if has(m,30) else 1.)*(3. if has(m,32) else 1.)*(2. if full(m,29,36) else 1.)
    for j in range(len(trace)):
        row=trace[j]
        if row[0]>limit+1e-10:break
        H=row[2];D=dust_reward(H,dm,row[6])
        while idx<len(targets) and (H>=targets[idx] if energy_mode else D>=targets[idx]):
            out[idx,0]=row[0];out[idx,1]=D;out[idx,2]=H;out[idx,3]=row[3];out[idx,4]=earned;out[idx,5]=row[5];idx+=1
        if idx>=len(targets):break
    return out


@njit(cache=True)
def adjust_trace(trace,m,rounds,earned):
    # Only for non-passive traces. Adjust earned value and reward without changing production.
    out=trace.copy()
    dm=(2. if has(m,29) else 1.)*(min(5.,1+rounds/10.) if has(m,30) else 1.)*(3. if has(m,32) else 1.)*(2. if full(m,29,36) else 1.)
    for j in range(len(out)):
        out[j,1]=dust_reward(out[j,2],dm,out[j,6]);out[j,4]=earned
    return out
