"""Offline cache/queue maintenance. No changes to active search or model signatures."""
import argparse,sqlite3,msvcrt,pickle,re,shutil
from pathlib import Path
from contextlib import ExitStack,closing
ROOT=Path(__file__).resolve().parent
GIB=2**30
def sizes(db):
    page=db.execute("PRAGMA page_size").fetchone()[0]
    pages=db.execute("PRAGMA page_count").fetchone()[0]
    free=db.execute("PRAGMA freelist_count").fetchone()[0]
    return page*pages,page*(pages-free)
def trim_cache(path,cap,target,apply):
    if not path.exists():return
    uri=path.resolve().as_uri()+("?mode=rw" if apply else "?mode=ro")
    with closing(sqlite3.connect(uri,uri=True,timeout=5)) as db:
        physical,used=sizes(db)
        print(f"Production cache: {physical/GIB:.2f} GiB allocated, {used/GIB:.2f} GiB used",flush=True)
        if physical<=cap:return
        if not apply:
            print("Would evict oldest production curves and compact cache");return
        db.execute("PRAGMA wal_checkpoint(TRUNCATE)")
        while used>target:
            keys=db.execute("SELECT k FROM curves ORDER BY updated,k LIMIT 4096").fetchall()
            if not keys:break
            with db:
                for table in ("segments","aliases","landmarks","curves"):
                    db.executemany("DELETE FROM "+table+" WHERE k=?",keys)
            physical,used=sizes(db)
            print(f"Cache eviction: {len(keys)} curves, {used/GIB:.2f} GiB used",flush=True)
            db.execute("PRAGMA wal_checkpoint(TRUNCATE)")
        if physical>cap and used<physical and shutil.disk_usage(path.parent).free>2*physical:
            db.execute("VACUUM")
            db.execute("PRAGMA wal_checkpoint(TRUNCATE)")
        physical,used=sizes(db)
        print(f"Cache after maintenance: {physical/GIB:.2f} GiB allocated, {used/GIB:.2f} GiB used",flush=True)
def complete(path,version):
    with closing(sqlite3.connect(path.resolve().as_uri()+"?mode=ro",uri=True,timeout=5)) as d:
        row=d.execute("SELECT v FROM meta WHERE k=?",(f"v{version}_migration_done",)).fetchone()
        # Lazy migration keeps all old certificates valid, including when
        # stopped before the final migration flag. V25+ may be valid
        # with a pending refinement cursor.
        if version>=25:
            sig=d.execute("SELECT v FROM meta WHERE k=?",(f"v{version}_signature",)).fetchone()
            base=d.execute("SELECT v FROM meta WHERE k='v24_migration_done'").fetchone()
            valid=bool(sig and pickle.loads(sig[0]) and base and pickle.loads(base[0]))
        else:valid=bool(row and pickle.loads(row[0]))
        return valid and d.execute("PRAGMA quick_check").fetchone()[0]=="ok"
def main():
    p=argparse.ArgumentParser()
    p.add_argument("--apply",action="store_true")
    p.add_argument("--cache-cap-gib",type=float,default=16)
    p.add_argument("--cache-target-gib",type=float,default=12)
    a=p.parse_args()
    if not 0<a.cache_target_gib<a.cache_cap_gib:p.error("require 0 < target < cap")
    with ExitStack() as stack:
        # Lock every existing queue; if any is active do not touch cache or DBs.
        for q in sorted(ROOT.glob("search-*.sqlite")):
            f=stack.enter_context(open(str(q)+".lock","a+b"))
            if f.tell()==0:f.write(b"0");f.flush()
            f.seek(0)
            try:msvcrt.locking(f.fileno(),msvcrt.LK_NBLCK,1)
            except OSError:
                print("Storage maintenance skipped: active queue",q.name,flush=True);return
        versions=[]
        for q in ROOT.glob("search-v*-exact.sqlite"):
            m=re.fullmatch(r"search-v(\d+)-exact\.sqlite",q.name)
            if m and int(m[1])>=16:versions.append((int(m[1]),q))
        stable=ROOT/"search-exact.sqlite"
        if stable.exists():
            with closing(sqlite3.connect(stable.resolve().as_uri()+"?mode=ro",uri=True,timeout=5)) as d:
                rev=d.execute("SELECT v FROM meta WHERE k='solver_revision'").fetchone()
            if rev and int(pickle.loads(rev[0]))>=27:
                versions.append((int(pickle.loads(rev[0])),stable))
        versions.sort(key=lambda item:(item[0],item[1].name=="search-exact.sqlite"))
        freed=0
        if len(versions)>=3:
            latest,backup=versions[-1],versions[-2]
            if complete(latest[1],latest[0]) and complete(backup[1],backup[0]):
                for n,q in versions[:-2]:
                    if q.name=="search-exact.sqlite":continue
                    for f in (q,Path(str(q)+"-wal"),Path(str(q)+"-shm")):
                        if not f.exists():continue
                        size=f.stat().st_size
                        print(("Removing" if a.apply else "Would remove"),f.name,flush=True)
                        if a.apply:f.unlink()
                        freed+=size
        print(f"Old queue space: {freed/GIB:.2f} GiB",flush=True)
        trim_cache(ROOT/"production-cache-v8.sqlite",a.cache_cap_gib*GIB,a.cache_target_gib*GIB,a.apply)
if __name__=="__main__":main()
