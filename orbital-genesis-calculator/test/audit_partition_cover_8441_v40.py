"""Audit every generated extension in small classes and random large ones."""
from run_8441_perf import ROOT
from pathlib import Path
import sqlite3,random
import graph_search_ranked_v5 as g
from graph_search_v31_exact import spent,unpack
from anchor_partition_8441_v40 import partition_anchor
from spend_partition_8441_v39 import partition
from conditional_fused_v30_trial import parent_paths
db=sqlite3.connect((Path(__file__).parent/'bench-v33'/'v37.sqlite').resolve().as_uri()+'?mode=ro',uri=True)
rng=random.Random(8441);parents={0}
for off in (0,1000,10000,100000):
 for raw, in db.execute('SELECT data FROM work WHERE kind=0 ORDER BY p,id LIMIT 100 OFFSET ?',(off,)):parents.add(unpack(raw).m)
db.close()
allcases=0;small=0;large=0
def check(parent,paid,B,classes,child,cost):
 assert any(child&~m==0 and p<=paid+cost for m,p,idx in classes),(parent,B,child,cost,classes)
for p in sorted(parents):
 paid=spent(p);cap=rng.randint(0,80);B=paid+cap
 cls=partition_anchor(p,paid,B,4)
 cls2=partition(p,paid,B,4)
 for m,c,o in g.combinations(p,cap):
  check(p,paid,B,cls,m,c);check(p,paid,B,cls2,m,c);small+=1
 # Random connected sets with much larger budgets; every intermediate
 # mask is a legal extension and must be represented in at least one class.
 for _ in range(10):
  cap=rng.randint(81,max(81,8441-paid));B=paid+cap
  cls=partition_anchor(p,paid,B,2);cls2=partition(p,paid,B,4)
  m=p;c=0
  while True:
   check(p,paid,B,cls,m,c);check(p,paid,B,cls2,m,c);large+=1
   avail=[i for i in range(37) if g.available(m)>>i&1 and c+g.C[i]<=cap]
   if not avail:break
   i=rng.choice(avail);m|=1<<i;c+=g.C[i]
print('parents',len(parents),'exhaustive small',small,'random large',large,'coverage ok',flush=True)
