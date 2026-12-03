"""Read-only event-partition sample from real checkpoint."""
from run_8441_perf import ROOT
from pathlib import Path
import sqlite3,zlib,time
import numpy as np
from numba import set_num_threads
from graph_search_v31_exact import unpack,spent
from conditional_fused_v30_trial import INDEX,signature,parent_paths
from parallel_bounds_v31_trial import batch
from spend_partition_8441_v39 import batch_partition
from anchor_partition_8441_v40 import partition_anchor as partition
set_num_threads(8)
with np.load(ROOT/'bound-v24-round-650.npz',allow_pickle=False) as d:bs=d['budget'];tab=d['lb']
db=sqlite3.connect((Path(__file__).parent/'bench-v33'/'v37.sqlite').resolve().as_uri()+'?mode=ro',uri=True)
keys={}
for off in (0,10000,50000):
 for data,cur in db.execute("SELECT data,cur FROM work WHERE kind=1 ORDER BY p,id LIMIT 1500 OFFSET ?",(off,)):
  x=unpack(data);gid=unpack(cur)
  blob,end=db.execute('SELECT events,endpos FROM rr_groups WHERE id=?',(gid,)).fetchone()
  arr=np.frombuffer(zlib.decompress(blob),dtype='<f8').reshape(-1,6)[:end]
  paid=spent(x.m);r=min(40,x.r+1);st=signature(x.m)
  for e in np.maximum(arr[:,4],arr[:,0]+paid)[::max(1,len(arr)//3)]:
   j=min(len(bs)-1,int(np.searchsorted(bs,max(paid,float(e))+1e-7)))
   if j==len(bs)-1:continue
   k=(x.m,r,j,st)
   if k not in keys:
    B=float(bs[j]);m=sum(1<<i for i,c in enumerate(parent_paths(x.m)) if c<=B-paid)
    keys[k]=(m,B,st,float(paid),min(5.,1+r/10.),min(40,r+1),INDEX[signature(m)])
db.close()
rng=np.random.default_rng(8441);pairs=list(keys.items());rng.shuffle(pairs);pairs=pairs[:4096]
vals=[v for k,v in pairs]
def cols(vals):return [np.array(c,dtype=np.int64 if i in (0,2,5,6) else np.float64) for i,c in enumerate(zip(*vals))]
print('keys',len(vals),flush=True)
batch(*(c[:4] for c in cols(vals)),bs,tab)
a=time.perf_counter();old=batch(*cols(vals),bs,tab);print('old seconds',time.perf_counter()-a,flush=True)
for parts in (2,4):
 seq=[];ids=[]
 for i,((parent,r,j,st),(m,B,st,paid,rf,ri,idx)) in enumerate(pairs):
  for um,pc,jdx in partition(parent,int(paid),B,parts):
   seq.append((um,B,st,pc,rf,ri,jdx));ids.append(i)
 c=cols(seq);batch_partition(*(x[:4] for x in c),bs,tab)
 a=time.perf_counter();raw=batch_partition(*c,bs,tab);elapsed=time.perf_counter()-a
 new=np.full(len(vals),np.inf);np.minimum.at(new,np.asarray(ids),raw)
 diff=new-old
 print('parts',parts,'seconds',elapsed,'stronger',int((diff>0).sum()),'weaker',int((diff<0).sum()),'mean',float(diff.mean()),'quantiles',np.quantile(diff,[0,.25,.5,.75,.9,.99,1]),flush=True)
