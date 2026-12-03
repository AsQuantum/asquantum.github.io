from pathlib import Path
import shutil,sqlite3,os,subprocess,sys,pickle
root=Path(__file__).resolve().parent
p=root/'verified8441';d=root/'bench-v32';d.mkdir(exist_ok=True)
for source,target in [(p/'search-8441.sqlite',d/'base.sqlite'),(p/'production-cache-v8.sqlite',d/'cache-base.sqlite')]:
 if not target.exists():
  with sqlite3.connect(source.as_uri()+'?mode=ro',uri=True) as a,sqlite3.connect(target) as b:a.backup(b)
print('Snapshot ready',flush=True)
for label,runner,workers,threads,priority in [('opt6t8-fixed','run_8441_v32.py',6,8,0),('opt4t12','run_8441_v32.py',4,12,0),('opt8t8','run_8441_v32.py',8,8,0),('proof6t8','run_8441_v32.py',6,8,1)]:
 q=d/(label+'.sqlite');c=d/(label+'-cache.sqlite')
 if q.exists():raise RuntimeError('Refusing overwrite '+str(q))
 shutil.copy2(d/'base.sqlite',q);shutil.copy2(d/'cache-base.sqlite',c)
 env=dict(os.environ,PYTHONUTF8='1',PYTHONUNBUFFERED='1',SOLVER_BOUND_THREADS=str(threads),SOLVER_PERF_SECONDS='10',SOLVER_PROOF_PRIORITY=str(priority),SOLVER_VERIFY_BATCH='1')
 print('BEGIN',label,flush=True)
 with (d/(label+'.out')).open('w',encoding='utf8') as out:
  r=subprocess.run([sys.executable,'-u',str(root/runner),'--db',str(q),'--cache-db',str(c),'--workers',str(workers),'--seconds','45','--log-seconds','5'],cwd=p,env=env,stdout=out,stderr=subprocess.STDOUT)
 print('END',label,r.returncode,flush=True)
 print((d/(label+'.out')).read_text(encoding='utf8')[-4200:],flush=True)
 if r.returncode:break
 with sqlite3.connect(q) as conn:
  print('RESULT',label,conn.execute('SELECT MIN(lb),COUNT(*) FROM work').fetchone(),flush=True)
  print('V32 counters',[(k,v) for k,v in pickle.loads(conn.execute("SELECT v FROM meta WHERE k='stats'").fetchone()[0]).items() if k.startswith('V32')],flush=True)
