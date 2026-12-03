import time,random,tracemalloc
import graph_search_ranked_v5 as g
from connected_enum_v28 import subsets,count
C=tuple(map(int,g.C))
def old(parent,budget,allowed=(1<<37)-1,cap=1000000):
    seen={parent};stack=[(parent,0)];edges=0
    while stack and len(seen)<cap:
        m,c=stack.pop();f=g.available(m)&allowed
        while f:
            bit=f&-f;f^=bit;nc=c+C[bit.bit_length()-1]
            if nc>budget:continue
            edges+=1;nm=m|bit
            if nm not in seen:
                seen.add(nm);stack.append((nm,nc))
                if len(seen)>=cap:break
    return seen,edges,not stack
rng=random.Random(28)
for j in range(100):
    p=0
    for k in range(rng.randrange(12)):
        f=g.available(p);opts=[i for i in range(37) if f>>i&1]
        p|=1<<rng.choice(opts)
    b=rng.randint(0,80)
    ref,_,ok=old(p,b);got=list(subsets(p,b))
    assert ok and len(got)==len(ref) and {m for m,c in got}==ref
    assert all(c==sum(C[i] for i in range(37) if ((m^p)>>i)&1) for m,c in got)
print('EXACT SUBSET EQUIVALENCE 100 PASS',flush=True)
for b in (40,80,120,200,300,500,800,1200,8448):
    cap=1000000;t=time.perf_counter();a,edges,ok=old(0,b,cap=cap);dt=time.perf_counter()-t
    t=time.perf_counter();n,ne,complete=count(0,b,cap=cap);nt=time.perf_counter()-t
    assert len(a)==n
    if ok:assert complete
    print('B',b,'N',n,'complete',complete,'edges',edges,ne,'seconds',dt,nt,'speed',dt/nt,flush=True)
    del a
for name,fn in [('old',lambda:old(0,500)),('canonical',lambda:count(0,500))]:
    tracemalloc.start();res=fn();cur,peak=tracemalloc.get_traced_memory();tracemalloc.stop()
    print('PEAK',name,peak/2**20,'MiB',flush=True);del res
