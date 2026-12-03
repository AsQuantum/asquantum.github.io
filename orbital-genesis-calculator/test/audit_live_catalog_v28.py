import sqlite3,time,random
from pathlib import Path
from contextlib import closing
from shared_catalog_v18 import Catalog
from canonical_catalog_v28_trial import CanonicalCatalog
from connected_enum_v28 import subsets
from graph_search_ranked_v5 import valid_order
from shared_catalog_v18 import unpack
from graph_search_v8 import score
import math
p=Path('search-exact.sqlite')
rng=random.Random(28)
with closing(sqlite3.connect(p.resolve().as_uri()+'?mode=ro',uri=True,timeout=5)) as src:
    src.execute('BEGIN')
    rows=src.execute("SELECT cid,COUNT(*),MIN(nextcost),MAX(c) FROM v18_sets GROUP BY cid HAVING COUNT(*) BETWEEN 10 AND 8000 AND MIN(nextcost)<1000000000 ORDER BY cid").fetchall()
    rng.shuffle(rows);checked=0
    for cid,n,cut,mx in rows[:12]:
        parent,phase,epoch=src.execute("SELECT parent,phase,epoch FROM v18_catalogs WHERE id=?",(cid,)).fetchone()
        oldrows=src.execute("SELECT * FROM v18_sets WHERE cid=?",(cid,)).fetchall()
        def scoring(parent,m,c,phase,epoch):
            if c<=0:return 0.
            if (m&~parent).bit_count()==1:return score(parent,m,c,phase)
            hit=src.execute("SELECT ratio FROM learned WHERE parent=? AND mask=? AND phase=? AND id<=? ORDER BY id DESC LIMIT 1",(parent,m,phase,epoch)).fetchone()
            return math.log(max(1e-12,hit[0]))/c if hit else 0.
        budget=int(cut)+min(30,max(1,int(mx)//4))
        outputs=[]
        for cls in (Catalog,CanonicalCatalog):
            with closing(sqlite3.connect(":memory:")) as d:
                cat=cls(d,scoring)
                d.execute("INSERT INTO v18_catalogs VALUES(?,?,?,?)",(cid,parent,phase,epoch))
                d.executemany("INSERT INTO v18_sets VALUES(?,?,?,?,?,?,?)",oldrows)
                t=time.perf_counter()
                while cat.grow(cid,parent,phase,epoch,budget,limit=512):pass
                elapsed=time.perf_counter()-t
                rs=d.execute("SELECT score,n,c,mask,purchase FROM v18_sets WHERE cid=? AND c<=? ORDER BY score DESC,n DESC,c DESC,mask DESC",(cid,budget)).fetchall()
                outputs.append([r[:4] for r in rs])
                for _,nn,c,m,p in rs[::max(1,len(rs)//20)]:
                    assert valid_order(parent,unpack(p))==(m,c)
                print('LIVE',cid,cls.__name__,'rows',len(rs),'expanded',cat.expanded,'seconds',elapsed,flush=True)
        assert outputs[0]==outputs[1]
        assert {r[3] for r in outputs[0]}=={m for m,c in subsets(parent,budget)}
        checked+=1
    print('LIVE MIXED CATALOG PASS',checked,flush=True)
