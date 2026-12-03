import sqlite3,pickle,math,time
from pathlib import Path
import numpy as np
import graph_search_v20_exact as v
from solve_event_v5 import sim
t=time.perf_counter()
r=v.shared_relaxation()
print('V20 bound',r.value(0,0),flush=True)
with sqlite3.connect(Path('search-v19-exact.sqlite').resolve().as_uri()+'?mode=ro',uri=True,timeout=10) as db:
 T,h=pickle.loads(db.execute("SELECT v FROM meta WHERE k='record'").fetchone()[0])
 rows=db.execute("SELECT kind,data,cur,lb FROM work ORDER BY lb,id LIMIT 256").fetchall()
 checked=pruned=0;mi=math.inf
 for kind,raw,cur,old in rows:
  x=v.unpack(raw);paid=v.spent(x.m);floor=.5*(37-x.m.bit_count())
  if kind==0:lb=x.t+floor+r.value(max(x.e,x.s+paid),x.start)-v.EPS
  else:
   gid=v.unpack(cur)
   rec=db.execute("SELECT events,endpos FROM rr_groups WHERE id=?",(gid,)).fetchone()
   import zlib
   a=np.frombuffer(zlib.decompress(rec[0]),dtype='<f8').reshape(-1,6)[:rec[1]]
   l=x.t+floor+1+a[:,1]+r.values(np.maximum(a[:,4],a[:,0]+paid),x.m)-v.EPS
   alive=np.ones(len(l),dtype=bool)
   for j, in db.execute("SELECT i FROM rr_events WHERE gid=? AND done=1 AND i<?",(gid,len(l))):alive[j]=False
   lb=float(np.min(l[alive])) if np.any(alive) else T
  checked+=1;pruned+=max(old,lb)>=T;mi=min(mi,max(old,lb))
print('LOW FRONTIER',checked,'old',rows[0][3],'new',mi,'pruned',pruned,flush=True)
x=v.g.State(0,0.,0.,0,0.,())
for rec in h:
 assert x.t+.5*(37-x.m.bit_count())+r.value(x.e,x.start)<=T+1e-6
 m,c=v.g.valid_order(x.m,rec["bought"])
 tr=sim(x.m,x.s,x.e,x.r,np.empty(0),trace_mode=True,limit=rec["time"]+.05,start_m=x.start,initial_u=x.u)
 j=int(np.argmin(abs(tr[:,0]-rec["time"])))
 tt,D,H,s,e,E,pre,u=map(float,tr[j])
 if rec["kind"]=="collapse":
  assert x.t+tt+1+.5*(37-x.m.bit_count())+r.value(e+D,x.m)<=T+1e-6
  x=v.g.State(m,s+D-c,e+D,x.r+1,x.t+tt+1+.5*len(rec["bought"]),(),x.m,int(u) if x.m>>13&1 else 0)
 else:x=v.g.State(m,s-c,e,x.r,x.t+tt+.5*len(rec["bought"]),(),x.start,int(u))
assert x.m==v.ALL and abs(x.t-T)<1e-6
print('INCUMBENT PASS',T,'seconds',time.perf_counter()-t,flush=True)
