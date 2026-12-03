"""V35: batch all ranked children before serial durable insertion."""
import os
from run_8441_v34 import Search as V34,run,scheduler
from run_8441_v33 import g,ALL
from event_frontier_8441_v35 import EventFrontier
class Search(V34):
    def __init__(self,a,db):
        super().__init__(a,db)
        self.events26=EventFrontier(self)
        self.stats.setdefault("V35 ranked bounds batched",0)
        self.stats.setdefault("V35 ranked hot duplicate skipped",0)
    def precompute_rank_states(self,x,row,items):
        if len(items)<2:return
        states=[]
        for sc,nn,c,m,raw in items:
            if m==ALL:continue
            st=g.State(m,row[0]-c,row[4],x.r+1,x.t+row[1]+1+.5*nn,(),x.m,int(row[5]) if x.m&(1<<13) else 0)
            if st.t+self.finish_floor(m)>=self.best:continue
            old=self.seen_hot.get(self.statekey(st))
            if old is not None and old<=st.t:
                self.stats["V35 ranked hot duplicate skipped"]+=1;continue
            states.append(st)
        if len(states)>1:
            self.lower_many(states)
            self.stats["V35 ranked bounds batched"]+=len(states)
if __name__=="__main__":run(base=Search,scheduler_module=scheduler,version=35)
