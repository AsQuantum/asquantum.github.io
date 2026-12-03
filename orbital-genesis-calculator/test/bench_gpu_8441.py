"""Benchmark actual conditional scan keys from a read-only search snapshot."""
from run_8441_perf import ROOT
from pathlib import Path
import sqlite3,zlib,time,sys
import numpy as np
from numba import set_num_threads
from graph_search_v31_exact import unpack,spent
from conditional_fused_v30_trial import INDEX,signature,parent_paths
from parallel_bounds_v31_trial import batch
from gpu_bounds_8441_trial import GPUScan
set_num_threads(8)
with np.load(ROOT/'bound-v24-round-650.npz',allow_pickle=False) as d:bs=d['budget'];tab=d['lb']
snap=Path(__file__).parent/'bench-v32'/'base.sqlite'
db=sqlite3.connect(snap.resolve().as_uri()+'?mode=ro',uri=True)
keys={}
for data,cur in db.execute("SELECT data,cur FROM work WHERE kind=1 ORDER BY p,id LIMIT 12000"):
 x=unpack(data);gid=unpack(cur)
 row=db.execute('SELECT events,endpos FROM rr_groups WHERE id=?',(gid,)).fetchone()
 if not row:continue
 arr=np.frombuffer(zlib.decompress(row[0]),dtype='<f8').reshape(-1,6)[:row[1]]
 if not len(arr):continue
 paid=spent(x.m);r=min(40,x.r+1);st=signature(x.m)
 e=np.maximum(arr[:,4],arr[:,0]+paid)
 for ids in np.array_split(e,min(8,len(e))):
  j=min(len(bs)-1,int(np.searchsorted(bs,max(paid,float(np.max(ids)))+1e-7)))
  if j==len(bs)-1:continue
  k=(x.m,r,j,st)
  if k not in keys:
   m=sum(1<<i for i,c in enumerate(parent_paths(x.m)) if c<=bs[j]-paid)
   keys[k]=(m,float(bs[j]),st,float(paid),min(5.,1+r/10.),min(40,r+1),INDEX[signature(m)])
 if len(keys)>=4096:break
db.close()
vals=list(keys.values())
print('unique keys',len(vals),'table',tab.shape,flush=True)
if len(vals)<32:raise RuntimeError('insufficient keys')
np.random.default_rng(8441).shuffle(vals)
cols=[np.array(c,dtype=np.int64 if i in (0,2,5,6) else np.float64) for i,c in enumerate(zip(*vals))]
gpu=GPUScan(bs,tab)
print('warming CPU and GPU...',flush=True)
batch(*(c[:16] for c in cols),bs,tab);gpu.run(*(c[:16] for c in cols))
for n in sorted(set([min(len(vals),v) for v in (32,128,512,2048,4096)])):
 args=[c[:n] for c in cols]
 a=time.perf_counter();cpu=batch(*args,bs,tab);t1=time.perf_counter()-a
 a=time.perf_counter();res=gpu.run(*args);t2=time.perf_counter()-a
 same=np.array_equal(cpu,res);err=res-cpu
 print(f'{n}: CPU8 {t1*1000:.2f}ms GPU {t2*1000:.2f}ms speed {t1/t2:.2f}x equality {same} mismatch {np.count_nonzero(err)} diff [{err.min():.9g},{err.max():.9g}]',flush=True)
