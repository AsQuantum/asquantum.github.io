"""Sequential, identical start, scratch databases only."""
from pathlib import Path
import os,subprocess,sys,shutil,sqlite3,pickle,re,statistics
root=Path(__file__).parent.resolve()
d=root/'bench-v33';d.mkdir(exist_ok=True);base=root/'bench-v32'
with sqlite3.connect((base/'base.sqlite').as_uri()+'?mode=ro',uri=True) as c:
 bs=pickle.loads(c.execute("SELECT v FROM meta WHERE k='stats'").fetchone()[0])
 initial=c.execute('SELECT MIN(lb),COUNT(*) FROM work').fetchone()
print('BASE',initial,flush=True)
for label,runner,eb in [('v32','run_8441_v32.py',0),('v33-tail','run_8441_v33.py',0),('v33-multi','run_8441_v33.py',1)]:
 q=d/(label+'.sqlite');cache=d/(label+'-cache.sqlite')
 if q.exists() or cache.exists():raise FileExistsError(label)
 shutil.copy2(base/'base.sqlite',q);shutil.copy2(base/'cache-base.sqlite',cache)
 env=dict(os.environ,PYTHONUTF8='1',PYTHONUNBUFFERED='1',SOLVER_BOUND_THREADS='8',SOLVER_PERF_SECONDS='10',SOLVER_VERIFY_BATCH='1',SOLVER_V33_EVENT_BATCH=str(eb))
 print('BEGIN',label,flush=True)
 out=d/(label+'.out')
 with out.open('w',encoding='utf8') as f:
  result=subprocess.run([sys.executable,'-u',str(root/runner),'--workers','8','--seconds','60','--log-seconds','5','--db',str(q),'--cache-db',str(cache)],cwd=root/'verified8441',env=env,stdout=f,stderr=subprocess.STDOUT)
 text=out.read_text(encoding='utf8');print(text[-3500:],flush=True)
 if result.returncode:raise RuntimeError(f'{label}: {result.returncode}')
 with sqlite3.connect(q) as c:
  w=c.execute('SELECT MIN(lb),COUNT(*) FROM work').fetchone()
  st=pickle.loads(c.execute("SELECT v FROM meta WHERE k='stats'").fetchone()[0])
  rates=[int(i) for i in re.findall(r'模拟 (\d+)/s',text)][2:]
  print('RESULT',label,w,'states',st['状态']-bs['状态'],'combos',st['组合']-bs['组合'],'median',statistics.median(rates) if rates else None,'v33',[(k,v) for k,v in st.items() if k.startswith('V33')],flush=True)
