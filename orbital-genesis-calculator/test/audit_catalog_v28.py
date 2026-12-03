"""Compare old/canonical/mixed incremental catalogs in isolated in-memory SQLite."""
import sqlite3,time,random
from contextlib import closing
from shared_catalog_v18 import Catalog,unpack
from canonical_catalog_v28_trial import CanonicalCatalog,canonical_front
from connected_enum_v28 import subsets
import graph_search_ranked_v5 as g

def score(parent,m,c,phase,epoch):return (m.bit_count()%3)*.1
def run(parent,budgets,mode):
    with closing(sqlite3.connect(":memory:")) as d:
        old=Catalog(d,score);new=CanonicalCatalog(d,score)
        cid=old.get(parent,0,0)
        ts=[];out=[]
        for j,b in enumerate(budgets):
            cat=old if mode=="old" or (mode=="mixed" and j<2) else new
            t=time.perf_counter()
            while cat.grow(cid,parent,0,0,b,limit=512):pass
            ts.append(time.perf_counter()-t)
            rows=d.execute("SELECT score,n,c,mask,purchase FROM v18_sets WHERE cid=? AND c<=? ORDER BY score DESC,n DESC,c DESC,mask DESC",(cid,b)).fetchall()
            out.append([r[:4] for r in rows])
            assert len(rows)==len(set(r[3] for r in rows))
            for _,n,c,m,p in rows:
                assert n==len(unpack(p))
            # Verify known purchases are a legal connected path on real graph.
            for _,n,c,m,p in rows[::max(1,len(rows)//20)]:
                path=unpack(p);mm,cc=g.valid_order(parent,path);assert (mm,cc)==(m,c)
        return out,ts,old.expanded+new.expanded

rng=random.Random(28)
for k in range(12):
    parent=0
    for _ in range(rng.randrange(8)):
        f=g.available(parent);parent|=1<<rng.choice([i for i in range(37) if f>>i&1])
    budgets=(10,20,40,80)
    a,_,_=run(parent,budgets,"old")
    for mode in ("new","mixed"):
        b,_,_=run(parent,budgets,mode);assert a==b
    for budget,rows in zip(budgets,a):
        assert {z[3] for z in rows}=={m for m,c in subsets(parent,budget)}
print("INCREMENTAL + MIXED CATALOG EQUIVALENCE 12 CASES PASS",flush=True)
for mode in ("old","new","mixed"):
    canonical_front.cache_clear()
    rows,times,exp=run(0,(40,80,120,200,300,500),mode)
    if mode=="old":ref=rows
    else:assert rows==ref
    print(mode,"counts",[len(a) for a in rows],"times",[round(t,4) for t in times],"total",sum(times),"expanded",exp,flush=True)
