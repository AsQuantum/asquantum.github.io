"""V43 exact-reset-signature DP (outside frozen 8441 model)."""
from run_8441_perf import ROOT
from pathlib import Path
import hashlib,math,time,sys
import numpy as np
from numba import njit,prange,set_num_threads
from relaxation_v17 import SIGS,INDEX,TOTAL,PATH,steiner,PARTS
from relaxation_v22_trial import upper_curve
from model_costs import PYXIS
GIFT=(0,1<<31,1<<33,1<<34)
N=len(SIGS);H=650
def gift(s):
    return 3 if s&(1<<34) else 2 if s&(1<<33) else 1 if s&(1<<31) else 0
def le(a,b):
    return not ((a&((1<<12)|(1<<13)))&~b) and gift(a)<=gift(b)
COMP=np.asarray([[le(a,b) for b in SIGS] for a in SIGS],dtype=np.bool_)
def sig_classes():
    out=[]
    for qi,s in enumerate(SIGS):
        req=[];no=set()
        for bit in (12,13):
            if s>>bit&1:req.append(bit)
            else:no.add(bit)
        rank=gift(s)
        if rank:req.append(GIFT[rank].bit_length()-1)
        no.update(x.bit_length()-1 for x in GIFT[rank+1:])
        d=steiner(tuple(req),frozenset(no))
        out.append((d[0],d))
    return out

