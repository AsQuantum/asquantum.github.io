"""V45 DP retaining previous-round ownership of three production anchors."""
from run_8441_perf import ROOT
from pathlib import Path
import hashlib,math,time,sys
import numpy as np
from numba import njit,set_num_threads
from relaxation_v17 import SIGS,INDEX,TOTAL,ANCHORS,steiner
from model_costs import PYXIS
from round_dp_8441_v43 import COMP,N,gift,GIFT
from round_dp_8441_v44 import batch_curves
NA=1<<len(ANCHORS)
def anchor(m):
    return sum(1<<i for i,v in enumerate(ANCHORS) if m>>v&1)
def joint_classes():
    out=[]
    for qi,s in enumerate(SIGS):
        req=[];no=set()
        for bit in (12,13):
            if s>>bit&1:req.append(bit)
            else:no.add(bit)
        rank=gift(s)
        if rank:req.append(GIFT[rank].bit_length()-1)
        no.update(x.bit_length()-1 for x in GIFT[rank+1:])
        for a in range(NA):
            yes=tuple(req+[v for j,v in enumerate(ANCHORS) if a>>j&1])
            forbidden=frozenset(no|{v for j,v in enumerate(ANCHORS) if not a>>j&1})
            d=steiner(yes,forbidden);out.append((qi,a,d[0],d))
    return tuple(out)
