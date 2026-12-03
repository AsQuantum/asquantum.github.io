"""Read-only strict-cover prefetch for existing idle physics workers."""
import sqlite3,zlib
from pathlib import Path
from contextlib import closing
from types import SimpleNamespace
import numpy as np
from event_cover_8441_v52 import EventCover,label
from event_cover_8441_v59 import LocalCover

def fingerprint(arr,end):
    return np.ascontiguousarray(arr[:end],dtype="<f8").tobytes() # exact bytes, no hash collision assumption

def prefetch(dbpath,jobs,max_rounds,cap):
    result=[]
    try:
        uri=Path(dbpath).resolve().as_uri()+"?mode=ro"
        with closing(sqlite3.connect(uri,uri=True,timeout=.2)) as db:
            db.execute("PRAGMA query_only=ON")
            db.execute("BEGIN")
            old=EventCover.__new__(EventCover);old.db=db
            local=LocalCover.__new__(LocalCover);local.db=db
            haslocal=db.execute("SELECT 1 FROM sqlite_master WHERE name='v59_cover'").fetchone()
            for gid,m,r,t in jobs:
                rec=db.execute("SELECT endpos,events FROM rr_groups WHERE id=?",(gid,)).fetchone()
                if rec is None or not 0<rec[0]<=cap:continue
                end,blob=rec
                arr=np.frombuffer(zlib.decompress(blob),dtype="<f8").reshape(-1,6)
                x=SimpleNamespace(m=m,r=r,t=t)
                labels=[label(x,row,max_rounds) for row in arr[:end]]
                bad=old.dominated(labels)
                if haslocal:
                    ix=[i for i,b in enumerate(bad) if not b and labels[i] is not None]
                    for j,b in zip(ix,local.dominated([labels[i] for i in ix])):bad[j]=b
                result.append(((gid,m,r,t,end),fingerprint(arr,end),tuple(i for i,b in enumerate(bad) if b)))
            db.rollback()
    except (sqlite3.Error,OSError,ValueError):
        # Advisory prefetch only; owner will recompute.
        return result
    return result
