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
@njit(cache=True)
def sim(m,S,earned,rounds,targets,challenge=False,retain=False,dt=.5,manual=1.,auto=.2,freebase=7.,giftcount=False,energy_mode=False,limit=3600.,trace_mode=False):
    out=np.full((len(targets),6),np.inf); idx=0
    N=np.zeros(8); n=np.zeros(8,np.int64); prices=base.copy(); U=np.zeros(10,np.int64)
    if has(m,12):
        N[:4]=10
        if giftcount:
            n[:4]=10
            for i in range(4): prices[i]*=growth[i]**10
    if retain and has(m,13): U[:]=1
    E=10.
    if has(m,31): E=1e3
    if has(m,33): E=1e6
    if has(m,34): E=1e9
    H=E; L=0; gp=1000.; gr=freebase if has(m,27) else 10.
    ms=0
    for i in range(37): ms+=has(m,i)
    allprod=(1.5 if has(m,0) else 1.)*(1+ms/25 if has(m,21) else 1.)*(1.5 if full(m,15,21) else 1.)
    mapspeed=(1.25 if has(m,22) else 1.)*(2 if has(m,24) else 1.)*(1.5 if full(m,22,28) else 1.)
    flow=2.53*(1.25 if has(m,28) else 1.)
    dustmap=(2 if has(m,29) else 1.)*(min(5.,1+rounds/10.) if has(m,30) else 1.)*(3 if has(m,32) else 1.)*(2 if full(m,29,36) else 1.)
    passive=full(m,8,14) and not challenge
    ct=45.; active=0.; t=0.; nextbuy=0.; buys=0; D=0.
    maxorb=8 if has(m,17) else (7 if has(m,0) else 6)
    steps=min(int(3600*flow/dt),int(max(0.,limit)*flow/dt))
    if trace_mode: out=np.full((steps,7),np.inf)
    for step in range(steps):
        if t>=nextbuy:
            for j in range(1000):
                v=E+1; k=-1
                for i in range(maxorb):
                    if prices[i]<v: v=prices[i];k=i
                for i in range(10):
                    if not U[i] and uc[i]<v: v=uc[i];k=9+i
                if not challenge and gp<v: v=gp;k=8
                if k<0 or v>E: break
                if k<8: E-=v; n[k]+=1;N[k]+=1;prices[k]*=growth[k];buys+=1
                elif k==8:
                    if not has(m,14): E-=v
                    L+=1;gp*=gr
                else: E-=v;U[k-9]=1
            nextbuy=t+(auto if has(m,11) else manual)*flow
        if active<=0:
            ct-=dt
            if ct<=0:
                active=8.+4*has(m,4)
                ct=45*(.75 if U[5] else 1.)*(.8 if has(m,2) else 1.)*(.7 if full(m,1,7) else 1.)
        A=active>0
        G=(1+(.06+.01*U[7]+.02*has(m,23)+.03*has(m,26))*L)*(1.2 if U[2] else 1.)*mapspeed*allprod*(1+.25+.25*has(m,5) if A else 1.)
        tier=2.+.1*U[4]+.1*has(m,18)
        em=(2 if U[0] else 1.)*(1+.02*buys if U[1] else 1.)*(1+max(0.,math.log10(max(E,1.))) if U[8] else 1.)*(5 if has(m,15) else 1.)*(min(10.,1+t/60) if has(m,16) else 1.)*(1+math.log10(1+earned))**(2*has(m,19))*(1+S)**(.5+.1*has(m,20))*(1+L/10 if has(m,25) else 1.)
        if A: em*=(3+2*has(m,1))*(2 if has(m,6) else 1.)*(1.5 if full(m,1,7) else 1.)
        E+=(1+N[0]*tier**(n[0]//10)*G*em)*dt
        for i in range(1,maxorb): N[i-1]+=N[i]/period[i]*tier**(n[i]//10)*G*(1.5 if U[6] and i>=4 else 1.)*dt
        if A: active-=dt
        H=max(H,E);t+=dt
        if H>=1e12:
            D=math.floor(dustmap*(2 if U[9] else 1.)*(H/1e12)**.12)
            if passive:
                gain=D*.01*dt; S+=gain;earned+=gain
        if trace_mode:
            out[step,0]=t/flow;out[step,1]=D;out[step,2]=H;out[step,3]=S;out[step,4]=earned;out[step,5]=E;out[step,6]=U[9]
            if H>1e65:return out[:step+1]
            continue
        while idx<len(targets) and ((H>=targets[idx]) if (challenge or energy_mode) else (D>=targets[idx])):
            out[idx,0]=t/flow;out[idx,1]=D;out[idx,2]=H;out[idx,3]=S;out[idx,4]=earned;out[idx,5]=E;idx+=1
        if idx>=len(targets) or H>1e65: break
    return out


@njit(cache=True)
def reward_rows(trace,m,rounds,earned,targets,energy_mode,limit):
    """Re-evaluate dust rewards on the exact same non-passive energy trajectory."""
    out=np.full((len(targets),6),np.inf);idx=0
    dustmap=(2 if has(m,29) else 1.)*(min(5.,1+rounds/10.) if has(m,30) else 1.)*(3 if has(m,32) else 1.)*(2 if full(m,29,36) else 1.)
    flow=2.53*(1.25 if has(m,28) else 1.)
    steps=min(len(trace),int(max(0.,limit)*flow/.5))
    for j in range(steps):
        row=trace[j];H=row[2]
        D=math.floor(dustmap*(2 if row[6] else 1.)*(H/1e12)**.12) if H>=1e12 else 0.
        while idx<len(targets) and (H>=targets[idx] if energy_mode else D>=targets[idx]):
            out[idx,0]=row[0];out[idx,1]=D;out[idx,2]=H;out[idx,3]=row[3];out[idx,4]=earned;out[idx,5]=row[5];idx+=1
        if idx>=len(targets):break
    return out
