"""Reproducible bounded scale benchmark; no writes to production DB."""
import time,sqlite3,pickle,collections,math
from pathlib import Path
from contextlib import closing
import numpy as np
import graph_search_ranked_v5 as g
def count(budget,allowed=None,cap=300000):
    n=len(g.C);allowed=(1<<n)-1 if allowed is None else allowed
    masks={0};stack=[(0,0)];edges=0;t=time.perf_counter();counts=collections.Counter()
    while stack:
        m,c=stack.pop();counts[m.bit_count()]+=1
        f=g.available(m)&allowed
        while f:
            bit=f&-f;f-=bit;i=bit.bit_length()-1
            nc=c+g.C[i]
            if nc>budget:continue
            edges+=1;nm=m|bit
            if nm in masks:continue
            masks.add(nm);stack.append((nm,nc))
            if len(masks)>=cap:return len(masks),edges,time.perf_counter()-t,False
    return len(masks),edges,time.perf_counter()-t,True
# Connected BFS prefixes of actual map, no synthetic graph.
order=[];m=0
while len(order)<len(g.C):
    f=g.available(m)
    i=min((i for i in range(len(g.C)) if f>>i&1),key=lambda i:(g.C[i],i))
    m|=1<<i;order.append(i)
for n in (8,12,16,20,24,28,32,37):
    mask=sum(1<<i for i in order[:n]);budget=sum(g.C[i] for i in order[:n])
    print('N',n,'budget',budget,'states/edges/time/complete',count(budget,mask),flush=True)
for b in (10,20,40,80,120,200,300,500,800,1200):
    print('B',b,'states/edges/time/complete',count(b),flush=True)
p=Path('search-exact.sqlite')
with closing(sqlite3.connect(p.resolve().as_uri()+'?mode=ro',uri=True,timeout=5)) as d:
    d.execute('BEGIN')
    print('FRONTIER',d.execute('SELECT COUNT(*),MIN(lb),MAX(lb) FROM work').fetchone(),flush=True)
    print('GROUPS',d.execute('SELECT COUNT(*),SUM(endpos),AVG(endpos),MAX(endpos) FROM rr_groups').fetchone(),flush=True)
    print('CATALOGS',d.execute('SELECT COUNT(*),COUNT(DISTINCT cid) FROM v18_sets').fetchone(),flush=True)
    print('PROOF DISTRIBUTION',[(z,d.execute('SELECT COUNT(*) FROM work WHERE lb<=(SELECT MIN(lb) FROM work)+?',(z,)).fetchone()[0]) for z in (1,5,10,20,30,40)],flush=True)
    pg=d.execute('PRAGMA page_count').fetchone()[0];free=d.execute('PRAGMA freelist_count').fetchone()[0];sz=d.execute('PRAGMA page_size').fetchone()[0]
    print('DB allocated/live GiB',pg*sz/2**30,(pg-free)*sz/2**30,flush=True)
