"""Read-only exact rank-batch equivalence on live catalog."""
import sqlite3,random,time
from pathlib import Path
from contextlib import closing
from rank_seek_v19 import rank
from rank_batch_v26 import ranks
rng=random.Random(26)
with closing(sqlite3.connect(Path("search-v25-exact.sqlite").resolve().as_uri()+"?mode=ro",uri=True,timeout=5)) as d:
    d.execute("BEGIN")
    cs=d.execute("SELECT cid,MAX(c) FROM v18_sets GROUP BY cid ORDER BY cid LIMIT 80").fetchall()
    cases=[]
    for _ in range(160):
        cid,mx=rng.choice(cs);b=rng.randrange(mx+1)
        last=None
        if rng.random()<.8:
            seq=ranks(d,cid,b,None,rng.randint(1,100))
            if seq:last=tuple(seq[-1][:4])
        cases.append((cid,b,last,rng.randint(1,48)))
    t=time.perf_counter();ref=[]
    for cid,b,last,n in cases:
        a=[]
        for _ in range(n):
            r=rank(d,cid,b,last)
            if r is None:break
            a.append(r);last=r[:4]
        ref.append(a)
    dt=time.perf_counter()-t;t=time.perf_counter()
    got=[ranks(d,*z) for z in cases];bt=time.perf_counter()-t
    assert got==ref
    print("RANK PASS",len(cases),sum(map(len,got)),"old",dt,"batch",bt,"speedup",dt/max(bt,1e-9),flush=True)
