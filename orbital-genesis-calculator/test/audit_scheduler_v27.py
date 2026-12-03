"""Isolated small fixture from real V24 queue; no writes to production files."""
from pathlib import Path
from contextlib import closing
import sqlite3,tempfile,subprocess,sys,pickle,time,os
import graph_search_v27_exact as v

def fixture(path):
    uri=Path("search-v26-exact.sqlite").resolve().as_uri()+"?mode=ro"
    with closing(sqlite3.connect(path,uri=True,timeout=10)) as dst:
        dst.execute("ATTACH DATABASE ? AS src",(uri,))
        dst.execute("BEGIN")
        for name,sql in dst.execute("SELECT name,sql FROM src.sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").fetchall():
            dst.execute(sql)
        dst.execute("INSERT INTO meta SELECT * FROM src.meta")
        # 96 minimum-bound groups and 32 real pending states.
        dst.execute("INSERT INTO work SELECT * FROM src.work WHERE kind=1 ORDER BY lb,id LIMIT 96")
        dst.execute("INSERT INTO work SELECT * FROM src.work WHERE kind=0 ORDER BY lb,id LIMIT 32")
        rows=dst.execute("SELECT kind,data,cur FROM work").fetchall()
        obj=v.Search.__new__(v.Search);obj.max_rounds=0
        for kind,data,cur in rows:
            x=v.unpack(data)
            k=obj.statekey(x)
            dst.execute("INSERT OR IGNORE INTO seen SELECT * FROM src.seen WHERE k=?",(k,))
            if kind!=1:continue
            gid=v.unpack(cur)
            for table,col in (("rr_groups","id"),("rr_events","gid"),("rr_sets","gid"),("v15_group_bounds","gid"),("v18_links","gid"),("v26_event_bounds","gid")):
                dst.execute(f"INSERT OR IGNORE INTO {table} SELECT * FROM src.{table} WHERE {col}=?",(gid,))
        dst.execute("INSERT INTO v18_catalogs SELECT * FROM src.v18_catalogs WHERE id IN (SELECT cid FROM v18_links)")
        for cid, in dst.execute("SELECT id FROM v18_catalogs").fetchall():
            dst.execute("INSERT INTO v18_sets SELECT * FROM src.v18_sets WHERE cid=?",(cid,))
        for name,sql in dst.execute("SELECT name,sql FROM src.sqlite_master WHERE type='index' AND sql IS NOT NULL").fetchall():
            dst.execute(sql)
        dst.execute("DELETE FROM sqlite_sequence")
        dst.execute("INSERT INTO sqlite_sequence SELECT * FROM src.sqlite_sequence")
        dst.commit()
        dst.execute("DETACH DATABASE src")
        print("FIXTURE",dst.execute("SELECT kind,count(*) FROM work GROUP BY kind").fetchall(),path.stat().st_size,flush=True)

def check(path):
    with closing(sqlite3.connect(path)) as d:
        assert d.execute("PRAGMA quick_check").fetchone()[0]=="ok"
        m={k:pickle.loads(x) for k,x in d.execute("SELECT k,v FROM meta WHERE k LIKE 'v25_%' OR k='stats'")}
        pending,lb=d.execute("SELECT count(*),min(lb) FROM work").fetchone()
        stale=d.execute("SELECT count(*) FROM work WHERE v25_fresh=0 AND id<=?",(m["v25_cutoff"],)).fetchone()[0]
        ids={v.unpack(x[0]) for x in d.execute("SELECT cur FROM work WHERE kind=1")}
        groups={x[0] for x in d.execute("SELECT id FROM rr_groups")}
        assert ids==groups,(len(ids),len(groups))
        assert not d.execute("SELECT 1 FROM rr_events WHERE gid NOT IN (SELECT id FROM rr_groups) LIMIT 1").fetchone()
        assert not d.execute("SELECT 1 FROM v26_event_bounds WHERE gid NOT IN (SELECT id FROM rr_groups) LIMIT 1").fetchone()
        st=m["stats"]
        print("V26 stats",[(k,v) for k,v in st.items() if k.startswith(("V26","V27"))],flush=True)
        print("CHECK",pending,lb,"stale",stale,"migrated",st["V25 migrated"],"pruned",st["V25 pruned"],"done",m.get("v25_migration_done"),flush=True)
        return st["V25 migrated"],stale,pending

def main():
    with tempfile.TemporaryDirectory(prefix="solver-v27-audit-") as t:
        q=Path(t)/"queue.sqlite";cache=Path(t)/"cache.sqlite"
        fixture(q)
        # Separate cache, logs/output are tagged and removed below.
        for run in (1,2):
            args=[sys.executable,"-u","graph_search_v27_exact.py","--db",str(q),"--cache-db",str(cache),"--workers","2","--watermark","128","--batch","8","--warm-migration","16","--seconds","8"]
            p=subprocess.run(args,capture_output=True,text=True,encoding="utf-8",errors="replace",env={**os.environ,"PYTHONUTF8":"1"})
            print("RUN",run,p.returncode,flush=True)
            for line in p.stdout.splitlines():
                if ("V27" in line or "V26" in line or "V25" in line) and len(line)<300:print(line,flush=True)
            if p.returncode:print(p.stderr,flush=True);raise RuntimeError("scheduler smoke failed")
            result=check(q)
            if run==1:first=result
            else:assert result[0]>=first[0] and result[1]<=first[1]
        assert result[0]>=first[0]
        with closing(sqlite3.connect(q)) as d:
            st=pickle.loads(d.execute("SELECT v FROM meta WHERE k='stats'").fetchone()[0])
            assert st["V26 priority batches"]>0 and st["V26 rank rows"]>0
        print("RESUME AND PRIORITY PASS",flush=True)
    # Test output uses --db basename queue. Remove only newly created named test files.
    for name in ("best-route-v27-queue.json","best-route-v27-queue.txt"):
        p=Path(name)
        if p.exists():p.unlink()
if __name__=="__main__":main()
