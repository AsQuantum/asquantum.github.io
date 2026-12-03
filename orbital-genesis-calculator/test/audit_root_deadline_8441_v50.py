"""Independent fixed-deadline root certificate audit. No queue mutations."""
from run_8441_perf import ROOT
from run_8441_v46 import load_dp
from run_8441_v33 import spent,signature,INDEX
from exact_round_8441_v48 import batch_exact_round
from solve_trace_v8 import trace_segment,DT
import graph_search_ranked_v5 as g
import numpy as np,math,time,os
from pathlib import Path
from numba import set_num_threads
set_num_threads(4)
T=619.8913043478262
bs,ex,_=load_dp()
limit=T-18.5-1.
req=int(limit*2.53/DT+1e-10)
tr,_=trace_segment(0,0.,0.,0,False,((req+255)//256)*256,np.empty(0),True,0,0)
assert np.all(tr[:,3]==0) and np.all(tr[:,4]==0)
events={}
for row in tr:
 t,d=row[:2]
 if d>0 and t<=limit+1.e-10 and d not in events:events[float(d)]=float(t)
jobs=[];ranges=[]
for d,t in events.items():
 base=t+1.+18.5;L=T-base;start=len(jobs)
 jobs.extend((m,d-c,d,1,0,0,float(c),INDEX[signature(m)],L) for m,c,o in g.combinations(0,int(d)))
 ranges.append((d,t,base,L,start,len(jobs)))
print('root exact choices',len(jobs),'events',len(events),flush=True)
cols=[np.asarray(c,dtype=np.int64 if i in (0,3,4,5,7) else np.float64) for i,c in enumerate(zip(*jobs))]
t=time.perf_counter()
v=batch_exact_round(*cols,bs,ex,True)
print('certificate seconds incl JIT',time.perf_counter()-t,flush=True)
excluded=0;remaining=[];done=[]
for d,t,base,L,a,b in ranges:
 n=int(np.sum(v[a:b]==L));excluded+=n
 if n==b-a:done.append(int(d))
 else:remaining.append((int(d),b-a-n,base+float(np.min(v[a:b]))))
print('excluded exact first-collapse choices',excluded,'/',len(jobs),'remaining',len(jobs)-excluded,flush=True)
print('fully excluded reward events',len(done),'dust',done,flush=True)
print('remaining events',len(remaining),'min cert',min(t[2] for t in remaining),'choices by reward',[(d,n) for d,n,_ in remaining],flush=True)
import json,hashlib,sqlite3
from graph_search_v6 import unpack
survivors=[(int(d),int(jobs[k][0])) for d,t,base,L,a,b in ranges for k in range(a,b) if v[k]<L]
assert len(survivors)==len(jobs)-excluded
report=dict(deadline=T,model='frozen8441',first_choices=len(jobs),excluded=excluded,survivors=survivors,events={str(int(d)):t for d,t in events.items()},sources={n:hashlib.sha256((Path(__file__).parent/n).read_bytes()).hexdigest() for n in ('exact_round_8441_v48.py','bound-v46-known-orbits-0.5.npz','verified8441/solve_trace_v8.py')})
out=Path(__file__).with_name('root-deadline-8441-v50.json')
if out.exists():raise FileExistsError(out)
out.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
print('certificate index',out,flush=True)
alive=set(survivors);db=sqlite3.connect((ROOT/'search-8441.sqlite').resolve().as_uri()+'?mode=ro',uri=True,timeout=3)
for label,q in [('proof-front','select data from work order by lb,id limit 20000'),('newest','select data from work order by id desc limit 20000')]:
 n=bad=0
 for (b,) in db.execute(q):
  x=unpack(b)
  if not x.hist:continue
  h=x.hist[0];n+=1
  if (int(h['dust']),int(h['mask'])) not in alive:bad+=1
 print(label,'sample',n,'root certificate excluded',bad,flush=True)
os._exit(0)
