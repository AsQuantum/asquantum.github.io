import time,sqlite3,pickle,zlib
from pathlib import Path
from contextlib import closing
import numpy as np
import graph_search_v24_exact as v
from bounds_v25 import Bounds
from relaxation_v15 import Relaxation as R15
from relaxation_v16 import Relaxation as R16
from conditional_v17 import Conditional as C17
from conditional_v24 import Conditional as C24
t=time.perf_counter()
s=v.Search.__new__(v.Search)
s.relax=R15(1800);s.relax2=R16(1800)
s.relax6=v.v23.v22.shared_relaxation()
from relaxation_v17 import Relaxation as R17
s.relax3=R17(650);s.relax4=v.v23.v22.v21.v20.shared_relaxation();s.relax5=v.v23.v22.v21.shared_relaxation()
s.round24=v.load_round(s.relax6)
s.conditional=C17(s.relax3);s.conditional23=C24(s.round24)
s.stats={"V17条件包络":0,"V17包络复用":0}
engine=Bounds(s)
print('INIT',time.perf_counter()-t,'aligned',engine.aligned,flush=True)
with closing(sqlite3.connect(Path('search-v24-exact.sqlite').resolve().as_uri()+'?mode=ro',uri=True,timeout=5)) as d:
 d.execute('BEGIN')
 s.best=pickle.loads(d.execute("select v from meta where k='record'").fetchone()[0])[0]
 rows=d.execute('select kind,data,cur,lb from work order by lb,id limit 512').fetchall()
 lo,hi=d.execute('select min(id),max(id) from work').fetchone()
 for i in np.linspace(lo,hi,512,dtype=np.int64):
  rows+=d.execute('select kind,data,cur,lb from work where id>=? order by id limit 2',(int(i),)).fetchall()
 rows+=d.execute("select kind,data,cur,lb from work where kind=0 limit 512").fetchall()
 groups=[];states=[]
 for kind,data,cur,lb in rows:
  x=v.unpack(data)
  if kind==0:states.append(x);continue
  blob,end=d.execute('select events,endpos from rr_groups where id=?',(v.unpack(cur),)).fetchone()
  a=np.frombuffer(zlib.decompress(blob),dtype='<f8').reshape(-1,6)[:end]
  groups.append((x,a))
 print('SAMPLES',len(states),len(groups),sum(len(a) for x,a in groups),flush=True)
 for label,fn in [('old',lambda x,a:v.Search.event_bounds(s,x,a)),('new',lambda x,a:engine.events(x,a,v.spent(x.m),s.finish_floor(x.m),v.EPS))]:
  s.conditional=C17(s.relax3);s.conditional23=C24(s.round24)
  tt=time.perf_counter();out=[fn(x,a) for x,a in groups];elapsed=time.perf_counter()-tt
  print(label,elapsed,'envelope calls',s.conditional.calls,s.conditional23.calls,flush=True)
  if label=='old':old=out
  else:
   for a,b in zip(old,out):
    assert np.all((b<s.best) <= (a<s.best))
    assert np.all(b[b<s.best]+1e-8 >= a[b<s.best])
 print('EVENT STRENGTH PASS',engine.refinements,engine.extra_pruned,flush=True)
 for x in states:
  a=v.Search.lower(s,x);b=engine.state(x,v.spent(x.m),s.finish_floor(x.m),v.EPS)
  assert (a<s.best)==(b<s.best) and (a>=s.best or abs(a-b)<1e-8)
 print('STATE EQUIVALENCE PASS',len(states),flush=True)
