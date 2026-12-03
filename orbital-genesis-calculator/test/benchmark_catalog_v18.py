import sqlite3,time,random,pickle
from shared_catalog_v18 import Catalog
from graph_search_v8 import RoundSearch,score
import graph_search_ranked_v5 as g
class Old:
    grow_one=RoundSearch.grow_one
    next_rank=RoundSearch.next_rank
    def __init__(self):
        self.db=sqlite3.connect(':memory:')
        self.db.executescript("""
        CREATE TABLE rr_sets(gid INTEGER NOT NULL,mask INTEGER NOT NULL,c INTEGER NOT NULL,n INTEGER NOT NULL,score REAL NOT NULL,purchase BLOB NOT NULL,expanded INTEGER NOT NULL DEFAULT 0,eligible INTEGER NOT NULL,PRIMARY KEY(gid,mask)) WITHOUT ROWID;
        CREATE INDEX old_expand ON rr_sets(gid,expanded,c,mask);
        CREATE INDEX old_rank ON rr_sets(gid,eligible,score DESC,n DESC,c DESC,mask DESC);
        """)
        self.stats={"缓存组合":0,"展开组合":0}
    def combo_score(self,p,m,c,ph,e):return score(p,m,c,ph)
    def eligible(self,m,kind):return 1
def main():
    rng=random.Random(18);p=541097985;ph=1;bs=[rng.randint(20,100) for _ in range(40)]
    old=Old();t=time.perf_counter()
    for gid,b in enumerate(bs,1):
        old.db.execute("INSERT INTO rr_sets(gid,mask,c,n,score,purchase,eligible) VALUES(?,?,0,0,0,?,1)",(gid,p,pickle.dumps((),protocol=5)))
        while old.grow_one(gid,p,ph,b,b,1,0):pass
    elapsed=time.perf_counter()-t;nr=old.db.execute("SELECT COUNT(*) FROM rr_sets").fetchone()[0]
    d=sqlite3.connect(':memory:');cat=Catalog(d,old.combo_score);t=time.perf_counter()
    for b in bs:
        cid=cat.get(p,ph,0)
        while cat.grow(cid,p,ph,0,b):pass
    newer=time.perf_counter()-t;nn=d.execute("SELECT COUNT(*) FROM v18_sets").fetchone()[0]
    for gid,b in enumerate(bs,1):
        x=old.db.execute("SELECT score,n,c,mask FROM rr_sets WHERE gid=? AND c<=? ORDER BY score DESC,n DESC,c DESC,mask DESC",(gid,b)).fetchall()
        y=d.execute("SELECT score,n,c,mask FROM v18_sets WHERE cid=? AND c<=? ORDER BY score DESC,n DESC,c DESC,mask DESC",(cid,b)).fetchall()
        assert x==y
    print('OLD ACTUAL SQL',nr,elapsed,'SHARED SQL',nn,newer,'speedup',elapsed/newer,flush=True)
if __name__=='__main__':main()
