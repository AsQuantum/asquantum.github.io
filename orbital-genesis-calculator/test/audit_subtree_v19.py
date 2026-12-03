import sqlite3,pickle,zlib,random,time,math
from pathlib import Path
import numpy as np
import graph_search_ranked_v5 as g
from subtree_bound_v19 import Bound,cost
from conditional_v17 import Conditional
from solve_event_v5 import sim
rng=random.Random(19)
b=Bound();cond=Conditional(b.r);tasks=[]
p=Path('search-v18-exact.sqlite').resolve()
with sqlite3.connect(p.as_uri()+'?mode=ro',uri=True,timeout=5) as db:
 db.execute('BEGIN')
 T,h=pickle.loads(db.execute("select v from meta where k='record'").fetchone()[0])
 rows=db.execute('select data,cur,lb from work where kind=1 order by lb,id limit 120').fetchall()
 for raw,cur,lb in rows:
  x=pickle.loads(raw);gid=pickle.loads(cur)
  r=db.execute('select events,endpos,maxbudget from rr_groups where id=?',(gid,)).fetchone()
  if not r:continue
  a=np.frombuffer(zlib.decompress(r[0]),dtype='<f8').reshape(-1,6)[:r[1]]
  e=np.maximum(a[:,4],a[:,0]+cost(x.m))
  limits=T-x.t-a[:,1]-1-.5*(37-x.m.bit_count())
  ids=np.flatnonzero((a[:,0]>=30)&(a[:,0]<=160)&(a[:,0]<=r[2])&(limits>0))
  if not len(ids):continue
  ids=[i for i in ids if cond.value(x.m,x.r+1,e[i])<limits[i]]
  if not ids:continue
  i=rng.choice(ids);tasks.append((x,math.floor(a[i,0]),e[i],limits[i],gid))
  if len(tasks)>=24:break
 db.commit()
print('sample',len(tasks),'incumbent',T,flush=True)
n=kept=cuts=vis=0;elapsed=0.;checks=[]
for x,budget,B,limit,gid in tasks:
 t=time.perf_counter();actual=list(g.combinations(x.m,budget));orig=time.perf_counter()-t
 t=time.perf_counter();rows,c,v,q=b.enumerate(x.m,budget,B,x.r+1,limit,5);sec=time.perf_counter()-t
 aa={m for m,c,o in actual};bb={m for m,c,o in rows}
 assert len(bb)==len(rows) and bb<=aa
 n+=len(aa);kept+=len(bb);cuts+=c;vis+=v;elapsed+=sec
 checks.extend((x,B,limit,m) for m in rng.sample(sorted(aa-bb),min(6,len(aa-bb))))
 print(gid,'budget',budget,'count',len(aa),'keep',len(bb),'cuts',c,'new bounds',q,'seconds',round(sec,4),'plain',round(orig,4),flush=True)
print('TOTAL',n,kept,'excluded',n-kept,'cuts',cuts,'visited',vis,'calls',b.calls,'hits',b.hits,'seconds',elapsed,flush=True)
# Each omitted leaf must also fail a more informed upper envelope with
# the entire real mask fixed. This is independent of tree coverage.
for x,B,lim,m in checks:
 assert b.value(m,g.ALL^m,x.m,x.r+1,B,0)>=lim-1e-6,(m,B,lim)
print('FIXED MASK CHECK',len(checks),flush=True)
