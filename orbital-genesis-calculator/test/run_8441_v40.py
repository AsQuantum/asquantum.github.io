"""V40 conditional anchor-disjunction refinement."""
import bisect,os,collections,numpy as np
from run_8441_v38 import Search as V38,run,scheduler
from run_8441_v33 import spent,EPS,signature,INDEX
from spend_partition_8441_v39 import batch_partition
from anchor_partition_8441_v40 import partition_anchor as partition
class Search(V38):
    def __init__(self,a,db):
        self.spend_cache=collections.OrderedDict()
        self.spend_parts=max(2,min(16,int(os.getenv("SOLVER_SPEND_PARTS","2"))))
        super().__init__(a,db)
        for k in ("V40 partition keys","V40 partition hits","V40 event tightened","V40 event excluded"):
            self.stats.setdefault(k,0)
    def exact_events_many(self,x,arr,ids):
        old=super().exact_events_many(x,arr,ids)
        r=min(40,x.r+1);paid=spent(x.m);st=signature(x.m)
        c=self.conditional23;bs=c.relax.b;tab=c.relax.lb
        pending={};keys=[];base=[]
        for i in ids:
            row=arr[i];B=max(float(row[4]),float(row[0])+paid)
            j=min(len(bs)-1,bisect.bisect_left(self._grid,max(paid,B)+1.e-7))
            key=(x.m,r,j)
            keys.append(key);base.append(x.t+self.finish_floor(x.m)+1+float(row[1])-EPS)
            if key in self.spend_cache:
                self.spend_cache.move_to_end(key);self.stats["V40 partition hits"]+=1
            elif key not in pending:
                if j==len(bs)-1:self.spend_cache[key]=0.
                else:
                    b=float(bs[j])
                    pending[key]=[(m,b,st,pc,min(5.,1+r/10.),min(40,r+1),idx) for m,pc,idx in partition(x.m,paid,b,self.spend_parts)]
        if pending:
            vals=[v for group in pending.values() for v in group]
            cols=[np.array(col,dtype=np.int64 if i in (0,2,5,6) else np.float64) for i,col in enumerate(zip(*vals))]
            res=batch_partition(*cols,bs,tab)
            offset=0
            for key,group in pending.items():
                q=len(group);self.spend_cache[key]=float(np.min(res[offset:offset+q]));offset+=q
            self.stats["V40 partition keys"]+=len(pending)
        out=[]
        for a,b,key in zip(old,base,keys):
            v=max(a,b+self.spend_cache[key])
            self.stats["V40 event tightened"]+=int(v>a+1e-8)
            self.stats["V40 event excluded"]+=int(a<self.best<=v)
            out.append(v)
        while len(self.spend_cache)>150000:self.spend_cache.popitem(last=False)
        return out
if __name__=="__main__":run(base=Search,scheduler_module=scheduler,version=40)
