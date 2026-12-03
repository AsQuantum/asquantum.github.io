import sqlite3,pickle,zlib,time,math,random
from pathlib import Path
from contextlib import closing
import numpy as np
import graph_search_v28_exact as v
from conditional_v24 import Conditional
from subtree_bound_v29_trial import SubtreeBound,traverse
from connected_enum_v28 import count
r=v.v27.v26.v25.v24.load_round(v.v27.v26.v25.v24.v23.v22.shared_relaxation())
c=Conditional(r);sub=SubtreeBound(r)
with closing(sqlite3.connect(Path("search-exact.sqlite").resolve().as_uri()+"?mode=ro",uri=True,timeout=5)) as d:
    d.execute("BEGIN")
    T=pickle.loads(d.execute("SELECT v FROM meta WHERE k='record'").fetchone()[0])[0]
    global_lb=d.execute("SELECT MIN(lb) FROM work").fetchone()[0]
    samples=d.execute("SELECT data,cur,lb FROM work WHERE kind=1 AND lb>? ORDER BY lb,id LIMIT 10",(T-12,)).fetchall()
    samples+=d.execute("SELECT data,cur,lb FROM work WHERE kind=1 ORDER BY lb,id LIMIT 8").fetchall()
    tested=0
    for raw,cur,old in samples:
        x=v.unpack(raw);gid=v.unpack(cur);blob,end,mx=d.execute("SELECT events,endpos,maxbudget FROM rr_groups WHERE id=?",(gid,)).fetchone()
        arr=np.frombuffer(zlib.decompress(blob),dtype='<f8').reshape(-1,6)[:end]
        paid=v.spent(x.m);e=np.maximum(arr[:,4],arr[:,0]+paid)
        base=x.t+.5*(37-x.m.bit_count())+1+arr[:,1]-v.EPS
        lbs=c.values(x.m,x.r+1,e,base,T,base+r.values(e,x.m,x.r+1),parts=4)
        for i, in d.execute("SELECT i FROM rr_events WHERE gid=? AND done=1",(gid,)):lbs[i]=np.inf
        if not np.any(lbs<T):continue
        j=int(np.argmin(lbs));row=arr[j];budget=min(mx,math.floor(row[0]));n,_,complete=count(x.m,budget,cap=3001)
        if not complete or n<20:continue
        B=float(e[j]);target=T if old>T-12 else min(T,global_lb+8.);threshold=target-float(base[j]);rounds=x.r+1
        def score(m,cc):return c.value(m,rounds,B,x.m,True)
        def bound(union,m,cc):return sub.value(union,paid+cc,B,x.m,rounds)
        c.cache.clear();t=time.perf_counter();ref,s0=traverse(x.m,budget,bound,threshold,score,'plain');a=time.perf_counter()-t
        c.cache.clear();sub.cache.clear();t=time.perf_counter();got,s1=traverse(x.m,budget,bound,threshold,score);b=time.perf_counter()-t
        assert set(ref)==set(got),(gid,j,len(ref),len(got))
        tested+=1;print("G",gid,"event",j,"budget",budget,"target",round(target,3),"sets",n,"survive",len(ref),"plain/prune",s0,s1,"sec",round(a,4),round(b,4),flush=True)
        if tested>=8:break
    print("SUBTREE EQUIVALENCE",tested,"calls",sub.calls,"hits",sub.hits,flush=True)
