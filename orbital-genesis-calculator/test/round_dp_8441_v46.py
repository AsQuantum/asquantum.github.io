"""V46 stronger global physics envelope using mandatory orbit counts."""
from run_8441_perf import ROOT
from pathlib import Path
import hashlib,math,time,sys
import numpy as np
from numba import njit,prange,set_num_threads
from relaxation_v17 import SIGS,INDEX,TOTAL,PATH,steiner,ANCHORS
from relaxation_v22_trial import h,full,DT,base,growth,period,BUDGETS,COUNTS,UPGRADES,WELLS
from model_costs import LYRA,PYXIS,FORNAX,CLOCK,PHOENIX
from round_dp_8441_v43 import COMP,N,gift,GIFT
@njit(cache=False)
def known_orbit_counts(E,gift,maxorb,retain,free,fast,n,U):
    # The joint partition fixes root and anchor 17 ownership. Therefore
    # every nonempty real mask in a class has exactly maxorb orbits.
    # Keep the slow-well spending relaxation and the faster well count.
    gi=1 if gift else 0;k=maxorb-6;budget=E*(1.+1e-8)
    j=np.searchsorted(BUDGETS[gi,k,retain,free,0],budget,side="right")-1
    buys=0
    for i in range(maxorb):
        n[i]=COUNTS[gi,k,retain,free,0,j,i];buys+=n[i]
    um=UPGRADES[gi,k,retain,free,0,j]
    for i in range(10):U[i]=(um>>i)&1
    jl=j if not fast else np.searchsorted(BUDGETS[gi,k,retain,free,1],budget,side="right")-1
    return buys,WELLS[gi,k,retain,free,fast,jl]
@njit(cache=False)
def possible_active_union(step,mincharge,maxduration):
    # Across this union class, charge is at least mincharge after upgrades,
    # at most 45; duration in [8,maxduration]. Exclude only guaranteed gaps.
    t=step*DT
    if t+DT+1.e-6<mincharge:return False
    for k in range(1,3):
        latest=k*(45.+maxduration+4*DT)
        earliest=(k+1)*mincharge+k*8.-4*(k+1)*DT
        if latest<t<earliest:return False
    return True
@njit(cache=False)
def fine_curve(m,B,seconds,start,paid,round_factor,quantum):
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
    out=np.zeros((seconds+1,2));out[0,0]=B;out[0,1]=B
    step=0
    for sec in range(1,seconds+1):
        end=int(math.ceil(sec*quantum*flow/DT))
        while step<end:
            if e>=TOTAL or E>=1e150:
                out[sec:,0]=TOTAL;out[sec:,1]=TOTAL;return out
            buys,L=known_orbit_counts(E,gift,maxorb,h(start,13),h(m,14),h(m,27),n,U)
            for i in range(maxorb):
                N[i]=n[i]+Ngen[i]
            # Earliest possible first activation: even if the charge upgrade
            # were granted at time zero, no syzygy precedes this point.
            active=possible_active_union(step,45.*(.8 if h(m,2) else 1.)*(.7 if lyra else 1.)*.75,8.+4*h(m,4))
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


@njit(parallel=True,cache=False)
def batch_curves(ms,paid,starts,B,horizon,quantum):
    out=np.empty((len(ms),horizon+1,2),np.float64)
    for i in prange(len(ms)):
        out[i]=fine_curve(ms[i],B,horizon,starts[i],paid[i],5. if ((ms[i]>>8)&127)==127 and B>=PYXIS else 1.,quantum)
    return out

def joint_classes():
    # One fixed reset signature and one fixed ownership pattern of the
    # 3 production/reward anchors. Joint Steiner costs, not intersection.
    out=[]
    for qi,s in enumerate(SIGS):
        req=[];no=set()
        for bit in (12,13):
            if s>>bit&1:req.append(bit)
            else:no.add(bit)
        rank=gift(s)
        if rank:req.append(GIFT[rank].bit_length()-1)
        no.update(x.bit_length()-1 for x in GIFT[rank+1:])
        for bits in range(1<<len(ANCHORS)):
            yes=tuple(req+[v for j,v in enumerate(ANCHORS) if bits>>j&1])
            forbidden=frozenset(no|{v for j,v in enumerate(ANCHORS) if not bits>>j&1})
            d=steiner(yes,forbidden)
            out.append((qi,d[0],d))
    return tuple(out)
