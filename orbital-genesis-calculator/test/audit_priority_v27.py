"""Replay the same actual blocking group in isolated fixture databases."""
from pathlib import Path
from contextlib import closing
import sqlite3,tempfile,shutil,time,types,pickle
import graph_search_v26_exact as v25
import graph_search_v27_exact as v26

def fixture(path):
    uri=Path("search-v26-exact.sqlite").resolve().as_uri()+"?mode=ro"
    with closing(sqlite3.connect(path,uri=True,timeout=10)) as d:
        d.execute("ATTACH DATABASE ? AS src",(uri,));d.execute("BEGIN")
        for name,sql in d.execute("SELECT name,sql FROM src.sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").fetchall():d.execute(sql)
        d.execute("INSERT INTO meta SELECT * FROM src.meta")
        d.execute("INSERT INTO work SELECT * FROM src.work WHERE kind=1 ORDER BY lb,id LIMIT 1")
        ident,data,cur,lb=d.execute("SELECT id,data,cur,lb FROM work").fetchone()
        gid=v25.unpack(cur);x=v25.unpack(data)
        for table,col in (("rr_groups","id"),("rr_events","gid"),("rr_sets","gid"),("v15_group_bounds","gid"),("v18_links","gid"),("v26_event_bounds","gid")):
            d.execute(f"INSERT OR IGNORE INTO {table} SELECT * FROM src.{table} WHERE {col}=?",(gid,))
        d.execute("INSERT INTO v18_catalogs SELECT * FROM src.v18_catalogs WHERE id IN (SELECT cid FROM v18_links)")
        for cid, in d.execute("SELECT id FROM v18_catalogs").fetchall():
            d.execute("INSERT INTO v18_sets SELECT * FROM src.v18_sets WHERE cid=?",(cid,))
        # Reuse the exact seen table so the candidate deduplication cost
        # matches the real run. The test only expands one group, no physics.
        d.execute("INSERT INTO seen SELECT * FROM src.seen")
        for name,sql in d.execute("SELECT name,sql FROM src.sqlite_master WHERE type='index' AND sql IS NOT NULL").fetchall():d.execute(sql)
        d.commit();d.execute("DETACH DATABASE src")
        print("FIXTURE",gid,lb,"size MiB",path.stat().st_size/2**20,flush=True)
        return gid,lb

def bench(cls,path,cache,gid,n):
    a=types.SimpleNamespace(db=str(path),cache_db=str(cache),workers=2,watermark=2048,batch=32,write_batch=32,seconds=0.,entry_mode="current",manual_challenge=False,no_jump=False,max_rounds=0,cache_size=128,warm_migration=0,warm_seconds=0.,migration_batch=128)
    with closing(sqlite3.connect(path,timeout=10)) as d:
        s=cls(a,d)
        s.cert_lb=d.execute("SELECT min(lb) FROM work").fetchone()[0]
        try:
            def done():
                return d.execute("SELECT COUNT(*) FROM rr_events WHERE gid=? AND done=1",(gid,)).fetchone()[0]
            def ranks_count():return s.stats["排名复用"]
            start=done();k=ranks_count();t=time.perf_counter();iterations=0
            while ranks_count()-k<n:
                q=next(((i,p,data) for i,p,data,raw in d.execute("SELECT id,p,data,cur FROM work WHERE kind=1") if v25.unpack(raw)==gid),None)
                if q is None:break
                ident,p,data=q;x=v25.unpack(data)
                s.remove(ident);s.expand(x,p,1,gid);iterations+=1
                if iterations>n*2:raise RuntimeError("No rank progress")
            s.checkpoint()
            elapsed=time.perf_counter()-t
            cert=d.execute("SELECT lb FROM v15_group_bounds WHERE gid=?",(gid,)).fetchone()
            print(cls.__module__,"ranks",ranks_count()-k,"batches",iterations,"completed",done()-start,"group lb",cert[0] if cert else s.best,"children",d.execute("SELECT count(*) FROM work WHERE kind=0").fetchone()[0],"time",elapsed,flush=True)
            if cls is v26.Search:
                print("tail stats",[(k,v) for k,v in s.stats.items() if k.startswith("V27")],flush=True)
            assert d.execute("PRAGMA quick_check").fetchone()[0]=="ok"
            return ranks_count()-k,done()-start,cert
        finally:s.prod.close()

def main():
    with tempfile.TemporaryDirectory(prefix="solver-v27-priority-") as t:
        t=Path(t);orig=t/"original.sqlite"
        gid,lb=fixture(orig)
        for cls,nm in ((v25.Search,"old"),(v26.Search,"new")):
            p=t/(nm+".sqlite");shutil.copyfile(orig,p)
            bench(cls,p,t/(nm+"-cache.sqlite"),gid,4096)
        print("PRIORITY PASS",flush=True)
if __name__=="__main__":main()
