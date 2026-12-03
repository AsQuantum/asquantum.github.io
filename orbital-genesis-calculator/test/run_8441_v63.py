"""V63: transaction-local delayed exact duplicate detection for V58 batches.
Preserves V62 priority, physics, certificates and durable queue format.
Only the sole queue writer looks up seen; no uncommitted/negative cross-batch cache.
"""
import sys,time
from collections import defaultdict,OrderedDict
import run_8441_v62 as v62
from graph_search_v25_exact import ALL
scheduler=v62.scheduler

class Search(v62.Search):
    def __init__(self,a,db):
        super().__init__(a,db)
        self._prev63={k:self.stats.get(k,0) for k in ("V63 batch queries","V63 cold keys","V63 batch duplicates")}
        self._last63=time.monotonic()
        print("V63 transaction-local batch exact seen lookup",flush=True)
    def add_state(self,x,seed=False,history=None):
        if self._children58 is None or self._rank_seen is not None:
            return super().add_state(x,seed,history)
        if x.t+self.finish_floor(x.m)>=self.best:
            self.stats["时间剪枝"]+=1;return
        if x.m==ALL:
            self._flush_children58()
            if history:x.hist=history()
            self.goal(x.t,x.hist,"collapse");return
        k=self.statekey(x)
        # Keep V58's same-key barrier: a successful older insertion can
        # dominate this candidate, whereas a bound-pruned one cannot.
        if k in self._keys58:self._flush_children58()
        hot=self.seen_hot.get(k)
        if hot is not None and hot<=x.t:
            self.seen_hot.move_to_end(k)
            self.stats["V19内存去重"]+=1
            self.stats["精确去重"]+=1
            if history:self.stats["V19延迟历史构建"]+=1
            return
        self._children58.append((x,k,seed,history));self._keys58.add(k)
    def _flush_children58(self):
        batch=self._children58
        if not batch:return
        if self._rank_seen is not None:return super()._flush_children58()
        stamp=time.perf_counter()
        # Query exact committed+current-transaction seen rows in one batch.
        # Explicitly query even a hot key with a later time, like V19.
        keys=[k for x,k,seed,h in batch]
        rows=dict.fromkeys(keys)
        for i in range(0,len(keys),256):
            part=keys[i:i+256]
            sql="SELECT k,t FROM seen WHERE k IN ("+",".join("?" for _ in part)+")"
            rows.update(self.db.execute(sql,part))
            self.stats["V63 batch queries"]=self.stats.get("V63 batch queries",0)+1
        self.stats["V63 cold keys"]=self.stats.get("V63 cold keys",0)+len(keys)
        self._rank_seen=rows
        try:
            keep=[]
            for x,k,seed,history in batch:
                if self.duplicate(k,x.t):
                    self.stats["精确去重"]+=1
                    self.stats["V63 batch duplicates"]=self.stats.get("V63 batch duplicates",0)+1
                    if history:self.stats["V19延迟历史构建"]+=1
                else:keep.append((x,k,seed,history))
            self._children58=keep;self._keys58={v[1] for v in keep}
        finally:self._rank_seen=None
        self._record58("batch exact seen",time.perf_counter()-stamp)
        return super()._flush_children58()
    def consume_many(self,*args,**kw):
        before=self._profile58.get("batch exact seen",0.)
        try:return super().consume_many(*args,**kw)
        finally:
            # V58 attributes nested prefilter time to one bucket. Separate
            # the new batch lookup without counting that time twice.
            delta=self._profile58.get("batch exact seen",0.)-before
            if delta>0:
                name="child prefilter/history"
                self._profile58[name]=max(0.,self._profile58.get(name,0.)-delta)
    def progress(self,force=False):
        super().progress(force)
        if not hasattr(self,"_last63") or time.monotonic()-self._last63<30:return
        now={k:self.stats.get(k,0) for k in self._prev63}
        d={k:now[k]-self._prev63[k] for k in now}
        print(f"  V63 seen batch | {d['V63 cold keys']:,} keys / {d['V63 batch queries']:,} SQL queries | {d['V63 batch duplicates']:,} duplicates",flush=True)
        self._prev63=now;self._last63=time.monotonic()

def check():
    """Compare original V62 and V63 with real SQLite; no live DB."""
    import sqlite3
    from types import SimpleNamespace
    def run(cls):
        s=cls.__new__(cls);s.db=sqlite3.connect(":memory:")
        s.db.execute("CREATE TABLE seen(k BLOB PRIMARY KEY,t REAL)")
        s.db.executemany("INSERT INTO seen VALUES(?,?)",[(b'a',1),(b'b',9),(b'd',3)])
        s.stats=defaultdict(int);s._rank_seen=None;s.seen_hot=OrderedDict([(b'a',1),(b'b',9)])
        s._children58=[];s._keys58=set();s._prebounds58={};s._profile58={};s.best=20;s.child_floor26=0
        s.finish_floor=lambda m:0
        s.statekey=lambda x:x.key
        s.lower=lambda x:x.lb;s.lower_many=lambda xs:[x.lb for x in xs]
        inserted=[];goals=[]
        def insert(x,k,seed,history,lb):
            if lb>=s.best:return
            if history:x.hist=history()
            s.db.execute("INSERT INTO seen VALUES(?,?) ON CONFLICT(k) DO UPDATE SET t=excluded.t",(k,x.t))
            s.remember(k,x.t);inserted.append((k,x.t,x.hist))
        s._insert_child58=insert
        s.goal=lambda t,hist,kind:goals.append((t,hist))
        for k,t,lb,m in [(b'a',2,4,1),(b'b',5,8,1),(b'c',2,30,1),(b'c',3,8,1),(b'd',4,8,1),(b'e',5,8,1),(b'e',4,8,1),(b'f',6,8,1),(b'g',7,8,1),(b'x',10,10,ALL),(b'j',21,23,1)]:
            x=SimpleNamespace(key=k,t=t,lb=lb,m=m,s=0,e=0,r=0,start=0,u=0,hist=())
            s.add_state(x,history=lambda k=k,t=t:(k,t))
        s._flush_children58()
        return inserted,goals,list(s.db.execute("SELECT k,t FROM seen ORDER BY k")),s.stats["精确去重"],s.stats["时间剪枝"]
    a=run(v62.Search);b=run(Search)
    assert a==b,(a,b)
    print("V63 retained states, goal, persistent seen and prune counts match V62")

if __name__=="__main__":
    if "--kernel-check" in sys.argv:check()
    else:
        v62.v61.v60.v59.v58.v56.v55.v54.run(base=Search,scheduler_module=scheduler,version=52)
