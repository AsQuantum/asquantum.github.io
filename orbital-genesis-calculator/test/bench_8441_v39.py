"""Same-start sequential V37/V38/V39 benchmark using scratch copies only."""
import os,sys,sqlite3,shutil,subprocess,pickle
from pathlib import Path
root=Path(__file__).parent.resolve();source=root/'bench-v33';d=root/'bench-v39';d.mkdir(exist_ok=True)
q0=source/'v37.sqlite';c0=source/'v37-cache.sqlite'
with sqlite3.connect(q0.as_uri()+'?mode=ro',uri=True) as c:
 start=c.execute("SELECT MIN(lb),COUNT(*) FROM work").fetchone()
 stats=pickle.loads(c.execute("SELECT v FROM meta WHERE k='stats'").fetchone()[0])
print('BASE',start,flush=True)
for label,entry,parts in [('v37','run_8441_v37.py',4),('v38','run_8441_v38.py',4),('v39','run_8441_v39.py',4)]:
 q=d/(label+'.sqlite');cache=d/(label+'-cache.sqlite')
 if q.exists() or cache.exists():raise FileExistsError(label)
 shutil.copy2(q0,q);shutil.copy2(c0,cache)
 env=dict(os.environ,PYTHONUTF8='1',PYTHONUNBUFFERED='1',SOLVER_BOUND_THREADS='8',SOLVER_PROOF_NORMAL_CAP='1000000',SOLVER_VERIFY_BATCH='1',SOLVER_PERF_SECONDS='10',SOLVER_SPEND_PARTS=str(parts))
 out=d/(label+'.out')
 print('BEGIN',label,flush=True)
 with out.open('w',encoding='utf8') as f:
  res=subprocess.run([sys.executable,'-u',str(root/entry),'--workers','8','--seconds','75','--log-seconds','5','--db',str(q),'--cache-db',str(cache)],cwd=root/'verified8441',env=env,stdout=f,stderr=subprocess.STDOUT)
 print(out.read_text(encoding='utf8')[-2300:],flush=True)
 if res.returncode:raise RuntimeError((label,res.returncode))
 with sqlite3.connect(q.as_uri()+'?mode=ro',uri=True) as c:
  end=c.execute('SELECT MIN(lb),COUNT(*) FROM work').fetchone()
  st=pickle.loads(c.execute("SELECT v FROM meta WHERE k='stats'").fetchone()[0])
  delta={k:v-stats.get(k,0) for k,v in st.items() if isinstance(v,(int,float)) and (k.startswith(('V38','V39')) or k in ('状态','组合','入队','精确去重','松弛状态剪枝','松弛奖励剪枝'))}
  print('RESULT',label,end,'advance',end[0]-start[0],delta,flush=True)
