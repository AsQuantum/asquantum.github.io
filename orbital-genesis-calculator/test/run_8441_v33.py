"""V33 exact state lower-bound batching overlay.
New file only; original verified model unchanged.
"""
import os,bisect,collections
import numpy as np
from run_8441_v32 import Search as V32,run,scheduler,batch24,fused_scan,spent,EPS,signature,INDEX,g
from graph_search_v31_exact import ALL
from event_frontier_8441_v33 import EventFrontier

class Search(V32):
    def __init__(self,a,db):
        self.raw_lbs=collections.OrderedDict()
        self._v33_ready=False
        super().__init__(a,db)
        self._grid=tuple(map(float,self.engine25.b))
        self._v33_ready=True
        self.events26=EventFrontier(self)
        self.v33_verify=os.getenv("SOLVER_VERIFY_BATCH","0")=="1"
        self.v33_verified=0
        self.v33_verified_events=0
        for k in ("V33 state cache hits","V33 state batch jobs","V33 native state keys","V33 event refinement batch"):
            self.stats.setdefault(k,0)
    def _state_entries(self,states):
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
            v=float(s.table[i,INDEX[st],r])
            if not s.aligned:v=max(v,self.relax.value(B),self.relax2.value(B,x.start))
            raw=base+v-EPS
            if raw<T:
                j=min(len(self._grid)-1,bisect.bisect_left(self._grid,max(paid,B)+1e-7))
                k=(x.m,r,j,st,True)
                if j==len(self._grid)-1:raw=max(raw,base-EPS)
                elif k in c.cache:
                    c.hits+=1;raw=max(raw,base+c.cache[k]-EPS)
                else:
                    if k not in pending:
                        pending[k]=(x.m,self._grid[j],st,float(paid),min(5.,1+r/10.),min(40,r+1),INDEX[signature(x.m)])
                        c.calls+=1
                    else:c.hits+=1
                    placement.append((n,key,k,base,raw));continue
            values[n]=raw;cache[key]=raw
        if pending:
            vals=list(pending.values())
            if len(vals)>1 and c.horizon==650:
                cols=[np.array(col,dtype=np.int64 if i in (0,2,5,6) else np.float64) for i,col in enumerate(zip(*vals))]
                result=batch24(*cols,c.relax.b,c.relax.lb)
            else:
                result=[fused_scan(m,B,c.horizon,st,p,f,c.relax.b,c.relax.lb[:,:,r],idx) for m,B,st,p,f,r,idx in vals]
            self.stats["V33 native state keys"]+=len(vals)
            cert=dict(zip(pending,result))
            for k,v in cert.items():
                if len(c.cache)>=150000:c.cache.clear()
                c.cache[k]=v
            for n,key,k,base,raw in placement:
                raw=max(raw,base+cert[k]-EPS)
                values[n]=raw;cache[key]=raw
        while len(cache)>100000:cache.popitem(last=False)
        return values
    def lower_many(self,states):
        if not states:return []
        self.stats["V33 state batch jobs"]+=len(states)
        raw=self._state_entries(states)
        if self.v33_verify and self.v33_verified<64:
            for x,b in zip(states,raw):
                ref=self.engine25.state(x,spent(x.m),self.finish_floor(x.m),EPS)
                if b!=ref:raise AssertionError(("V33 state certificate",b,ref,x))
                self.v33_verified+=1
            if self.v33_verified>=64:print("V33 exact state lower equality:",self.v33_verified,flush=True)
        return [max(float(b),self.child_floor26) for b in raw]
    def lower(self,x):
        if not getattr(self,"_v33_ready",False):return super().lower(x)
        return max(float(self._state_entries([x])[0]),self.child_floor26)
    def exact_events_many(self,x,arr,ids):
        if len(ids)==1 or os.getenv("SOLVER_V33_EVENT_BATCH","1")=="0":
            return [float(self.event_bounds(x,[arr[i]])[0]) for i in ids]
        out=[None]*len(ids);need=[];positions=[]
        for n,i in enumerate(ids):
            row=arr[i];key=(x.m,x.r,x.t,tuple(map(float,row)),self.best,self.inherited27)
            v=self.memo_single.get(key)
            if v is not None:
                self.memo_single.move_to_end(key);self.stats["V32 singleton hits"]+=1;out[n]=v
            else:
                need.append((x,arr[i:i+1]));positions.append((n,key))
        if need:
            vals=self.engine25.events_many(need)
            self.stats["V33 event refinement batch"]+=len(vals)
            for (n,key),a in zip(positions,vals):
                v=max(float(a[0]),self.inherited27)
                if self.v33_verify and self.v33_verified_events<64:
                    ref=float(self.engine25.events(x,arr[ids[n]:ids[n]+1],spent(x.m),self.finish_floor(x.m),EPS)[0])
                    if v!=max(ref,self.inherited27):raise AssertionError(("V33 event certificate",v,ref))
                    self.v33_verified_events+=1
                    if self.v33_verified_events==64:print("V33 exact singleton event equality: 64",flush=True)
                self.memo_single[key]=v;out[n]=v
            while len(self.memo_single)>65536:self.memo_single.popitem(last=False)
        return out
if __name__=="__main__":run(base=Search,scheduler_module=scheduler,version=33)
