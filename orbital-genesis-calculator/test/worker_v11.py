"""V11 read-only integrators and one transactional cache writer.
Uses the original V8 cache key, trajectory format and numerical integrator.
"""
import math, pickle, hashlib, sqlite3, signal, zlib, time
from pathlib import Path
import numpy as np
import graph_search_ranked_v5 as g
from production_cache_v8 import key,arr,blob,SIG,trace_segment,DT,MAX_ENERGY,adjust_trace
DB=None
def init_reader(path):
    global DB
    signal.signal(signal.SIGINT,signal.SIG_IGN)
    DB=sqlite3.connect(Path(path).resolve().as_uri()+"?mode=ro",uri=True,timeout=60)
    DB.execute("PRAGMA query_only=ON")
def init_writer(path):
    global DB
    signal.signal(signal.SIGINT,signal.SIG_IGN)
    DB=sqlite3.connect(str(path),timeout=60)
    DB.execute("PRAGMA journal_mode=WAL");DB.execute("PRAGMA synchronous=FULL")
    DB.execute("""CREATE TABLE IF NOT EXISTS challenge_requests(k BLOB NOT NULL,steps INTEGER NOT NULL,success INTEGER NOT NULL,t REAL NOT NULL,h REAL NOT NULL,e REAL NOT NULL,PRIMARY KEY(k,steps)) WITHOUT ROWID""")
    DB.commit()
def descriptor(x,ch,jump):return (SIG,ch,jump,x.m,x.s,x.e,x.r,x.start,x.u)
def steps(x,limit):return max(0,int(limit*(2.53*(1.25 if x.m>>28&1 else 1.))/DT+1e-10))
def calculate(task):
    ch,x,limit,jump=task;k=key(x,ch,jump)
    req=steps(x,limit);target=((req+255)//256)*256
    # Snapshot the continuation and its prefix in a short read transaction.
    DB.execute("BEGIN")
    try:
        old=DB.execute("SELECT steps,terminal,state,descriptor FROM curves WHERE k=?",(k,)).fetchone()
        begin=old[0] if old else 0
        cached=bool(old and (begin>=target or old[1]))
        prefix=DB.execute("SELECT data FROM segments WHERE k=? AND begin<? ORDER BY begin",(k,req if cached else min(begin,req))).fetchall()
        DB.commit()
    except BaseException:DB.rollback();raise
    canonical=pickle.loads(old[3]) if old else descriptor(x,ch,jump)
    parts=[arr(v[0],18) for v in prefix]
    update=None
    if cached:
        end,terminal=old[:2]
        delta=(1,0,0,0)
    else:
        resume=arr(old[2],44).ravel().copy() if old else np.empty(0)
        _,_,_,m,S,e,r,start,u=canonical
        tr,state=trace_segment(m,S,e,r,ch,target,resume,jump,start,u)
        end=int(state[0]);terminal=int(state[2]>MAX_ENERGY or (ch and state[2]>=1e42))
        marks=[]
        if len(tr):
            e0=max(0,int(math.floor(math.log10(max(1.,tr[0,2])))))
            e1=min(131,int(math.floor(math.log10(max(1.,tr[-1,2])))))
            for ex in range(e0,e1+1):
                i=int(np.searchsorted(tr[:,2],10.**ex))
                if i<len(tr):marks.append((k,ex,float(tr[i,0]),float(tr[i,2])))
        update=(blob(state),pickle.dumps(canonical,protocol=5),blob(tr) if len(tr) else None,marks)
        if begin<req:parts.append(tr)
        delta=(0,int(old is not None),int(old is None),0)
    trace=(parts[0] if len(parts)==1 else np.concatenate(parts)) if parts else np.empty((0,18))
    trace=trace[:np.searchsorted(trace[:,0],limit+1e-10,side="right"),:8]
    return (k,req,begin,end,terminal,canonical,update,blob(trace),delta)
def decode(packet):
    return arr(packet[7],8)
def consumer(packet,tr,x,limit,ch,jump):
    """Per-route prefix and reward adjustment, never merge graph states."""
    canonical=packet[5]
    cut=tr[:np.searchsorted(tr[:,0],limit+1e-10,side="right")]
    if ch:
        i=int(np.searchsorted(cut[:,2],1e42))
        if len(cut):
            success=int(i<len(cut));r=cut[i] if success else cut[-1]
            result=(success,float(r[0]),float(r[2]),float(r[5]))
        else:result=(0,0.,10.,10.)
        request=(packet[0],steps(x,limit),*result)
    else:
        if len(cut) and not g.full(x.m,8,14) and (g.dust_key(x.m,x.r)!=g.dust_key(canonical[3],canonical[6]) or x.e!=canonical[5]):
            cut=adjust_trace(cut.copy(),x.m,x.r,x.e)
        result=cut;request=None
    d=pickle.dumps(descriptor(x,ch,jump),protocol=5)
    alias=(hashlib.sha256(d).digest(),packet[0],d)
    return result,alias,request
def commit_batch(items):
    """One atomic transaction, CAS against external concurrent writers."""
    ack=[]
    DB.execute("BEGIN IMMEDIATE")
    try:
        for packet,aliases,requests in items:
            k,req,begin,end,terminal,update=packet
            current=DB.execute("SELECT steps,terminal FROM curves WHERE k=?",(k,)).fetchone()
            if current and (current[0]>=end or current[1]):
                # Another writer already saved a covering prefix.
                pass
            elif update is not None and (current[0] if current else 0)==begin:
                state,desc,segment,marks=update
                DB.execute("INSERT INTO curves VALUES(?,?,?,?,?,?) ON CONFLICT(k) DO UPDATE SET steps=excluded.steps,terminal=excluded.terminal,state=excluded.state,updated=excluded.updated",(k,end,terminal,state,desc,time.time()))
                if segment is not None:
                    DB.execute("INSERT INTO segments VALUES(?,?,?,?)",(k,begin,end,segment))
                    DB.executemany("INSERT OR IGNORE INTO landmarks VALUES(?,?,?,?)",marks)
            else:
                # Concurrent partial extension: retry using its committed prefix.
                ack.append(False);continue
            DB.executemany("INSERT OR IGNORE INTO aliases VALUES(?,?,?)",aliases)
            DB.executemany("INSERT OR IGNORE INTO challenge_requests VALUES(?,?,?,?,?,?)",requests)
            ack.append(True)
        DB.commit()
    except BaseException:DB.rollback();raise
    return ack
def writer_item(packet,aliases,requests):
    return ((packet[0],packet[1],packet[2],packet[3],packet[4],packet[6]),aliases,requests)
