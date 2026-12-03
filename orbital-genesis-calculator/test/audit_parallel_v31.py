import time,random,sqlite3,pickle,zlib
from pathlib import Path
import numpy as np
from numba import njit,prange,set_num_threads
from conditional_fused_v30_trial import fused_scan
from relaxation_v17 import signature,INDEX
from graph_search_v30_exact import unpack,spent
from collapse_batch_v31_trial import events
from graph_search_ranked_v5 import Search as Base,State,full
@njit(parallel=True,cache=False)
def batch(ms,bs0,st,p,rf,ri,idx,bs,tab):
 out=np.empty(len(ms),np.float64)
 for i in prange(len(ms)):
  out[i]=fused_scan(ms[i],bs0[i],650,st[i],p[i],rf[i],bs,tab[:,:,ri[i]],idx[i])
 return out
r=np.load("bound-v24-round-650.npz");bs=r["budget"];tab=r["lb"]
db=sqlite3.connect(Path("search-exact.sqlite").resolve().as_uri()+"?mode=ro",uri=True,timeout=5)
cases=[]
for raw, in db.execute("SELECT data FROM work WHERE kind=1 ORDER BY lb LIMIT 1600"):
 x=unpack(raw);b=float(bs[min(len(bs)-2,np.searchsorted(bs,max(x.e,x.s+spent(x.m))+1e-7))])
 if spent(x.m)<=b:cases.append((x.m,b,signature(x.start),float(spent(x.m)),min(5.,1+x.r/10),min(x.r+1,40),INDEX[signature(x.m)]))
db.close()
cols=list(zip(*cases));args=[np.array(c,dtype=np.int64 if i in (0,2,5,6) else np.float64) for i,c in enumerate(cols)]
def scalar():
 return np.array([fused_scan(m,b,650,st,p,f,bs,tab[:,:,r],idx) for m,b,st,p,f,r,idx in cases])
ref=scalar();set_num_threads(4);assert np.array_equal(batch(*args,bs,tab),ref)
t=time.perf_counter();scalar();base=time.perf_counter()-t
for n in (2,4,6):
 set_num_threads(n)
 for size in (4,32,128,512):
  t=time.perf_counter()
  got=np.concatenate([batch(*(a[i:i+size] for a in args),bs,tab) for i in range(0,len(cases),size)])
  sec=time.perf_counter()-t
  assert np.array_equal(got,ref)
  print("parallel",n,size,round(sec,3),round(base/sec,2),flush=True)
print("scalar",round(base,3),"cases",len(cases),flush=True)
# Synthetic boundary/differential tests, including duplicate reward and retained U.
rng=np.random.default_rng(31)
class Dummy:
 best=500.
obj=Dummy()
traces=[]
for i in range(300):
 n=int(rng.integers(100,4000));tr=np.zeros((n,8));tr[:,0]=np.arange(n)*.0395257
 tr[:,1]=np.maximum(0,np.cumsum(rng.integers(-1,3,size=n))//3-3);tr[:,2]=rng.random(n)*1e20;tr[:,3:5]=rng.random((n,2))*10
 tr[:,7]=np.minimum(1023,np.cumsum(rng.integers(0,2,size=n)))
 m=(127<<8 if i%2 else 0)|(1<<13 if i%3 else 0);x=State(m,0.,0.,1,float(i),())
 cap=50. if i%5==0 else None
 rr=list(Base.collapse_rows(obj,x,tr,cap));a=np.array(rr,dtype=np.float64).reshape(-1,6)
 b=events(tr,x.t,obj.best,full(m,8,14),bool(m>>13&1),-1. if cap is None else cap)
 assert np.array_equal(a,b),(i,a.shape,b.shape)
 traces.append((x,tr,cap))
t=time.perf_counter()
for x,tr,cap in traces:a=list(Base.collapse_rows(obj,x,tr,cap))
t1=time.perf_counter()-t
t=time.perf_counter()
for x,tr,cap in traces:b=events(tr,x.t,obj.best,full(x.m,8,14),bool(x.m>>13&1),-1. if cap is None else cap)
t2=time.perf_counter()-t
print("EVENT EXACT",len(traces),round(t1,3),round(t2,3),"speedup",round(t1/t2,2),flush=True)