def classes(B,sc,parts=4):
    result={(0,0,0,0)}
    cuts=sorted(set([0,B]+[B*i//parts for i in range(1,parts)]))
    for low,high in zip(cuts,cuts[1:]):
        for qi,a,minimum,d in sc:
            if minimum>high:continue
            m=sum(1<<j for j,v in enumerate(d) if v<=high)
            result.add((qi,a,m,max(low,minimum)))
    return tuple(sorted(result))

@njit(cache=True)
def solve_row(fixed,variable,passive,have,bs,lb,i,compat,horizon,total,quantum):
    B=bs[i];n=lb.shape[1];na=lb.shape[2]
    for s in range(n-1,-1,-1):
        for r in range(40,-1,-1):
            nr=min(40,r+1)
            hi=np.full((n,na),np.inf);first=np.full((n,na),np.inf)
            for q in range(n):
                if not compat[s,q]:continue
                for b in range(na):
                    if not have[s,q,b]:continue
                    out=float(horizon)*quantum
                    filled=i;best_prefix=np.inf;pref=np.empty(len(bs))
                    for t in range(1,horizon+1):
                        elapsed=(t-1)*quantum
                        if elapsed>=out:break
                        if passive[s,q,b,t]>=total:
                            out=min(out,elapsed);break
                        e=min(total,max(fixed[s,q,b,t],B+math.ceil(variable[s,q,b,t]*(1.+r/10.))))
                        if e<=B:continue
                        first[q,b]=min(first[q,b],1.+elapsed)
                        j=min(len(bs)-1,np.searchsorted(bs,e+1e-7))
                        if j>i:
                            for z in range(filled+1,j+1):
                                best_prefix=min(best_prefix,lb[z,q,b,nr]);pref[z]=best_prefix
                            filled=max(filled,j)
                            out=min(out,1.+elapsed+pref[j])
                    hi[q,b]=out
            # Monotone purchases: from previous ownership a, only current
            # ownership b containing a is reachable. At the same budget, a
            # strictly larger signature/anchor tuple has already been solved;
            # same tuple may increase the round, except the capped self-loop.
            for a in range(na-1,-1,-1):
                out=np.inf
                for q in range(s,n):
                    if not compat[s,q]:continue
                    for b in range(a,na):
                        if a&~b or not have[s,q,b]:continue
                        out=min(out,hi[q,b])
                        if q!=s or b!=a or r<40:out=min(out,first[q,b]+lb[i,q,b,nr])
                lb[i,s,a,r]=out

def build(threads=8):
    set_num_threads(threads);quantum=.5;horizon=1300
    prev=Path(__file__).parent/'bound-v44-0.5-450.npz'
    with np.load(prev,allow_pickle=False) as d:bs=d['budget'].copy();old=d['exact'].copy();old_opt=d['optimistic'].copy()
    t0=time.perf_counter();sc=joint_classes();print('anchor DP classes',len(sc),'budget',len(bs),'geometry',round(time.perf_counter()-t0,2),flush=True)
    lb=np.full((len(bs),N,NA,41),np.inf);lb[-1]=0.
    started=time.perf_counter()
    for i in range(len(bs)-2,-1,-1):
        B=float(bs[i]);cs=classes(int(B),sc)
        jobs=[];links=[]
        for si,s in enumerate(SIGS):
            for qi,a,m,p in cs:
                if COMP[si,qi] and not s&~m:
                    jobs.append((m,float(p),s));links.append((si,qi,a,m))
        unique=list(dict.fromkeys(jobs))
        ms,paid,starts=map(np.asarray,zip(*unique))
        curves=batch_curves(ms.astype(np.int64),paid.astype(np.float64),starts.astype(np.int64),B,horizon,quantum)
        ix={j:n for n,j in enumerate(unique)}
        shape=(N,N,NA,horizon+1)
        fixed=np.full(shape,B);variable=np.zeros(shape);passive=np.full(shape,B);have=np.zeros((N,N,NA),np.bool_)
        for job,(si,qi,a,m) in zip(jobs,links):
            tr=curves[ix[job]];have[si,qi,a]=True
            np.maximum(passive[si,qi,a],tr[:,1],out=passive[si,qi,a])
            has_passive=(m>>8)&127==127 and B>=PYXIS
            if (m>>30)&1 and not has_passive:np.maximum(variable[si,qi,a],tr[:,0]-B,out=variable[si,qi,a])
            else:np.maximum(fixed[si,qi,a],tr[:,0],out=fixed[si,qi,a])
        solve_row(fixed,variable,passive,have,bs,lb,i,COMP,horizon,TOTAL,quantum)
        for s in range(N):
            for a in range(NA):
                if np.isfinite(lb[i,s,a,0]):lb[i,s,a]=np.maximum(lb[i,s,a],old[i,s])
        if i%25==0 or i==len(bs)-2:print('DP',i,'budget',int(B),'curves',len(unique),'elapsed',round(time.perf_counter()-started,1),flush=True)
    monot=np.minimum.accumulate(lb,axis=0)
    exact=np.where(np.isfinite(monot),np.maximum(monot,old[:,:,None,:]),old[:,:,None,:])
    # A class union may overgrant both signature and anchor bits. Minimize
    # across all weaker actual ownership possibilities. Use inf for
    # impossible tuples (not the fallback exact array).
    optimistic=np.empty_like(exact)
    for s in range(N):
        for a in range(NA):
            v=np.min(monot[:,COMP[:,s],:,:][:,:,[b for b in range(NA) if not b&~a],:],axis=(1,2))
            optimistic[:,s,a,:]=np.maximum(np.where(np.isfinite(v),v,0.),old_opt[:,s,:])
    key=hashlib.sha256(Path(__file__).read_bytes()+prev.read_bytes()).hexdigest()
    out=Path(__file__).parent/'bound-v45-anchors.npz'
    if out.exists():raise FileExistsError(out)
    np.savez_compressed(out,signature=key,budget=bs,exact=exact,optimistic=optimistic,raw=lb)
    for table,n in ((exact,'exact'),(optimistic,'optimistic')):
        d=table-old[:,:,None,:] if n=='exact' else table-old_opt[:,:,None,:]
        print(n,'stronger',int((d>0).sum()),'mean',float(d.mean()),'max',float(d.max()),flush=True)
    print('root',old[1,0,0],exact[1,0,0,0], 'DONE',out,time.perf_counter()-started,flush=True)
if __name__=='__main__':build()
