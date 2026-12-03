"""Same-start V42 vs V44/45 comparisons; scratch clones only."""
import os,sys,sqlite3,shutil,subprocess,pickle
from pathlib import Path
root=Path(__file__).parent.resolve();source=root/'bench-v42';d=root/'bench-v44';d.mkdir(exist_ok=True)
q0=source/'v42.sqlite';c0=source/'v42-cache.sqlite'
with sqlite3.connect(q0.as_uri()+'?mode=ro',uri=True) as c:
 start=c.execute("SELECT MIN(lb),COUNT(*) FROM work").fetchone()
 stats=pickle.loads(c.execute("SELECT v FROM meta WHERE k='stats'").fetchone()[0])
print('BASE',start,flush=True)
labels=sys.argv[1:] or ['v42','v44']
for label in labels:
 entry=f'run_8441_{label}.py'
 q=d/(label+'.sqlite');cache=d/(label+'-cache.sqlite')
 if q.exists() or cache.exists():raise FileExistsError(label)
 shutil.copy2(q0,q);shutil.copy2(c0,cache)
 env=dict(os.environ,PYTHONUTF8='1',PYTHONUNBUFFERED='1',SOLVER_BOUND_THREADS='8',SOLVER_PROOF_NORMAL_CAP='1000000',SOLVER_VERIFY_BATCH='1',SOLVER_PERF_SECONDS='10',SOLVER_SPEND_PARTS='2')
 out=d/(label+'.out')
 print('BEGIN',label,flush=True)
 with out.open('w',encoding='utf8') as f:
  res=subprocess.run([sys.executable,'-u',str(root/entry),'--workers','8','--seconds','75','--log-seconds','5','--db',str(q),'--cache-db',str(cache)],cwd=root/'verified8441',env=env,stdout=f,stderr=subprocess.STDOUT)
 print(out.read_text(encoding='utf8')[-2300:],flush=True)
 if res.returncode:raise RuntimeError((label,res.returncode))
 with sqlite3.connect(q.as_uri()+'?mode=ro',uri=True) as c:
  end=c.execute('SELECT MIN(lb),COUNT(*) FROM work').fetchone()
  st=pickle.loads(c.execute("SELECT v FROM meta WHERE k='stats'").fetchone()[0])
  delta={k:v-stats.get(k,0) for k,v in st.items() if isinstance(v,(int,float)) and (k.startswith(('V38','V40','V41','V42','V44','V45')) or k in ('状态','组合','入队','精确去重','松弛状态剪枝','松弛奖励剪枝'))}
  print('RESULT',label,end,'advance',end[0]-start[0],delta,flush=True)
