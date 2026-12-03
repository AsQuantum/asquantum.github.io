import time,sqlite3,pickle,random,math,zlib
from pathlib import Path
import numpy as np
import graph_search_v23_exact as v
from round_relaxation_v24_trial import RoundRelaxation
from conditional_v23 import Conditional
from relaxation_v17 import INDEX,signature
from relaxation_v22_trial import upper_curve
t=time.perf_counter()
r=v.v22.shared_relaxation()
old=r
r=RoundRelaxation(old)
for b in (0,3,10,30,100,300,1000):print("ROUND",b,old.value(b,0),[r.value(b,0,k) for k in (0,1,2,5,10,20,40)],flush=True)
np.savez_compressed("bound-v24-round-trial.npz",budget=r.b,lb=r.lb)
p=Path('search-v23-exact.sqlite')
with sqlite3.connect(p.resolve().as_uri()+'?mode=ro',uri=True,timeout=10) as db:
 db.execute('BEGIN')
 T,h=pickle.loads(db.execute("SELECT v FROM meta WHERE k='record'").fetchone()[0])
 rows=db.execute("SELECT kind,data,cur,lb FROM work ORDER BY lb,id LIMIT 256").fetchall()
 total,lo,hi=db.execute('SELECT count(*),min(id),max(id) FROM work').fetchone()
 randomrows=[]
 for pos in np.linspace(lo,hi,128,dtype=np.int64):
  randomrows.extend(db.execute('SELECT kind,data,cur,lb FROM work WHERE id>=? ORDER BY id LIMIT 4',(int(pos),)).fetchall())
 def audit(rows):
  checked=pruned=raised=events=ep=0;mi=math.inf;diff=[]
  for kind,raw,cur,old in rows:
   x=v.unpack(raw);paid=v.spent(x.m);floor=.5*(37-x.m.bit_count())
   if kind==0:
    B=max(x.e,x.s+paid)
    lb=x.t+floor+r.value(B,x.start,x.r)-v.EPS
   else:
    gid=v.unpack(cur)
    rec=db.execute('SELECT events,endpos FROM rr_groups WHERE id=?',(gid,)).fetchone()
    a=np.frombuffer(zlib.decompress(rec[0]),dtype='<f8').reshape(-1,6)[:rec[1]]
    e=np.maximum(a[:,4],a[:,0]+paid);base=x.t+floor+1+a[:,1]-v.EPS
    l=base+r.values(e,x.m,x.r+1)
    alive=np.ones(len(l),dtype=bool)
    for j, in db.execute('SELECT i FROM rr_events WHERE gid=? AND done=1 AND i<?',(gid,len(l))):alive[j]=False
    ids=np.flatnonzero(alive&(l<T))
    if len(ids):
     before=l[ids].copy()
     pass
     ep+=int(np.count_nonzero(l[ids]>=T));events+=len(ids)
    lb=float(np.min(l[alive])) if np.any(alive) else T
   lb=max(old,lb)
   checked+=1;pruned+=lb>=T;raised+=lb>old+1e-7;mi=min(mi,lb);diff.append(lb-old)
  print('AUDIT',checked,'old',min(x[3] for x in rows),'new',mi,'raised',raised,'pruned',pruned,'event',ep,events,'mean gain',np.mean(diff),'seconds',time.perf_counter()-t,flush=True)
 audit(rows);audit(randomrows)

