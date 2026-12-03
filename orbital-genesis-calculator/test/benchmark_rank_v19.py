import sqlite3,pickle,time,random,zlib,math
from pathlib import Path
import numpy as np
from rank_seek_v19 import old_rank,rank
rng=random.Random(19)
with sqlite3.connect(Path('search-v18-exact.sqlite').resolve().as_uri()+'?mode=ro',uri=True,timeout=5) as d:
 d.execute('BEGIN')
 tasks=[]
 groups=d.execute("SELECT l.cid,g.id,g.events,g.maxbudget FROM v18_links l JOIN rr_groups g ON g.id=l.gid ORDER BY g.id LIMIT 120").fetchall()
 for cid,gid,raw,cap in groups:
  a=np.frombuffer(zlib.decompress(raw),dtype='<f8').reshape(-1,6)
  rows=d.execute('SELECT i,last FROM rr_events WHERE gid=? AND last IS NOT NULL AND done=0',(gid,)).fetchall()
  if len(rows)>100:rows=rng.sample(rows,100)
  for i,last in rows:
   t=pickle.loads(last)
   if t[0]==0:tasks.append((cid,min(cap,math.floor(a[i,0])),t))
 print('tasks',len(tasks),flush=True)
 if len(tasks)>6000:tasks=rng.sample(tasks,6000)
 t=time.perf_counter();ref=[old_rank(d,*v) for v in tasks];old=time.perf_counter()-t
 t=time.perf_counter();got=[rank(d,*v) for v in tasks];new=time.perf_counter()-t
 # The returned purchase bytes must agree as well.
 assert ref==got
 print('PASS',len(tasks),'old',old,'new',new,'speedup',old/max(new,1e-9),flush=True)
 # Reverse order and repeat with warmed DB.
 t=time.perf_counter();got=[rank(d,*v) for v in reversed(tasks)];new=time.perf_counter()-t
 t=time.perf_counter();ref=[old_rank(d,*v) for v in reversed(tasks)];old=time.perf_counter()-t
 assert ref==got
 print('WARM',old,new,old/max(new,1e-9),flush=True)
 d.commit()
