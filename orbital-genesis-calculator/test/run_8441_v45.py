"""V45: persistent anchor-ownership DP on top of V44."""
import os,bisect,hashlib
from pathlib import Path
from functools import lru_cache
import numpy as np
from run_8441_v44 import Search as V44,run,scheduler,load_dp as load_v44
from run_8441_v33 import Search as V33,spent,EPS,signature,INDEX
from fixed_mask_8441_v38 import fixed_scan,batch_fixed
from spend_partition_8441_v39 import batch_partition
from anchor_partition_8441_v40 import partition_anchor
from round_dp_8441_v45 import anchor as raw_anchor,NA
HERE=Path(__file__).resolve().parent
anchor=lru_cache(maxsize=150000)(raw_anchor)
def load_anchor_dp():
    path=HERE/'bound-v45-anchors.npz'
    sig=hashlib.sha256((HERE/'round_dp_8441_v45.py').read_bytes()+(HERE/'bound-v44-0.5-450.npz').read_bytes()).hexdigest()
    with np.load(path,allow_pickle=False) as d:
        if str(d['signature'])!=sig:raise ValueError('V45 DP signature mismatch')
        b=d['budget'].copy();e=d['exact'].copy();o=d['optimistic'].copy()
    if e.shape!=(len(b),16,NA,41) or o.shape!=e.shape or not np.all(np.isfinite(e)) or not np.all(np.isfinite(o)):raise ValueError('Invalid V45 DP')
    if np.any(np.diff(o,axis=0)>1.e-9):raise ValueError('V45 optimistic DP not budget-monotone')
    return b,e,o
