import sqlite3,zlib,time
from pathlib import Path
import numpy as np
from numba import set_num_threads
from graph_search_v30_exact import unpack,spent,EPS
from conditional_fused_v30_trial import Fused24
from parallel_bounds_v31_trial import Parallel24
from graph_search_v22_exact import shared_relaxation
from round_relaxation_v24_trial import load_round
r=load_round(shared_relaxation());old=Fused24(r);new=Parallel24(r);set_num_threads(4)
db=sqlite3.connect(Path("search-exact.sqlite").resolve().as_uri()+"?mode=ro",uri=True,timeout=5)
db.execute("BEGIN")
rows=db.execute("SELECT data,cur,lb FROM work WHERE kind=1 ORDER BY lb LIMIT 450").fetchall()
for delta in (5,15,30):
 rows+=db.execute("SELECT data,cur,lb FROM work WHERE kind=1 AND lb>=? ORDER BY lb LIMIT 150",(rows[0][2]+delta,)).fetchall()
samples=[]
for raw,cur,lb in rows:
 x=unpack(raw);gid=unpack(cur);blob,end=db.execute("SELECT events,endpos FROM rr_groups WHERE id=?",(gid,)).fetchone()
 a=np.frombuffer(zlib.decompress(blob),dtype="<f8").reshape(-1,6)[:end]
 e=np.maximum(a[:,4],a[:,0]+spent(x.m));base=x.t+.5*(37-x.m.bit_count())+1+a[:,1]-EPS
 samples.append((x.m,x.r+1,e,base,620.3339920948617,base+r.values(e,x.m,x.r+1),4))
db.close()
for c in samples[:12]:old.values(*c);new.values(*c)
old.cache.clear();new.cache.clear()
t=time.perf_counter();a=[old.values(*c) for c in samples];t1=time.perf_counter()-t
t=time.perf_counter();b=[new.values(*c) for c in samples];t2=time.perf_counter()-t
assert all(np.array_equal(x,y) for x,y in zip(a,b))
print("GROUP EXACT",len(samples),"events",sum(len(x[2]) for x in samples),"old",round(t1,3),"new",round(t2,3),"speedup",round(t1/t2,2),"misses",old.calls,new.calls,flush=True)
