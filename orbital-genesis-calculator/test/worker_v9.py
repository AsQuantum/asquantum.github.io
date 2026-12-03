"""Worker processes for V9. Only production cache is shared."""
import math, signal, sqlite3, zlib, pickle
import numpy as np
import graph_search_ranked_v5 as g
from production_cache_v8 import Production,key,arr,at
from solve_event_v5 import DT
P=None
def init(path):
    global P
    signal.signal(signal.SIGINT,signal.SIG_IGN)
    P=Production(path)
    P.db.execute("""CREATE TABLE IF NOT EXISTS challenge_requests(k BLOB NOT NULL,steps INTEGER NOT NULL,success INTEGER NOT NULL,t REAL NOT NULL,h REAL NOT NULL,e REAL NOT NULL,PRIMARY KEY(k,steps)) WITHOUT ROWID""")
    P.db.commit()
def metrics():
    return (P.hits,P.extensions,P.new,P.races)
def diff(a,b):return tuple(y-x for x,y in zip(a,b))
def normal(x,limit,jump):
    before=metrics()
    tr=P.get(x,limit,False,jump)[:,:8]
    # Keep all discrete reward/entry states; compression avoids copying a dense
    # trajectory over the interprocess pipe.
    return zlib.compress(np.ascontiguousarray(tr).tobytes(),1),diff(before,metrics())
def challenge(x,limit,jump):
    before=metrics()
    k=key(x,True,jump);flow=2.53*(1.25 if x.m>>28&1 else 1.)
    steps=max(0,int(limit*flow/DT+1e-10))
    # Completed target is independent of the requested horizon. Fast path
    # uses the terminal checkpoint without decoding any historical segment.
    with P.lock:
        cached=P.db.execute("SELECT steps,terminal,state FROM curves WHERE k=?",(k,)).fetchone()
        old=P.db.execute("SELECT success,t,h,e FROM challenge_requests WHERE k=? AND steps=?",(k,steps)).fetchone()
    if cached and cached[1]:
        s=arr(cached[2],44).ravel()
        tt=s[0]*DT/flow
        if s[2]>=1e42 and tt<=limit+1e-10:
            P.hits+=1;P.note(x,True,jump)
            return (1,float(tt),float(s[2]),float(s[1])),diff(before,metrics())
    if old is not None:
        P.hits+=1;P.note(x,True,jump)
        return old,diff(before,metrics())
    tr=P.get(x,limit,True,jump)
    if len(tr):
        i=int(np.searchsorted(tr[:,2],1e42))
        success=int(i<len(tr));r=tr[i] if success else tr[-1]
        result=(success,float(r[0]),float(r[2]),float(r[5]))
    else:result=(0,0.,10.,10.)
    # The timeout time is the last actual stored sample <= requested horizon.
    # Do not extrapolate missing sub-grid energy.
    with P.lock:
        P.db.execute("INSERT OR IGNORE INTO challenge_requests VALUES(?,?,?,?,?,?)",(k,steps,*result))
        P.db.commit()
    return result,diff(before,metrics())
def run(task):
    kind,x,limit,jump=task
    return normal(x,limit,jump) if kind==0 else challenge(x,limit,jump)
