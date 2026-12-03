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

 for parts in (4,8,20,10):
  s.conditional=C17(s.relax3);s.conditional23=C24(s.round24)
  tt=time.perf_counter();pruned=events=groups_pruned=0;gains=[]
  for x,a in groups:
   b=engine.events(x,a,v.spent(x.m),s.finish_floor(x.m),v.EPS)
   if parts==8 or (parts in (20,10) and s.best-pow(1,1)*parts <= np.min(b)<s.best):
    e=np.maximum(a[:,4],a[:,0]+v.spent(x.m));base=x.t+s.finish_floor(x.m)+1+a[:,1]-v.EPS
    n=s.conditional23.values(x.m,x.r+1,e,base,s.best,b,parts=8)
   else:n=b
   pruned+=int(np.count_nonzero((b<s.best)&(n>=s.best)))
   groups_pruned+=int(np.any(b<s.best) and not np.any(n<s.best))
   events+=int(np.count_nonzero(b<s.best))
   gains.append(max(0.,float(np.min(n)-np.min(b))))
  print('parts',parts,'seconds',time.perf_counter()-tt,'new events pruned',pruned,'of',events,'new groups pruned',groups_pruned,'mean gain',np.mean(gains),'calls',s.conditional23.calls,flush=True)