def classes(B,sc,parts=4):
    result={(0,0,0)}
    cuts=sorted(set([0,B]+[B*i//parts for i in range(1,parts)]))
    for low,high in zip(cuts,cuts[1:]):
        for qi,minimum,d in sc:
            if minimum>high:continue
            m=sum(1<<j for j,v in enumerate(d) if v<=high)
            result.add((qi,m,max(low,minimum)))
    return tuple(sorted(result))
@njit(cache=True)
def solve_row(fixed,variable,passive,have,bs,lb,i,compat,horizon,total,quantum):
    B=bs[i];n=lb.shape[1]
    for s in range(n-1,-1,-1):
        for r in range(40,-1,-1):
            nr=min(40,r+1);out=float(horizon)*quantum
            for q in range(n):
                if not have[s,q] or not compat[s,q]:continue
                filled=i;best_prefix=np.inf
                pref=np.empty(len(bs))
                for t in range(1,horizon+1):
                    elapsed=(t-1)*quantum
                    if elapsed>=out:break
                    if passive[s,q,t]>=total:
                        out=min(out,elapsed);break
                    e=min(total,max(fixed[s,q,t],B+math.ceil(variable[s,q,t]*(1.+r/10.))))
                    if e<=B:continue
                    j=min(len(bs)-1,np.searchsorted(bs,e+1e-7))
                    if r<40 or q!=s:out=min(out,1.+elapsed+lb[i,q,nr])
                    if j>i:
                        for z in range(filled+1,j+1):
                            best_prefix=min(best_prefix,lb[z,q,nr]);pref[z]=best_prefix
                        filled=max(filled,j)
                        out=min(out,1.+elapsed+pref[j])
            if not np.any(have[s]):out=np.inf
            lb[i,s,r]=out


def build(quantum=.5,threads=8,points=450):
    set_num_threads(threads);horizon=round(650/quantum)
    with np.load(ROOT/'bound-v24-round-650.npz',allow_pickle=False) as d:
        obs=d['budget'].copy();legacy=d['lb'].copy()
    prev=Path(__file__).parent/'bound-v44-0.5-450.npz'
    with np.load(prev,allow_pickle=False) as d:
        pbs=d['budget'].copy();pexact=d['exact'].copy();poptim=d['optimistic'].copy()
    bs=pbs.copy()
    j=np.searchsorted(obs,bs)
    old=pexact;old_opt=poptim
    t0=time.perf_counter();sc=joint_classes();print('joint classes',len(sc),'grid',len(bs),'quantum',quantum,'geometry seconds',round(time.perf_counter()-t0,2),flush=True)
    lb=np.full_like(old,np.inf);lb[-1]=0.
    started=time.perf_counter()
    for i in range(len(bs)-2,-1,-1):
        B=float(bs[i]);cs=classes(int(B),sc)
        jobs=[];links=[]
        for si,s in enumerate(SIGS):
            for qi,m,p in cs:
                if COMP[si,qi] and not s&~m:
                    jobs.append((m,float(p),s));links.append((si,qi,m))
        unique=list(dict.fromkeys(jobs))
        ms,paid,starts=map(np.asarray,zip(*unique))
        curves=batch_curves(ms.astype(np.int64),paid.astype(np.float64),starts.astype(np.int64),B,horizon,quantum)
        ix={j:n for n,j in enumerate(unique)}
        shape=(N,N,horizon+1)
        fixed=np.full(shape,B);variable=np.zeros(shape);passive=np.full(shape,B);have=np.zeros((N,N),np.bool_)
        for job,(si,qi,m) in zip(jobs,links):
            tr=curves[ix[job]]
            have[si,qi]=True
            np.maximum(passive[si,qi],tr[:,1],out=passive[si,qi])
            has_passive=(m>>8)&127==127 and B>=PYXIS
            if (m>>30)&1 and not has_passive:np.maximum(variable[si,qi],tr[:,0]-B,out=variable[si,qi])
            else:np.maximum(fixed[si,qi],tr[:,0],out=fixed[si,qi])
        solve_row(fixed,variable,passive,have,bs,lb,i,COMP,horizon,TOTAL,quantum)
        for s in range(N):
            if np.isfinite(lb[i,s,0]):lb[i,s]=np.maximum(lb[i,s],old[i,s])
        if i%25==0 or i==len(bs)-2:
            print('DP',i,'budget',int(B),'classes',len(cs),'curves',len(unique),'elapsed',round(time.perf_counter()-started,1),flush=True)
    monot=np.minimum.accumulate(lb,axis=0)
    exact=np.where(np.isfinite(monot),np.maximum(monot,old),old)
    optimistic=np.empty_like(old)
    for s in range(N):
        v=np.min(monot[:,COMP[:,s],:],axis=1)
        optimistic[:,s,:]=np.maximum(np.where(np.isfinite(v),v,0.),old_opt[:,s,:])
    key=hashlib.sha256(Path(__file__).read_bytes()+prev.read_bytes()+(ROOT/'bound-v24-round-650.npz').read_bytes()).hexdigest()
    out=Path(__file__).parent/f'bound-v46-known-orbits-{quantum:g}.npz'
    if out.exists():raise FileExistsError(out)
    np.savez_compressed(out,signature=key,budget=bs,exact=exact,optimistic=optimistic,raw=lb,quantum=quantum)
    for table,n in ((exact,'exact'),(optimistic,'optimistic')):
        d=table-legacy[j];print(n,'stronger',int((d>0).sum()),'mean',float(d.mean()),'max',float(d.max()),flush=True)
        for b in (0,9,100,300,500,1000,3000,5000):
            k=min(len(bs)-1,int(np.searchsorted(bs,b+1e-7)));z=min(len(obs)-1,int(np.searchsorted(obs,b+1e-7)));print(b,'old',legacy[z,0,0],'new',table[k,0,0])
    print('DONE',out,time.perf_counter()-started,flush=True)
if __name__=='__main__':build(float(sys.argv[1]) if len(sys.argv)>1 else .5,8,int(sys.argv[2]) if len(sys.argv)>2 else 450)
