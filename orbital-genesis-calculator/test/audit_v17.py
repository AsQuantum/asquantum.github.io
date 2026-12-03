"""Read-only V17 audit: exact small-budget coverage + live frontier sample."""
import math,time,sqlite3,pickle,zlib,random
from pathlib import Path
import numpy as np
import graph_search_ranked_v5 as g
from relaxation_v17 import Relaxation,classes,PARTS,ANCHORS,TOTAL
from relaxation_v16 import Relaxation as Old,upper_curve
from solve_event_v5 import sim
t=time.perf_counter();r=Relaxation(650);old=Old(650)
N=37
mins=np.full((len(PARTS),N),10**9,np.int64);count=0
for m,c,o in g.combinations(0,100):
    if not m:continue
    k=sum(1<<j for j,v in enumerate(ANCHORS) if m>>v&1)
    d=PARTS[k][1]
    assert all(d[i]<=c for i in range(N) if m>>i&1)
    for i in range(N):
        if m>>i&1:mins[k,i]=min(mins[k,i],c)
    count+=1
for k,(_,d) in enumerate(PARTS):
    for i,v in enumerate(d):
        if v<=100:assert mins[k,i]==v,(k,i,v,mins[k,i])
print("STEINER PASS",count,"legal masks",flush=True)
rng=random.Random(17);seen=0;points=0
with sqlite3.connect(Path("production-cache-v8.sqlite").resolve().as_uri()+"?mode=ro",uri=True,timeout=10) as db:
    descriptors=[]
    for _ in range(64):
        descriptors.extend(b for b, in db.execute("SELECT descriptor FROM curves WHERE k>=? ORDER BY k LIMIT 24",(rng.randbytes(32),)))
for raw in descriptors:
    sig,ch,jump,m,s,e,n,start,u=pickle.loads(raw)
    if ch or e>=TOTAL:continue
    paid=sum(g.C[i] for i in range(N) if m>>i&1);B=max(e,s+paid)
    if B>=TOTAL:continue
    i=min(len(r.b)-1,int(np.searchsorted(r.b,B+1e-7)));b=r.b[i]
    match=[(mask,p) for mask,p in r.groups[i] if mask&m==m and p<=paid]
    assert match,(m,paid,B,b)
    mask,p=min(match,key=lambda x:(x[0].bit_count(),-x[1]))
    horizon=math.ceil(rng.uniform(5,140))
    tr=sim(m,s,e,n,np.empty(0),trace_mode=True,limit=horizon,start_m=start,initial_u=u)
    up=upper_curve(mask,b,horizon,start,p,min(5.,1+n/10.))
    if len(tr):
        ts=np.minimum(horizon,np.ceil(tr[:,0]-1e-10).astype(int))
        assert np.all(np.minimum(TOTAL,tr[:,4]+tr[:,1])<=up[ts,0]+1e-7),(m,s,e,n,start,u)
        assert np.all(np.minimum(TOTAL,tr[:,4])<=up[ts,1]+1e-7)
        seen+=1;points+=len(tr)
print("ENVELOPE PASS",seen,points,"seconds",time.perf_counter()-t,flush=True)
# Use a brief consistent read transaction; no writes or modifications to V16.
with sqlite3.connect(Path("search-v16-exact.sqlite").resolve().as_uri()+"?mode=ro",uri=True,timeout=10) as db:
    db.execute("BEGIN")
    T,h=pickle.loads(db.execute("SELECT v FROM meta WHERE k='record'").fetchone()[0])
    total,lo,hi=db.execute("SELECT COUNT(*),MIN(id),MAX(id) FROM work").fetchone()
    ids=set()
    rows=[]
    # Systematic sampling over ID intervals, plus a separate lowest-bound sample.
    for pos in np.linspace(lo,hi,400,dtype=np.int64):
        for row in db.execute("SELECT id,kind,data,cur,lb FROM work WHERE id>=? ORDER BY id LIMIT 12",(int(pos),)):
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
    dead=events=pruned=0;minimum=math.inf;prior=math.inf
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
            lb=float(np.min(l[alive])) if np.any(alive) else T
        lb=max(lb,lb0);prior=min(prior,lb0)
        if lb>=T:dead+=1
        else:minimum=min(minimum,lb)
    return len(rows),dead,events,pruned,prior,minimum
print("LIVE FRONTIER",total,"incumbent",T,"sample",audit(rows),"low-bound sample",audit(lowest),"seconds",time.perf_counter()-t,flush=True)
# Verify actual incumbent remains above the tightened state and event bounds.
x=g.State(0,0.,0.,0,0.,())
for rec in h:
    assert x.t+.5*(37-x.m.bit_count())+r.value(x.e,x.start)<=T+1e-6
    m,c=g.valid_order(x.m,rec["bought"])
    tr=sim(x.m,x.s,x.e,x.r,np.empty(0),trace_mode=True,limit=rec["time"]+.05,start_m=x.start,initial_u=x.u)
    j=int(np.argmin(abs(tr[:,0]-rec["time"])))
    tt,D,H,s,e,E,pre,u=map(float,tr[j])
    if rec["kind"]=="collapse":
        assert x.t+tt+1+.5*(37-x.m.bit_count())+r.value(e+D,x.m)<=T+1e-6
        x=g.State(m,s+D-c,e+D,x.r+1,x.t+tt+1+.5*len(rec["bought"]),(),x.m,int(u) if x.m>>13&1 else 0)
    else:x=g.State(m,s-c,e,x.r,x.t+tt+.5*len(rec["bought"]),(),x.start,int(u))
assert x.m==g.ALL and abs(x.t-T)<1e-6
print("INCUMBENT PASS",T)
