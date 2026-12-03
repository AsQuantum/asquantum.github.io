"""V37 transaction-local exact seen prefetch and less frequent full commits."""
from run_8441_v35 import Search as V35,run
from run_8441_v33 import g,ALL
from event_frontier_8441_v37 import EventFrontier
from batch_seen_v32_trial import prefetch
import scheduler_8441_proof_v37 as scheduler
class Search(V35):
    def __init__(self,a,db):
        self._rank_seen=None
        super().__init__(a,db)
        self.events26=EventFrontier(self)
        for k in ("V37 exact seen prefetched","V37 seen lookup reused","V37 unnecessary state bounds avoided"):
            self.stats.setdefault(k,0)
    def begin_rank_batch(self,x,row,items):
        states=[];keys=[]
        for sc,nn,c,m,raw in items:
            if m==ALL:continue
            st=g.State(m,row[0]-c,row[4],x.r+1,x.t+row[1]+1+.5*nn,(),x.m,int(row[5]) if x.m&(1<<13) else 0)
            if st.t+self.finish_floor(m)>=self.best:continue
            states.append(st);keys.append(self.statekey(st))
        # Only the sole search writer uses this transient map. Do not retain
        # negative lookups across transactions or group expansions.
        self._rank_seen=prefetch(self.db,keys,self.seen_hot)
        self.stats["V37 exact seen prefetched"]+=len(self._rank_seen)
        keep=[]
        for st,key in zip(states,keys):
            old=self._rank_seen[key]
            if old is not None and old<=st.t:
                self.stats["V37 unnecessary state bounds avoided"]+=1
            else:keep.append(st)
        if len(keep)>1:
            self.lower_many(keep)
            self.stats["V35 ranked bounds batched"]+=len(keep)
    def end_rank_batch(self):self._rank_seen=None
    def remember(self,k,t):
        super().remember(k,t)
        if self._rank_seen is not None:self._rank_seen[k]=t
    def duplicate(self,k,t):
        local=self._rank_seen
        if local is None or k not in local:return super().duplicate(k,t)
        self.stats["V37 seen lookup reused"]+=1
        old=local[k]
        if old is None:return False
        hot=self.seen_hot.get(k)
        if hot is not None and hot<=t:
            self.seen_hot.move_to_end(k);self.stats["V19内存去重"]+=1
            return True
        self.remember(k,old)
        return old<=t
    def run_queue(self):
        self.migrate();self.root_prepass();scheduler.run(self)
if __name__=="__main__":run(base=Search,scheduler_module=scheduler,version=37)
