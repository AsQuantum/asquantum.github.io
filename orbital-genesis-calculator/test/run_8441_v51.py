"""V51: exact round certificate replaces redundant fixed-mask scan.
Same durable frontier, same frozen physics, no checkpoint format change."""
import os,collections,bisect,math
from itertools import islice
from functools import lru_cache
import numpy as np
from run_8441_v47 import Search as V47,run,scheduler
from run_8441_v33 import spent,signature,INDEX,EPS,g
from run_8441_v45 import load_anchor_dp,anchor,NA
from exact_round_8441_v48 import exact_round,batch_exact_round

@lru_cache(maxsize=30000)
def small_choices(parent,budget,cap):
    seq=tuple(islice(g.combinations(parent,budget),cap+1))
    return seq if len(seq)<=cap else None

class Search(V47):
    def __init__(self,a,db):
        self._v51_ready=False
        b,anchor_exact,_=load_anchor_dp()
        super().__init__(a,db)
        if not np.array_equal(b,self.round24.b):raise ValueError("V51 grid mismatch")
        # Maximum of independent admissible lower bounds; exact start
        # signature and three persistent anchor ownership bits.
        self.joint=np.maximum(anchor_exact,self.exact_dp[:,:,None,:])
        self.joint_flat=np.ascontiguousarray(self.joint.reshape(len(b),16*NA,41))
        self._v51_cert=collections.OrderedDict()
        self._v51_event=collections.OrderedDict()
        self._v51_maxlimit=float(os.getenv("SOLVER_V51_MAXLIMIT","350"))
        self._v51_group_cap=max(0,min(128,int(os.getenv("SOLVER_V51_GROUP_CAP","32"))))
        self._v51_cache_cap=max(10000,int(os.getenv("SOLVER_V51_CACHE","250000")))
        self._v51_ready=True
        for k in ("V51 exact states","V51 relative cache hits","V51 exclusions","V51 legacy fallback","V51 group certificates","V51 group exclusions","V51 group cache hits"):
            self.stats.setdefault(k,0)
        print("V51 physical certificates replace fixed-mask scan; persistent joint anchor DP; shared relative cache",flush=True)
    @staticmethod
    def _index(m):return INDEX[signature(m)]*NA+anchor(m)
    @staticmethod
    def _physical_key(x):
        # Only the effective reset gifts and explicit retained upgrade
        # mask influence current production. The reward factor saturates.
        return (x.m,float(x.s),float(x.e),min(40,x.r),x.start&g.START,int(x.u))
    def _relative_many(self,requests):
        # h(L)=min(L,h*), where h* is the exact-first-round/abstract-suffix
        # lower certificate. Reuse a completed h* or a covering horizon.
        pending={};positions=[];out=[None]*len(requests);cache=self._v51_cert
        for i,(x,L) in enumerate(requests):
            key=self._physical_key(x)
            old=cache.get(key)
            if old is not None and (old[0]<old[1] or old[1]>=L):
                out[i]=min(L,old[0]);cache.move_to_end(key)
                self.stats["V51 relative cache hits"]+=1
                continue
            if key not in pending or pending[key]<L:pending[key]=L
            positions.append((i,key,L))
        if pending:
            jobs=[(*key,float(spent(key[0])),self._index(key[0]),L) for key,L in pending.items()]
            if len(jobs)==1:
                v=[exact_round(*jobs[0],self.round24.b,self.joint_flat,self.jump)]
            else:
                cols=[np.asarray(c,dtype=np.int64 if i in (0,3,4,5,7) else np.float64) for i,c in enumerate(zip(*jobs))]
                v=batch_exact_round(*cols,self.round24.b,self.joint_flat,self.jump)
            self.stats["V51 exact states"]+=len(v)
            for key,h in zip(pending,v):
                cache[key]=(float(h),pending[key]);cache.move_to_end(key)
            for i,key,L in positions:out[i]=min(L,cache[key][0])
        while len(cache)>self._v51_cache_cap:cache.popitem(last=False)
        return out
    def _state_entries(self,states):
        if not getattr(self,"_v51_ready",False) or self.max_rounds:
            return super()._state_entries(states)
        T=self.best;out=[0.]*len(states);pending=[];pos=[];fallback=[]
        for n,x in enumerate(states):
            paid=spent(x.m);B=max(x.e,x.s+paid)
            base=x.t+self.finish_floor(x.m);L=T-base
            i=min(len(self._grid)-1,bisect.bisect_left(self._grid,max(0.,B)+1e-7))
            cheap=max(float(self.joint_flat[i,self._index(x.start),min(40,x.r)]),
                      self.relax.value(B),self.relax2.value(B,x.start))
            out[n]=base+cheap-EPS
            if L<=0:out[n]=max(out[n],base);continue
            if out[n]>=T:continue
            if L>self._v51_maxlimit:
                fallback.append(n);continue
            pending.append((x,L));pos.append((n,base,L))
        if fallback:
            self.stats["V51 legacy fallback"]+=len(fallback)
            for n,v in zip(fallback,super()._state_entries([states[j] for j in fallback])):
                out[n]=max(out[n],v)
        if pending:
            for (n,base,L),h in zip(pos,self._relative_many(pending)):
                q=T if h==L else base+h
                self.stats["V51 exclusions"]+=int(q>=T)
                out[n]=max(out[n],q)
        # Legacy independent check only in explicit audit mode.
        # Never claim dominance over a different relaxation without proof.
        if getattr(self,"v33_verify",False) and self.v33_verified<64:
            old=super()._state_entries(states)
            out=[max(a,b) for a,b in zip(out,old)]
        return out
    def _anchor_events(self,x,arr,b):
        if not getattr(self,"_v51_ready",False) or not len(arr):return b
        a=np.asarray(arr);p=spent(x.m)
        B=np.maximum(a[:,4],a[:,0]+p)
        ix=np.minimum(len(self._grid)-1,np.searchsorted(self.round24.b,B+1e-7))
        base=x.t+self.finish_floor(x.m)+1+a[:,1]-EPS
        return np.maximum(b,base+self.joint_flat[ix,self._index(x.m),min(40,x.r+1)])
    def partition_groups(self,requests):
        out=super().partition_groups(requests)
        return [self._anchor_events(x,a,b) for (x,a,_),b in zip(requests,out)]
    def exact_events_many(self,x,arr,ids):
        vals=np.asarray(super().exact_events_many(x,arr,ids),dtype=float)
        if not getattr(self,"_v51_ready",False) or self.max_rounds:return vals.tolist()
        selected=np.asarray(arr)[ids]
        vals=self._anchor_events(x,selected,vals)
        if not self._v51_group_cap:return vals.tolist()
        T=self.best;requests=[];ranges=[]
        for i,row0 in enumerate(selected):
            if vals[i]>=T:continue
            row=tuple(map(float,row0));base=x.t+row[1]+1+self.finish_floor(x.m)
            L=T-base
            if L<=0 or L>self._v51_maxlimit:continue
            key=(x.m,x.r,x.t,row,T)
            hit=self._v51_event.get(key)
            if hit is not None:
                vals[i]=max(vals[i],hit);self._v51_event.move_to_end(key)
                self.stats["V51 group cache hits"]+=1;continue
            choices=small_choices(x.m,math.floor(row[0]),self._v51_group_cap)
            if not choices or any(m==g.ALL for m,c,o in choices):continue
            u=int(row[5]) if x.m&(1<<13) else 0
            begin=len(requests)
            for m,c,o in choices:
                st=g.State(m,row[0]-c,row[4],x.r+1,x.t+row[1]+1+.5*len(o),(),x.m,u)
                requests.append((st,L))
            ranges.append((i,key,begin,len(requests),base,L))
        if requests:
            h=self._relative_many(requests)
            for i,key,lo,hi,base,L in ranges:
                value=min(h[lo:hi]);q=T if value==L else base+value
                self._v51_event[key]=q
                self.stats["V51 group certificates"]+=1
                self.stats["V51 group exclusions"]+=int(q>=T)
                vals[i]=max(vals[i],q)
        while len(self._v51_event)>100000:self._v51_event.popitem(last=False)
        return vals.tolist()
if __name__=="__main__":run(base=Search,scheduler_module=scheduler,version=51)
