"""V42: batch anchor ownership certificates before reward-group insertion."""
import bisect,numpy as np
from run_8441_v41 import Search as V41,run,scheduler
from run_8441_v33 import spent,EPS,signature
from anchor_partition_8441_v40 import partition_anchor
from spend_partition_8441_v39 import batch_partition
class Search(V41):
    def __init__(self,a,db):
        self._v42_ready=False
        super().__init__(a,db)
        self._v42_ready=True
        for k in ("V42 group event certificates","V42 group events excluded","V42 partition keys","V42 partition hits"):
            self.stats.setdefault(k,0)
    def partition_groups(self,requests):
        # All rows in each part use the largest total resource budget.
        # The base time is applied individually. This is safe even when
        # upward rounding groups distinct affordable purchase sets.
        c=self.conditional23;bs=c.relax.b;tab=c.relax.lb
        pending={};placements=[];out=[]
        for n,(x,arr,old) in enumerate(requests):
            dst=np.array(old,copy=True);out.append(dst)
            if not len(arr):continue
            paid=spent(x.m);r=min(40,x.r+1);st=signature(x.m)
            e=np.maximum(arr[:,4],arr[:,0]+paid)
            base=x.t+self.finish_floor(x.m)+1+arr[:,1]-EPS
            for ids in np.array_split(np.arange(len(e)),min(4,len(e))):
                if not np.any(dst[ids]<self.best):continue
                B=max(paid,float(np.max(e[ids])))
                j=min(len(bs)-1,bisect.bisect_left(self._grid,B+1.e-7))
                key=(x.m,r,j)
                placements.append((n,ids,key,base[ids]))
                if key in self.spend_cache:
                    self.spend_cache.move_to_end(key);self.stats["V42 partition hits"]+=1
                elif key not in pending:
                    if j==len(bs)-1:self.spend_cache[key]=0.
                    else:
                        b=float(bs[j])
                        pending[key]=[(m,b,st,pc,min(5.,1+r/10.),min(40,r+1),idx) for m,pc,idx in partition_anchor(x.m,paid,b,self.spend_parts)]
        if pending:
            vals=[v for group in pending.values() for v in group]
            cols=[np.array(col,dtype=np.int64 if i in (0,2,5,6) else np.float64) for i,col in enumerate(zip(*vals))]
            res=batch_partition(*cols,bs,tab);offset=0
            for key,group in pending.items():
                q=len(group);self.spend_cache[key]=float(np.min(res[offset:offset+q]));offset+=q
            self.stats["V42 partition keys"]+=len(pending)
        for n,ids,key,base in placements:
            dst=out[n];old=dst[ids];new=np.maximum(old,base+self.spend_cache[key])
            self.stats["V42 group event certificates"]+=int(np.count_nonzero(new>old+1e-8))
            self.stats["V42 group events excluded"]+=int(np.count_nonzero((old<self.best)&(new>=self.best)))
            dst[ids]=new
        while len(self.spend_cache)>150000:self.spend_cache.popitem(last=False)
        return out
    def prepare_normal_batch(self,items):
        super().prepare_normal_batch(items)
        if not self._v42_ready:return
        requests=[];keys=[]
        for x,tr in items:
            p=self.prefetched.get(id(x))
            if p is not None and p[0]==self.best:
                requests.append((x,p[1],p[2]));keys.append(id(x))
        if requests:
            for key,(x,arr,old),b in zip(keys,requests,self.partition_groups(requests)):
                self.prefetched[key]=(self.best,arr,b)
    def event_bounds(self,x,rows):
        b=super().event_bounds(x,rows)
        if not self._v42_ready or len(rows)<2:return b
        return self.partition_groups([(x,np.asarray(rows),b)])[0]
if __name__=="__main__":run(base=Search,scheduler_module=scheduler,version=42)
