"""Persistent production cache, separate from search frontier. Trusted local data only."""
import sqlite3,threading,hashlib,math,zlib,pickle,time
from pathlib import Path
import numpy as np
import graph_search_ranked_v5 as g
from solve_trace_v8 import trace_segment,DT,MAX_ENERGY
from solve_event_v5 import adjust_trace
ROOT=Path(__file__).parent
SIG=hashlib.sha256(b''.join((ROOT/n).read_bytes() for n in ('solve_trace_v8.py','solve_event_v5.py','graph_search_ranked_v5.py','production_cache_v8.py'))).hexdigest()
def blob(a):return zlib.compress(np.asarray(a,dtype='<f8').tobytes(),1)
def arr(b,n):return np.frombuffer(zlib.decompress(b),dtype='<f8').reshape(-1,n)
def key(x,ch,jump):
    k=g.challenge_key(x) if ch else g.normal_key(x)
    return hashlib.sha256(pickle.dumps((SIG,ch,jump,k),protocol=5)).digest()
def at(trace,target,col=2):
    if not len(trace):return math.inf
    i=np.searchsorted(trace[:,col],target)
    return float(trace[i,0]) if i<len(trace) else math.inf
class Production:
    def __init__(self,path):
        self.db=sqlite3.connect(str(path),timeout=60,check_same_thread=False)
        self.db.execute('PRAGMA journal_mode=WAL');self.db.execute('PRAGMA synchronous=FULL')
        self.db.executescript("""
        CREATE TABLE IF NOT EXISTS curves(k BLOB PRIMARY KEY, steps INTEGER NOT NULL, terminal INTEGER NOT NULL, state BLOB NOT NULL, descriptor BLOB NOT NULL, updated REAL NOT NULL) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS segments(k BLOB NOT NULL, begin INTEGER NOT NULL, end INTEGER NOT NULL, data BLOB NOT NULL,PRIMARY KEY(k,begin)) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS aliases(a BLOB PRIMARY KEY,k BLOB NOT NULL,descriptor BLOB NOT NULL) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS aliases_curve ON aliases(k);
        CREATE TABLE IF NOT EXISTS landmarks(k BLOB NOT NULL, exponent INTEGER NOT NULL, seconds REAL NOT NULL, energy REAL NOT NULL, PRIMARY KEY(k,exponent)) WITHOUT ROWID;
        """)
        self.lock=threading.RLock();self.stripes=[threading.Lock() for _ in range(128)]
        self.hits=0;self.extensions=0;self.new=0;self.races=0;self.alias_seen=set()
    def descriptor(self,x,ch,jump):
        return (SIG,ch,jump,x.m,x.s,x.e,x.r,x.start,x.u)
    def note(self,x,ch,jump):
        desc=pickle.dumps(self.descriptor(x,ch,jump),protocol=5)
        alias=hashlib.sha256(desc).digest()
        with self.lock:
            if alias in self.alias_seen:return
            self.db.execute("INSERT OR IGNORE INTO aliases VALUES(?,?,?)",(alias,key(x,ch,jump),desc))
            self.db.commit()
            if len(self.alias_seen)>=100000:self.alias_seen.clear()
            self.alias_seen.add(alias)
    def get(self,x,limit,ch=False,jump=True):
        if limit<=0:return np.empty((0,18))
        k=key(x,ch,jump);flow=2.53*(1.25 if x.m>>28&1 else 1.)
        requested=max(0,int(limit*flow/DT+1e-10))
        # Always checkpoint on a deterministic grid boundary. Extra rows are
        # cached but never returned outside the caller's requested time.
        target=((requested+255)//256)*256
        with self.stripes[k[0]%len(self.stripes)]:
            while True:
                with self.lock:
                    old=self.db.execute('SELECT steps,terminal,state,descriptor FROM curves WHERE k=?',(k,)).fetchone()
                if old is not None and (old[0]>=target or old[1]):
                    self.hits+=1;break
                begin=old[0] if old else 0
                resume=arr(old[2],44).ravel().copy() if old else np.empty(0)
                canonical=pickle.loads(old[3]) if old else self.descriptor(x,ch,jump)
                _,_,_,m,S,earned,r,start,u=canonical
                trace,state=trace_segment(m,S,earned,r,ch,target,resume,jump,start,u)
                end=int(state[0]);terminal=int(state[2]>MAX_ENERGY or (ch and state[2]>=1e42))
                # SQLite's write transaction prevents competing processes
                # from overwriting a longer trajectory or appending twice.
                with self.lock:
                    self.db.execute('BEGIN IMMEDIATE')
                    try:
                        current=self.db.execute('SELECT steps FROM curves WHERE k=?',(k,)).fetchone()
                        if (current[0] if current else 0)!=begin:
                            self.db.rollback();self.races+=1;continue
                        desc=pickle.dumps(canonical,protocol=5)
                        self.db.execute('INSERT INTO curves VALUES(?,?,?,?,?,?) ON CONFLICT(k) DO UPDATE SET steps=excluded.steps,terminal=excluded.terminal,state=excluded.state,updated=excluded.updated',(k,end,terminal,blob(state),desc,time.time()))
                        if len(trace):
                            self.db.execute('INSERT INTO segments VALUES(?,?,?,?)',(k,begin,end,blob(trace)))
                            ex0=max(0,int(math.floor(math.log10(max(1.,trace[0,2])))))
                            ex1=min(131,int(math.floor(math.log10(max(1.,trace[-1,2])))))
                            for ex in range(ex0,ex1+1):
                                i=np.searchsorted(trace[:,2],10.**ex)
                                if i<len(trace):
                                    self.db.execute('INSERT OR IGNORE INTO landmarks VALUES(?,?,?,?)',(k,ex,float(trace[i,0]),float(trace[i,2])))
                        self.db.commit()
                    except BaseException:
                        self.db.rollback();raise
                if old:self.extensions+=1
                else:self.new+=1
                break
            self.note(x,ch,jump)
            with self.lock:
                canonical=pickle.loads(self.db.execute("SELECT descriptor FROM curves WHERE k=?",(k,)).fetchone()[0])
                data=self.db.execute('SELECT data FROM segments WHERE k=? AND begin<? ORDER BY begin',(k,requested)).fetchall()
            trace=np.concatenate([arr(row[0],18) for row in data]) if data else np.empty((0,18))
            trace=trace[:np.searchsorted(trace[:,0],limit+1e-10,side='right')]
            if len(trace) and (ch or not g.full(x.m,8,14)) and (g.dust_key(x.m,x.r)!=g.dust_key(canonical[3],canonical[6]) or x.e!=canonical[5]):
                # D and cumulative earned are not dependencies without passive feedback.
                trace=adjust_trace(trace,x.m,x.r,x.e)
            return trace
    def close(self):
        with self.lock:self.db.close()
