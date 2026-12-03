"""V38 fixed-mask bound, retaining original checkpoint schema and V37 scheduling."""
import os,bisect,numpy as np
from run_8441_v37 import Search as V37,run
from run_8441_v33 import spent,EPS,signature,INDEX
from fixed_mask_8441_v38 import fixed_scan,batch_fixed
import scheduler_8441_proof_v38 as scheduler
class Search(V37):
    def __init__(self,a,db):
        self.fixed_cache={}
        super().__init__(a,db)
        for k in ("V38 lazy rekeys","V38 stronger samples","V38 fixed checks"):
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
                elif k in self.fixed_cache:
                    c.hits+=1;raw=max(raw,base+self.fixed_cache[k]-EPS)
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
                result=batch_fixed(*cols,c.relax.b,c.relax.lb)
            else:
                result=[fixed_scan(m,B,c.horizon,st,p,f,c.relax.b,c.relax.lb[:,:,r],idx) for m,B,st,p,f,r,idx in vals]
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

    def lower_many(self,states):
        if not states:return []
        self.stats["V33 state batch jobs"]+=len(states)
        raw=self._state_entries(states)
        if self.v33_verify and self.v33_verified<64:
            for x,b in zip(states,raw):
                ref=self.engine25.state(x,spent(x.m),self.finish_floor(x.m),EPS)
                # The old bound is independent and must never be lost.
                if b+1e-8<ref:raise AssertionError(("V38 weaker fixed certificate",b,ref,x))
                self.stats["V38 stronger samples"]+=int(b>ref+1e-8)
                self.stats["V38 fixed checks"]+=1
                self.v33_verified+=1
            if self.v33_verified>=64:print("V38 fixed-mask lower checks:",self.v33_verified,flush=True)
        return [max(float(b),self.child_floor26) for b in raw]
    def run_queue(self):
        self.migrate();self.root_prepass();scheduler.run(self)
if __name__=="__main__":run(base=Search,scheduler_module=scheduler,version=38)
