import math,time,sqlite3,pickle,zlib,random
from pathlib import Path
import numpy as np
import graph_search_ranked_v5 as g
from relaxation_v17 import Relaxation
from relaxation_v16 import Relaxation as Old
from conditional_v17 import Conditional
t=time.perf_counter();r=Relaxation(650);old=Old(650);cond=Conditional(r);N=37
# Use a brief consistent read transaction; no writes or modifications to V16.
with sqlite3.connect(Path("search-v16-exact.sqlite").resolve().as_uri()+"?mode=ro",uri=True,timeout=10) as db:
    db.execute("BEGIN")
    T,h=pickle.loads(db.execute("SELECT v FROM meta WHERE k='record'").fetchone()[0])
    total,lo,hi=db.execute("SELECT COUNT(*),MIN(id),MAX(id) FROM work").fetchone()
    ids=set()
    rows=[]
    # Systematic sampling over ID intervals, plus a separate lowest-bound sample.
    for pos in np.linspace(lo,hi,100,dtype=np.int64):
        for row in db.execute("SELECT id,kind,data,cur,lb FROM work WHERE id>=? ORDER BY id LIMIT 8",(int(pos),)):
            if row[0] not in ids:rows.append(row);ids.add(row[0])
    lowest=db.execute("SELECT id,kind,data,cur,lb FROM work ORDER BY lb,id LIMIT 256").fetchall()
    data={}
    for ident,kind,b,cur,lb in rows+lowest:
        if ident in data:continue
        if kind==0:data[ident]=(None,None)
        else:
            gid=pickle.loads(cur)
            rec=db.execute("SELECT events,endpos FROM rr_groups WHERE id=?",(gid,)).fetchone()
            done=[i for i, in db.execute("SELECT i FROM rr_events WHERE gid=? AND done=1",(gid,))]
            data[ident]=(rec,done)
    db.commit()
def audit(rows):
    dead=events=pruned=extra=extra_dead=0;minimum=math.inf;prior=math.inf
    for ident,kind,b,cur,lb0 in rows:
        x=pickle.loads(b);paid=sum(g.C[i] for i in range(N) if x.m>>i&1);floor=.5*(37-x.m.bit_count())
        if kind==0:
            lb=x.t+floor+r.value(max(x.e,x.s+paid),x.start)-1e-6
        else:
            rec,done=data[ident]
            if not rec:continue
            a=np.frombuffer(zlib.decompress(rec[0]),dtype="<f8").reshape(-1,6)[:rec[1]]
            E=np.maximum(a[:,4],a[:,0]+paid)
            base=x.t+floor+1+a[:,1]-1e-6
            l0=base+old.values(E,x.m);l=base+np.maximum(old.values(E,x.m),r.values(E,x.m))
            alive=l0<T
            for j in done:
                if j<len(alive):alive[j]=False
            events+=int(np.count_nonzero(alive));pruned+=int(np.count_nonzero(alive&(l>=T)))
            before=float(np.min(l[alive])) if np.any(alive) else T
            eligible=np.flatnonzero(alive&(l<T))
            if len(eligible):
                l[eligible]=cond.values(x.m,x.r+1,E[eligible],base[eligible],T,l[eligible],parts=4)
            extra+=int(np.count_nonzero(alive&(l>=T)))-int(np.count_nonzero(alive&(base+np.maximum(old.values(E,x.m),r.values(E,x.m))>=T)))
            lb=float(np.min(l[alive])) if np.any(alive) else T
            extra_dead+=int(before<T and lb>=T)
        lb=max(lb,lb0);prior=min(prior,lb0)
        if lb>=T:dead+=1
        else:minimum=min(minimum,lb)
    return len(rows),dead,events,pruned,extra,extra_dead,prior,minimum
print("LIVE FRONTIER",total,"incumbent",T,"sample",audit(rows),"low-bound sample",audit(lowest),"seconds",time.perf_counter()-t,flush=True)

print("conditional evaluations",cond.calls,"hits",cond.hits,flush=True)
