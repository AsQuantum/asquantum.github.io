import random,time,sqlite3,pickle
from pathlib import Path
import numpy as np
from relaxation_v17 import signature,INDEX
from relaxation_v22_trial import upper_curve
from conditional_v24 import scan
from conditional_fused_v30_trial import fused_scan
from conditional_cached_v31_trial import cached_scan
r=np.load("bound-v24-round-650.npz")
bs=r["budget"];table=r["lb"]
rng=random.Random(30)
cases=[]
db=sqlite3.connect(Path("search-exact.sqlite").resolve().as_uri()+"?mode=ro",uri=True,timeout=5)
from graph_search_v29_exact import unpack,spent
for raw, in db.execute("SELECT data FROM work WHERE kind=1 ORDER BY lb LIMIT 300"):
 x=unpack(raw);b=float(bs[min(len(bs)-2,np.searchsorted(bs,max(x.e,x.s+spent(x.m))+1e-7))])
 if spent(x.m)<=b:cases.append((x.m,b,signature(x.start),float(spent(x.m)),min(5.,1+x.r/10),min(x.r+1,40)))
db.close()
for _ in range(1000):
 m=rng.randrange(1<<37);paid=rng.randrange(8448);B=float(bs[rng.randrange(len(bs)-1)])
 paid=min(paid,B);st=signature(m&rng.randrange(1<<37));r=rng.randrange(41)
 cases.append((m,B,st,paid,1+r/10,min(r+1,40)))
def ref(q):
 m,b,st,p,f,r=q
 return fused_scan(m,b,650,st,p,f,bs,table[:,:,r],INDEX[signature(m)])
def new(q):
 m,b,st,p,f,r=q
 return cached_scan(m,b,650,st,p,f,bs,table[:,:,r],INDEX[signature(m)])
assert ref(cases[0])==new(cases[0])
t=time.perf_counter();a=[ref(x) for x in cases];t1=time.perf_counter()-t
t=time.perf_counter();b=[new(x) for x in cases];t2=time.perf_counter()-t
assert a==b,[(i,x,y) for i,(x,y) in enumerate(zip(a,b)) if x!=y][:10]
print("EXACT",len(cases),"old",round(t1,3),"new",round(t2,3),"speedup",round(t1/t2,3),flush=True)
