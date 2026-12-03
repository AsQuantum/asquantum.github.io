"""Exact bounded full-map counting without materializing sets."""
import time,math,numpy as np
from numba import njit
from connected_enum_v28 import C,A
@njit
def visit(mask,c,front,forbidden,allowed,cost,adj,hist,remaining):
    hist[c]+=1
    n=1
    while front and n<remaining:
        bit=front&-front;front^=bit;i=int(math.log2(bit));nc=c+cost[i]
        nxt=(front|adj[i])&allowed&~(mask|bit|forbidden)
        n+=visit(mask|bit,nc,nxt,forbidden,allowed,cost,adj,hist,remaining-n)
        forbidden|=bit
    return n
cost=np.array(C,dtype=np.int64);adj=np.array(A,dtype=np.int64)
h=np.zeros(sum(C)+1,dtype=np.int64)
visit(0,0,1,0,1,cost,adj,h,100);h[:]=0
t=time.perf_counter();cap=50000000
n=visit(0,0,1,0,(1<<len(C))-1,cost,adj,h,cap)
print('FULL MAP',n,'complete',n<cap,'seconds',time.perf_counter()-t,'histogram MiB',h.nbytes/2**20,flush=True)
if n<cap:
    for b in (40,80,120,200,300,500,800,1200,2000,4000,8448):print('B',b,'count',int(h[:b+1].sum()),flush=True)
    assert h[:801].sum()==209115 and h[:1201].sum()==581920
