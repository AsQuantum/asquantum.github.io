"""Read-only actual-event comparison of older and round-aware bounds."""
import sqlite3,pickle,zlib,time,random
from pathlib import Path
import numpy as np
from graph_search_v30_exact import unpack,spent
from conditional_v17 import Conditional as Old
from conditional_fused_v30_trial import Fused24
from relaxation_v17 import Relaxation
from graph_search_v22_exact import shared_relaxation
from round_relaxation_v24_trial import load_round
old=Old(Relaxation(650));new=Fused24(load_round(shared_relaxation()))
d=sqlite3.connect(Path("search-exact.sqlite").resolve().as_uri()+"?mode=ro",uri=True,timeout=5)
d.execute("BEGIN")
samples=d.execute("SELECT data,cur,lb FROM work WHERE kind=1 ORDER BY lb LIMIT 150").fetchall()
for delta in (2,5,10,20,30):
 lo=samples[0][2]+delta
 samples+=d.execute("SELECT data,cur,lb FROM work WHERE kind=1 AND lb>=? ORDER BY lb LIMIT 70",(lo,)).fetchall()
rows=[]
for raw,cur,lb in samples:
 x=unpack(raw);gid=unpack(cur)
 blob,end=d.execute("SELECT events,endpos FROM rr_groups WHERE id=?",(gid,)).fetchone()
 arr=np.frombuffer(zlib.decompress(blob),dtype="<f8").reshape(-1,6)[:end]
 e=np.maximum(arr[:,4],arr[:,0]+spent(x.m))
 for ids in np.array_split(np.arange(len(e)),min(4,len(e))):
  if len(ids):rows.append((x.m,x.r+1,float(np.max(e[ids]))))
d.close()
rows=list(dict.fromkeys(rows))
old.value(*rows[0]);new.value(*rows[0])
t=time.perf_counter();a=np.array([old.value(*r) for r in rows]);ta=time.perf_counter()-t
t=time.perf_counter();b=np.array([new.value(*r) for r in rows]);tb=time.perf_counter()-t
diff=b-a
print("cases",len(rows),"V24 stronger",int((diff>0).sum()),"equal",int((diff==0).sum()),"V17 stronger",int((diff<0).sum()),"old",round(ta,3),"new",round(tb,3),"max old advantage",float(max(0,-diff.min())),flush=True)
if np.any(diff<0):
 for i in np.flatnonzero(diff<0)[:5]:print("counterexample",rows[i],a[i],b[i],flush=True)
print("DP dominance",bool(np.all(new.relax.lb>=old.relax.lb[:,:,None])),flush=True)