def classes(B,sc,mode):
    # Every legal nonempty mask has exactly one signature and belongs to
    # one spending interval. The empty mask belongs only to signature 0.
    result={(0,0,0)}
    cuts=sorted(set([0,B]+[B*i//4 for i in range(1,4)]))
    for low,high in zip(cuts,cuts[1:]):
        for qi,(minimum,d) in enumerate(sc):
            if minimum>high:continue
            m=sum(1<<j for j,v in enumerate(d) if v<=high)
            if mode=='sig':
                result.add((qi,m,max(low,minimum)))
            else:
                for minimum2,d2 in PARTS:
                    if minimum2>high:continue
                    mask2=sum(1<<j for j,v in enumerate(d2) if v<=high)
                    um=m&mask2
                    # If the signature requires a vertex absent from this
                    # union, the intersection class cannot contain a real mask.
                    if SIGS[qi]&~um:continue
                    result.add((qi,um,max(low,minimum,minimum2)))
    return tuple(sorted(result))

@njit(parallel=True,cache=False)
def batch_curves(ms,paid,starts,B,horizon):
    out=np.empty((len(ms),horizon+1,2),np.float64)
    for i in prange(len(ms)):
        out[i]=upper_curve(ms[i],B,horizon,starts[i],paid[i],5. if ((ms[i]>>8)&127)==127 and B>=PYXIS else 1.)
    return out

@njit(cache=True)
def solve_row(fixed,variable,passive,have,bs,lb,i,compat,horizon,total):
    B=bs[i];n=lb.shape[1]
    for s in range(n-1,-1,-1):
        for r in range(40,-1,-1):
            nr=min(40,r+1);out=float(horizon)
            for q in range(n):
                if not have[s,q] or not compat[s,q]:continue
                filled=i;best_prefix=np.inf
                pref=np.empty(len(bs))
                for t in range(1,horizon+1):
                    if t-1>=out:break
                    if passive[s,q,t]>=total:
                        out=min(out,float(t-1));break
                    e=min(total,max(fixed[s,q,t],B+math.ceil(variable[s,q,t]*(1.+r/10.))))
                    if e<=B:continue
                    j=min(len(bs)-1,np.searchsorted(bs,e+1e-7))
                    if r<40 or q!=s:out=min(out,t+lb[i,q,nr])
                    if j>i:
                        for z in range(filled+1,j+1):
                            best_prefix=min(best_prefix,lb[z,q,nr]);pref[z]=best_prefix
                        filled=max(filled,j)
                        out=min(out,t+pref[j])
            if not np.any(have[s]):out=np.inf
            lb[i,s,r]=out

def project(exact,bs,old):
    # Preserve exact-signature statistics. A conditional envelope may
    # grant q even when the real reset is weaker; minimize over all q'<=q.
    monot=np.minimum.accumulate(exact,axis=0)
    valid=np.isfinite(monot)
    exact_out=np.where(valid,np.maximum(monot,old),old)
    optimistic=np.empty_like(old)
    for s in range(N):
        sub=monot[:,COMP[:,s],:]
        v=np.min(sub,axis=1)
        optimistic[:,s,:]=np.maximum(np.where(np.isfinite(v),v,0.),old[:,s,:])
    return exact_out,optimistic

def build(mode='sig',threads=8):
    set_num_threads(threads)
    with np.load(ROOT/'bound-v24-round-650.npz',allow_pickle=False) as d:
        bs=d['budget'].copy();old=d['lb'].copy()
    sc=sig_classes();print(mode,'signature costs',[(hex(s),sc[i][0]) for i,s in enumerate(SIGS)],flush=True)
    lb=np.full_like(old,np.inf);lb[-1]=0.
    started=time.perf_counter()
    for i in range(len(bs)-2,-1,-1):
        B=float(bs[i]);cs=classes(int(B),sc,mode)
        jobs=[];links=[]
        # Each q class has its own optimistic mask. For a real start s,
        # monotone purchases require q>=s and that the mask union contains
        # each known raw star in the prior reset signature.
        for si,s in enumerate(SIGS):
            for qi,m,p in cs:
                if COMP[si,qi] and not s&~m:
                    jobs.append((m,float(p),s));links.append((si,qi,m))
        unique=list(dict.fromkeys(jobs))
        ms,paid,starts=map(np.asarray,zip(*unique))
        curves=batch_curves(ms.astype(np.int64),paid.astype(np.float64),starts.astype(np.int64),B,H)
        ix={j:n for n,j in enumerate(unique)}
        shape=(N,N,H+1)
        fixed=np.full(shape,B);variable=np.zeros(shape);passive=np.full(shape,B);have=np.zeros((N,N),np.bool_)
        for job,(si,qi,m) in zip(jobs,links):
            tr=curves[ix[job]]
            have[si,qi]=True
            np.maximum(passive[si,qi],tr[:,1],out=passive[si,qi])
            has_passive=(m>>8)&127==127 and B>=PYXIS
            if (m>>30)&1 and not has_passive:np.maximum(variable[si,qi],tr[:,0]-B,out=variable[si,qi])
            else:np.maximum(fixed[si,qi],tr[:,0],out=fixed[si,qi])
        solve_row(fixed,variable,passive,have,bs,lb,i,COMP,H,TOTAL)
        # Keep old bound during recursion only for feasible exact signatures;
        # infeasible entries remain inf, and old model is independent.
        for s in range(N):
            if np.isfinite(lb[i,s,0]):lb[i,s]=np.maximum(lb[i,s],old[i,s])
        if i%10==0 or i==len(bs)-2:
            print('DP',i,'budget',int(B),'classes',len(cs),'curves',len(unique),'elapsed',round(time.perf_counter()-started,1),flush=True)
    exact,optimistic=project(lb,bs,old)
    # Finite bounded values; optimistic projection must never exceed the
    # exact table for a valid weaker start except for independent legacy LB.
    assert np.all(np.isfinite(exact)) and np.all(np.isfinite(optimistic))
    key=hashlib.sha256(Path(__file__).read_bytes()+ (ROOT/'bound-v24-round-650.npz').read_bytes()).hexdigest()
    out=Path(__file__).parent/f'bound-v43-{mode}-650.npz'
    if out.exists():raise FileExistsError(out)
    np.savez_compressed(out,signature=key,budget=bs,exact=exact,optimistic=optimistic,raw=lb)
    for table,n in ((exact,'exact'),(optimistic,'optimistic')):
        d=table-old
        print(n,'stronger',int((d>0).sum()),'mean',float(d.mean()),'max',float(d.max()),flush=True)
        for b in (0,9,100,300,500,1000,3000,5000):
            j=min(len(bs)-1,int(np.searchsorted(bs,b+1e-7)));print(b,'old',old[j,0,0],'new',table[j,0,0])
    print('DONE',out,time.perf_counter()-started,flush=True)
if __name__=='__main__':build(sys.argv[1] if len(sys.argv)>1 else 'sig')
