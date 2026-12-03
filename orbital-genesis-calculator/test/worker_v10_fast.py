"""V10 faster I/O, identical model and cache format."""
import math, pickle, time, hashlib, signal, zlib
import numpy as np
import graph_search_ranked_v5 as g
from production_cache_v8 import Production, key, arr, blob, SIG, trace_segment, DT, MAX_ENERGY, adjust_trace
import worker_v9 as base
class FastProduction(Production):
    def note(self,x,ch,jump):
        d=pickle.dumps(self.descriptor(x,ch,jump),protocol=5)
        a=hashlib.sha256(d).digest()
        if a in self.alias_seen:return
        with self.lock:
            if not self.db.execute("SELECT 1 FROM aliases WHERE a=?",(a,)).fetchone():
                self.db.execute("INSERT OR IGNORE INTO aliases VALUES(?,?,?)",(a,key(x,ch,jump),d));self.db.commit()
        if len(self.alias_seen)>=100000:self.alias_seen.clear()
        self.alias_seen.add(a)
    def get(self,x,limit,ch=False,jump=True):
        if limit<=0:return np.empty((0,18))
        k=key(x,ch,jump);flow=2.53*(1.25 if x.m>>28&1 else 1.)
        requested=max(0,int(limit*flow/DT+1e-10));target=((requested+255)//256)*256
        new=None;begin=0
        with self.stripes[k[0]%len(self.stripes)]:
            while True:
                with self.lock:
                    old=self.db.execute("SELECT steps,terminal,state,descriptor FROM curves WHERE k=?",(k,)).fetchone()
                if old is not None and (old[0]>=target or old[1]):
                    self.hits+=1;canonical=pickle.loads(old[3]);break
                begin=old[0] if old else 0
                resume=arr(old[2],44).ravel().copy() if old else np.empty(0)
                canonical=pickle.loads(old[3]) if old else self.descriptor(x,ch,jump)
                _,_,_,m,S,earned,r,start,u=canonical
                trace,state=trace_segment(m,S,earned,r,ch,target,resume,jump,start,u)
                end=int(state[0]);terminal=int(state[2]>MAX_ENERGY or (ch and state[2]>=1e42))
                # Prepare all CPU work before acquiring the SQLite writer lock.
                stateblob=blob(state);desc=pickle.dumps(canonical,protocol=5)
                aliasdesc=pickle.dumps(self.descriptor(x,ch,jump),protocol=5);alias=hashlib.sha256(aliasdesc).digest()
                segment=blob(trace) if len(trace) else None
                marks=[]
                if len(trace):
                    ex0=max(0,int(math.floor(math.log10(max(1.,trace[0,2])))))
                    ex1=min(131,int(math.floor(math.log10(max(1.,trace[-1,2])))))
                    if ex1>=ex0:
                        # Use the exact same Python exponent boundary as V8.
                        for e in range(ex0,ex1+1):
                            i=int(np.searchsorted(trace[:,2],10.**int(e)))
                            if i<len(trace):marks.append((k,int(e),float(trace[i,0]),float(trace[i,2])))
                with self.lock:
                    self.db.execute("BEGIN IMMEDIATE")
                    try:
                        cur=self.db.execute("SELECT steps FROM curves WHERE k=?",(k,)).fetchone()
                        if (cur[0] if cur else 0)!=begin:
                            self.db.rollback();self.races+=1;continue
                        self.db.execute("INSERT INTO curves VALUES(?,?,?,?,?,?) ON CONFLICT(k) DO UPDATE SET steps=excluded.steps,terminal=excluded.terminal,state=excluded.state,updated=excluded.updated",(k,end,terminal,stateblob,desc,time.time()))
                        if segment is not None:
                            self.db.execute("INSERT INTO segments VALUES(?,?,?,?)",(k,begin,end,segment))
                            self.db.executemany("INSERT OR IGNORE INTO landmarks VALUES(?,?,?,?)",marks)
                        self.db.execute("INSERT OR IGNORE INTO aliases VALUES(?,?,?)",(alias,k,aliasdesc))
                        self.db.commit()
                    except BaseException:self.db.rollback();raise
                if len(self.alias_seen)>=100000:self.alias_seen.clear()
                self.alias_seen.add(alias)
                if old:self.extensions+=1
                else:self.new+=1
                new=trace
                break
            if new is None:self.note(x,ch,jump)
            with self.lock:
                data=self.db.execute("SELECT data FROM segments WHERE k=? AND begin<? ORDER BY begin",(k,requested if new is None else min(begin,requested))).fetchall()
            parts=[arr(v[0],18) for v in data]
            if new is not None and begin<requested:parts.append(new)
            trace=(parts[0] if len(parts)==1 else np.concatenate(parts)) if parts else np.empty((0,18))
            trace=trace[:np.searchsorted(trace[:,0],limit+1e-10,side="right")]
            if len(trace) and (ch or not g.full(x.m,8,14)) and (g.dust_key(x.m,x.r)!=g.dust_key(canonical[3],canonical[6]) or x.e!=canonical[5]):
                trace=adjust_trace(trace,x.m,x.r,x.e)
            return trace
def init(path):
    signal.signal(signal.SIGINT,signal.SIG_IGN)
    base.P=FastProduction(path)
    base.P.db.execute("""CREATE TABLE IF NOT EXISTS challenge_requests(k BLOB NOT NULL,steps INTEGER NOT NULL,success INTEGER NOT NULL,t REAL NOT NULL,h REAL NOT NULL,e REAL NOT NULL,PRIMARY KEY(k,steps)) WITHOUT ROWID""")
    base.P.db.commit()
def run(task):return base.run(task)
