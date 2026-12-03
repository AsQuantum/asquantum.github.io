"""Read-only benchmark of old queue keys; no mutation of live DB."""
from pathlib import Path
import sqlite3,time,random
from batch_seen_v32_trial import prefetch
from contextlib import closing
p=Path("search-exact.sqlite").resolve()
with closing(sqlite3.connect(p.as_uri()+"?mode=ro",uri=True,timeout=5)) as db:
    db.execute("BEGIN")
    rows=db.execute("SELECT k,t FROM seen LIMIT 24000").fetchall()
    assert len(rows)>1000
    rng=random.Random(32)
    # Existing keys mixed with unseen keys and repeated keys.
    keys=[k for k,t in rows]
    cases=[]
    for i in range(48000):
        k=keys[rng.randrange(len(keys))]
        cases.append(k if i%5 else k+b"unseen")
    def scalar():
        a=[]
        for k in cases:
            r=db.execute("SELECT t FROM seen WHERE k=?",(k,)).fetchone()
            a.append(r[0] if r else None)
        return a
    t=time.perf_counter();ref=scalar();old=time.perf_counter()-t
    for n in (8,32,128,256):
        t=time.perf_counter();a=[]
        for i in range(0,len(cases),n):
            ks=cases[i:i+n];m=prefetch(db,ks,{})
            a.extend(m[k] for k in ks)
        sec=time.perf_counter()-t
        assert a==ref
        print("batch",n,"seconds",round(sec,4),"speedup",round(old/sec,2),flush=True)
    print("scalar",round(old,4),"lookups",len(cases),flush=True)
# Verify sequential writes for same-key candidates in one batch.
with closing(sqlite3.connect(":memory:")) as db:
    db.execute("CREATE TABLE seen(k BLOB PRIMARY KEY,t REAL NOT NULL) WITHOUT ROWID")
    db.execute("INSERT INTO seen VALUES(?,?)",(b"a",10.))
    events=[(b"a",11.),(b"a",9.),(b"a",9.),(b"b",5.),(b"b",6.),(b"b",4.)]
    m=prefetch(db,[k for k,t in events],{})
    seen=[]
    for k,t in events:
        old=m[k];dup=old is not None and old<=t;seen.append(dup)
        if not dup:
            db.execute("INSERT INTO seen VALUES(?,?) ON CONFLICT(k) DO UPDATE SET t=excluded.t",(k,t));m[k]=t
    assert seen==[True,False,True,False,True,False]
print("batch semantics PASS",flush=True)
