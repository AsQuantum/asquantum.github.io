"""Equal scratch checkpoints for worker count comparison; no live writes."""
import sys,os,shutil,subprocess,sqlite3,time
from pathlib import Path
from contextlib import closing
root=Path(__file__).resolve().parent
model=root/"verified8441"; scratch=model/"perf-test-scratch"
for workers in (2,6):
    q=scratch/f"workers-{workers}.sqlite"; c=scratch/f"cache-{workers}.sqlite"
    for a,b in ((scratch/"seed.sqlite",q),(scratch/"cache.sqlite",c)):
        with closing(sqlite3.connect(a)) as src,closing(sqlite3.connect(b)) as dst:src.backup(dst)
    env={**os.environ,"SOLVER_PERF_SECONDS":"10","SOLVER_BOUND_THREADS":"4","PYTHONUTF8":"1","PYTHONIOENCODING":"utf-8"}
    cmd=[sys.executable,"-u",str(root/"run_8441_perf.py"),"--db",str(q),"--cache-db",str(c),"--workers",str(workers),"--seconds","26","--log-seconds","10"]
    print("WORKERS",workers,flush=True)
    r=subprocess.run(cmd,cwd=model,env=env,capture_output=True,encoding="utf-8",errors="replace")
    print(r.stdout,flush=True)
    if r.returncode:print(r.stderr,flush=True);raise SystemExit(r.returncode)
    with closing(sqlite3.connect(q)) as db:
        assert db.execute("pragma quick_check").fetchone()[0]=="ok"
        assert db.execute("select count(*) from work where kind=1").fetchone()==db.execute("select count(*) from rr_groups").fetchone()
        print("INTEGRITY PASS",workers,db.execute("select min(lb),count(*) from work").fetchone(),flush=True)
