import sqlite3,pickle,math,random,json,time,zlib
from pathlib import Path
import numpy as np
import graph_search_ranked_v5 as g
from solve_event_v5 import sim
from relaxation_v16 import Relaxation,upper_curve,PATH,TOTAL
from relaxation_v15 import Relaxation as Old
t0=time.perf_counter();r=Relaxation(650);old=Old(650)
db=sqlite3.connect(Path('production-cache-v8.sqlite').resolve().as_uri()+'?mode=ro',uri=True,timeout=5)
rng=random.Random(16);seen=checked=passive=retained=0
for j in range(128):
    for (raw,) in db.execute('SELECT descriptor FROM curves WHERE k>=? ORDER BY k LIMIT 40',(rng.randbytes(32),)):
        sig,ch,jump,m,s,e,n,start,u=pickle.loads(raw)
        if ch or e>=TOTAL or m==g.ALL:continue
        paid=sum(g.C[i] for i in range(37) if m>>i&1)
        B=max(e,s+paid)
        i=min(len(r.b)-1,int(np.searchsorted(r.b,B+1e-7)));b=r.b[i];m2=r.mask[i]
        assert m&m2==m
        horizon=math.ceil(rng.uniform(5,180))
        tr=sim(m,s,e,n,np.empty(0),trace_mode=True,limit=horizon,start_m=start,initial_u=u)
        up=upper_curve(m2,b,horizon,start,paid,min(5.,1+n/10.))
        if len(tr):
            t=np.minimum(horizon,np.ceil(tr[:,0]-1e-10).astype(int))
            assert np.all(np.minimum(TOTAL,tr[:,4]+tr[:,1])<=up[t,0]+1e-7),(m,s,e,n,start,u,'collapse')
            assert np.all(np.minimum(TOTAL,tr[:,4])<=up[t,1]+1e-7),(m,s,e,n,start,u,'passive')
            seen+=1;checked+=len(tr);passive+=int(g.full(m,8,14));retained+=int(u!=0)
db.close()
print('ENVELOPE PASS',seen,checked,passive,retained,flush=True)
db=sqlite3.connect(Path('search-v15-exact.sqlite').resolve().as_uri()+'?mode=ro',uri=True,timeout=5)
T,h=pickle.loads(db.execute("select v from meta where k='record'").fetchone()[0])
# Assess all group event rows, accounting for already completed events.
n=dead=events=pruned=0;minold=math.inf;minnew=math.inf
for gid,blob,b,lb0 in db.execute('select g.id,g.events,w.data,w.lb from rr_groups g join work w on w.cur=CAST(? AS BLOB) limit 0',(b'',)):pass
for ident,kind,b,cur,lb0 in db.execute('select id,kind,data,cur,lb from work order by id'):
    x=pickle.loads(b);paid=sum(g.C[i] for i in range(37) if x.m>>i&1);floor=.5*(37-x.m.bit_count())
    if kind==0:
        lb=x.t+floor+r.value(max(x.e,x.s+paid),x.start)-1e-6
    else:
        gid=pickle.loads(cur)
        row=db.execute('select events,endpos from rr_groups where id=?',(gid,)).fetchone()
        if not row:continue
        a=np.frombuffer(zlib.decompress(row[0]),dtype='<f8').reshape(-1,6)[:row[1]]
        if not len(a):continue
        e=np.maximum(a[:,4],a[:,0]+paid)
        l=x.t+floor+1+a[:,1]+r.values(e,x.m)-1e-6
        # Old proven bound also retained.
        l=np.maximum(l,x.t+floor+1+a[:,1]+old.values(e)-1e-6)
        events+=len(l);pruned+=np.count_nonzero(l>=T)
        lb=float(np.min(l))
    n+=1;lb=max(lb,lb0)
    if lb>=T:dead+=1
    else:minnew=min(minnew,lb)
    minold=min(minold,lb0)
db.close()
print('FRONTIER',n,'dead',dead,'events',events,'newly excluded events',pruned,'lower before',minold,'after',minnew,'seconds',time.perf_counter()-t0,flush=True)