class Search(V44):
    def __init__(self,a,db):
        self._v45_ready=False
        b,e,o=load_anchor_dp()
        super().__init__(a,db)
        if not np.array_equal(b,self.round24.b):raise ValueError('V45 budget grid mismatch')
        self.anchor_exact=e;self.anchor_exact_flat=e.reshape(len(b),16*NA,41).copy()
        self.anchor_opt_flat=o.reshape(len(b),16*NA,41).copy()
        self.fixed_cache.clear();self.raw_lbs.clear();self.memo_single.clear();self.spend_cache.clear()
        self.bounds_hot.clear();self.bounds_bytes=0;self.prefetched.clear()
        self._v45_ready=True
        for k in ('V45 anchor group improvements','V45 anchor event exclusions','V45 anchor keys','V45 anchor hits'):
            self.stats.setdefault(k,0)
        print('V45 persistent anchor DP: ',NA,'ownership patterns',flush=True)
    def _state_entries(self,states):
        if not getattr(self,'_v45_ready',False):return super()._state_entries(states)
        # Exact Bounds.state arithmetic; pathmax applied separately.
        s=self.engine25;c=self.conditional23;T=self.best
        values=[None]*len(states);pending={};placement=[]
        cache=self.raw_lbs
        for n,x in enumerate(states):
            paid=spent(x.m);B=max(x.e,x.s+paid);r=min(40,x.r);st=signature(x.start)
            key=(x.m,x.t,r,x.start,B,T)
            raw=cache.get(key)
            if raw is not None:
                cache.move_to_end(key);self.stats["V33 state cache hits"]+=1
                values[n]=raw;continue
            base=x.t+self.finish_floor(x.m)
            i=min(len(self._grid)-1,bisect.bisect_left(self._grid,max(0.,B)+1e-7))
            v=float(self.anchor_exact[i,INDEX[st],anchor(x.start),r])
            if not s.aligned:v=max(v,self.relax.value(B),self.relax2.value(B,x.start))
            raw=base+v-EPS
            if raw<T:
                j=min(len(self._grid)-1,bisect.bisect_left(self._grid,max(paid,B)+1e-7))
                k=(x.m,r,j,st,True)
                if j==len(self._grid)-1:raw=max(raw,base-EPS)
                elif k in self.fixed_cache:
                    c.hits+=1;raw=max(raw,base+self.fixed_cache[k]-EPS)
                else:
                    if k not in pending:
                        pending[k]=(x.m,self._grid[j],st,float(paid),min(5.,1+r/10.),min(40,r+1),INDEX[signature(x.m)]*NA+anchor(x.m))
                        c.calls+=1
                    else:c.hits+=1
                    placement.append((n,key,k,base,raw));continue
            values[n]=raw;cache[key]=raw
        if pending:
            vals=list(pending.values())
            if len(vals)>1 and c.horizon==650:
                cols=[np.array(col,dtype=np.int64 if i in (0,2,5,6) else np.float64) for i,col in enumerate(zip(*vals))]
                result=batch_fixed(*cols,c.relax.b,self.anchor_exact_flat)
            else:
                result=[fixed_scan(m,B,c.horizon,st,p,f,c.relax.b,self.anchor_exact_flat[:,:,r],idx) for m,B,st,p,f,r,idx in vals]
            self.stats["V33 native state keys"]+=len(vals)
            cert=dict(zip(pending,result))
            for k,v in cert.items():
                if len(self.fixed_cache)>=150000:self.fixed_cache.clear()
                self.fixed_cache[k]=v
            for n,key,k,base,raw in placement:
                raw=max(raw,base+cert[k]-EPS)
                values[n]=raw;cache[key]=raw
        while len(cache)>100000:cache.popitem(last=False)
        return values

    def partition_groups(self,requests,parts=4):
        if not self._v45_ready:return super().partition_groups(requests)
        c=self.conditional23;bs=c.relax.b;tab=self.anchor_opt_flat
        pending={};placements=[];out=[]
        for n,(x,arr,old) in enumerate(requests):
            dst=np.array(old,copy=True);out.append(dst)
            if not len(arr):continue
            paid=spent(x.m);r=min(40,x.r+1);st=signature(x.m);a=anchor(x.m)
            e=np.maximum(arr[:,4],arr[:,0]+paid)
            base=x.t+self.finish_floor(x.m)+1+arr[:,1]-EPS
            ix=np.minimum(len(bs)-1,np.searchsorted(bs,e+1.e-7))
            dst[:]=np.maximum(dst,base+self.anchor_exact[ix,INDEX[st],a,r])
            for ids in np.array_split(np.arange(len(e)),min(parts,len(e))):
                if not np.any(dst[ids]<self.best):continue
                B=max(paid,float(np.max(e[ids])))
                j=min(len(bs)-1,bisect.bisect_left(self._grid,B+1.e-7))
                key=(x.m,r,j)
                placements.append((n,ids,key,base[ids]))
                if key in self.spend_cache:
                    self.spend_cache.move_to_end(key);self.stats["V45 anchor hits"]+=1
                elif key not in pending:
                    if j==len(bs)-1:self.spend_cache[key]=0.
                    else:
                        b=float(bs[j])
                        pending[key]=[(m,b,st,pc,min(5.,1+r/10.),min(40,r+1),idx*NA+anchor(m)) for m,pc,idx in partition_anchor(x.m,paid,b,self.spend_parts)]
        if pending:
            vals=[v for group in pending.values() for v in group]
            cols=[np.array(col,dtype=np.int64 if i in (0,2,5,6) else np.float64) for i,col in enumerate(zip(*vals))]
            res=batch_partition(*cols,bs,tab);offset=0
            for key,group in pending.items():
                q=len(group);self.spend_cache[key]=float(np.min(res[offset:offset+q]));offset+=q
            self.stats["V45 anchor keys"]+=len(pending)
        for n,ids,key,base in placements:
            dst=out[n];dst[ids]=np.maximum(dst[ids],base+self.spend_cache[key])
        for (x,arr,old),dst in zip(requests,out):
            self.stats["V45 anchor group improvements"]+=int(np.count_nonzero(dst>old+1e-8))
            self.stats["V45 anchor event exclusions"]+=int(np.count_nonzero((old<self.best)&(dst>=self.best)))
        while len(self.spend_cache)>150000:self.spend_cache.popitem(last=False)
        return out
    def exact_events_many(self,x,arr,ids):
        if not self._v45_ready:return super().exact_events_many(x,arr,ids)
        old=np.asarray(V33.exact_events_many(self,x,arr,ids))
        return self.partition_groups([(x,np.asarray(arr)[ids],old)],parts=len(ids))[0].tolist()
if __name__=='__main__':run(base=Search,scheduler_module=scheduler,version=45)
