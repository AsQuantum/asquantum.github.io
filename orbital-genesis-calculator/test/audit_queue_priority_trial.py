"""Equal starting checkpoint, separate scratch cache, no live writes."""
from pathlib import Path
import sqlite3,pickle,tempfile,subprocess,sys,os,shutil,time
from audit_scheduler_v31 import fixture
from contextlib import closing
def snapshot(q):
 with closing(sqlite3.connect(q)) as d:
  st=pickle.loads(d.execute("select v from meta where k='stats'").fetchone()[0])
  return (d.execute("select min(lb),count(*) from work").fetchone(),st)
with tempfile.TemporaryDirectory(prefix="priority-trial-") as tmp:
 p=Path(tmp);seed=p/"seed.sqlite";fixture(seed)
 initial,stats=snapshot(seed)
 for name,script in (("fixed","graph_search_v31_exact.py"),("proof","run_proof_first_trial.py")):
  q=p/(name+".sqlite");shutil.copy2(seed,q)
  cache=p/(name+"-cache.sqlite")
  t=time.perf_counter()
  r=subprocess.run([sys.executable,"-u",script,"--db",str(q),"--cache-db",str(cache),"--workers","2","--watermark","128","--batch","8","--seconds","25","--log-seconds","10"],capture_output=True,text=True,encoding="utf-8",errors="replace",env={**os.environ,"PYTHONUTF8":"1"})
  if r.returncode:print(r.stderr,flush=True);raise SystemExit(r.returncode)
  (lb,n),st=snapshot(q)
  with closing(sqlite3.connect(q)) as d:
   assert d.execute("pragma quick_check").fetchone()[0]=="ok"
   assert not d.execute("SELECT 1 FROM rr_events WHERE gid NOT IN (SELECT id FROM rr_groups) LIMIT 1").fetchone()
   assert d.execute("select count(*) from work where kind=1").fetchone()==d.execute("select count(*) from rr_groups").fetchone()
  print(name,"lb",round(lb,6),"delta",round(lb-initial[0],6),"queue",n,"elapsed",round(time.perf_counter()-t,2),"comb",st["轮询组合"]-stats["轮询组合"],"sim",st["并发完成"]-stats["并发完成"],flush=True)
  for suffix in ("json","txt"):
   out=Path("best-route-v31-"+name+"."+suffix)
   if out.exists():out.unlink()
