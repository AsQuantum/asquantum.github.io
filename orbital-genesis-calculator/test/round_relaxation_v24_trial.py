"""Round-aware DP with shared non-passive production envelopes.
For non-passive maps round factor affects reward only, not energy production.
For passive maps, deliberately grant max round factor for the entire round.
"""
import math,time
import numpy as np
from numba import njit
from relaxation_v17 import INDEX,SIGS,signature,TOTAL
from relaxation_v22_trial import upper_curve

@njit(cache=True)
def transitions(fixed,variable,passive,bs,lb,i,sidx,jmax,B,horizon):
    # lb[budget,reset signature,round]. The next round is min(r+1,40).
    # For a collapse the earliest end of each 1-second bucket is i-1;
    # a reset costs one additional second.
    for r in range(40,-1,-1):
        nr=min(r+1,40)
        factor=1.+r/10.
        out=float(horizon)
        for t in range(1,horizon+1):
            if t-1>=out:break
            if passive[t]>=TOTAL:
                out=min(out,float(t-1));break
            # variable stores a ceil-rounded reward at factor=1.
            # Multiplying that integer is deliberately optimistic.
            e=min(TOTAL,max(fixed[t],B+math.ceil(variable[t]*factor)))
            if e<=B:continue
            j=min(len(bs)-1,np.searchsorted(bs,e+1e-7))
            # DP must account for every reachable rounded budget, not
            # only the largest if an intermediate table is nonmonotone.
            # A reset at same rounded budget can change round/signature.
            if r<40 or sidx!=jmax:
                out=min(out,t+lb[i,jmax,nr])
            for z in range(i+1,j+1):
                out=min(out,t+lb[z,jmax,nr])
        lb[i,sidx,r]=out

class RoundRelaxation:
    def __init__(self,base,horizon=650):
        self.b=base.b;self.mask=base.mask;self.groups=base.groups
        self.lb=np.zeros((len(self.b),len(SIGS),41))
        self.lb[:-1]=np.inf
        for i in range(len(self.b)-2,-1,-1):
            B=float(self.b[i]);m=self.mask[i];smax=signature(m);jmax=INDEX[smax]
            for s in [smax]+[s for s in SIGS if s!=smax and not s&~m]:
                fixed=np.full(horizon+1,B);variable=np.zeros(horizon+1);passive=np.full(horizon+1,B)
                for mask,paid in self.groups[i]:
                    has_passive=(mask>>8)&127==127 and B>=1180
                    has_round=bool(mask>>30&1)
                    tr=upper_curve(mask,B,horizon,s,float(paid),5. if has_passive else 1.)
                    np.maximum(passive,tr[:,1],out=passive)
                    if has_round and not has_passive:
                        np.maximum(variable,tr[:,0]-B,out=variable)
                    else:np.maximum(fixed,tr[:,0],out=fixed)
                transitions(fixed,variable,passive,self.b,self.lb,i,INDEX[s],jmax,B,horizon)
            if i%50==0:print("round DP",i,"/",len(self.b),flush=True)
        self.lb=np.minimum.accumulate(self.lb,axis=0)
        self.lb[~np.isfinite(self.lb)]=0.
        self.lb=np.maximum(self.lb,base.lb[:,:,None])
    def value(self,e,start,rounds):
        i=min(len(self.b)-1,int(np.searchsorted(self.b,max(0.,e)+1e-7)))
        return float(self.lb[i,INDEX[signature(start)],min(40,rounds)])
    def values(self,e,start,rounds):
        i=np.minimum(len(self.b)-1,np.searchsorted(self.b,np.maximum(0.,e)+1e-7))
        return self.lb[i,INDEX[signature(start)],min(40,rounds)]

def load_round(base,horizon=650):
    from pathlib import Path
    import hashlib
    root=Path(__file__).resolve().parent
    path=root/f"bound-v24-round-{horizon}.npz"
    sig=hashlib.sha256(b"".join((root/n).read_bytes() for n in (
        "round_relaxation_v24_trial.py","relaxation_v22_trial.py","relaxation_v17.py",
        "relaxation_v16.py","solve_trace_v8.py","graph_search_ranked_v5.py"))
        +base.lb.tobytes()).hexdigest()
    if path.exists():
        with np.load(path,allow_pickle=False) as d:
            if str(d["signature"])==sig and np.array_equal(d["budget"],base.b) and d["lb"].shape==(len(base.b),len(SIGS),41):
                r=RoundRelaxation.__new__(RoundRelaxation)
                r.b=base.b;r.mask=base.mask;r.groups=base.groups;r.lb=d["lb"]
                return r
    r=RoundRelaxation(base,horizon)
    tmp=path.with_suffix(".tmp.npz")
    np.savez_compressed(tmp,signature=sig,budget=r.b,lb=r.lb)
    tmp.replace(path)
    return r
