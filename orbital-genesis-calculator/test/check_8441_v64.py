"""Targeted V64 tests. Only temporary databases, no production search."""
import sqlite3,tempfile,math
from pathlib import Path
from collections import defaultdict,OrderedDict
from types import SimpleNamespace
from concurrent.futures import ProcessPoolExecutor
import multiprocessing as mp
from run_8441_v64 import Search
from canonical_catalog_v28_trial import CanonicalCatalog
from parallel_catalog_8441_v64 import ParallelCatalog,prefetch,prefetch_expansions,base_score
from shared_catalog_v18 import unpack,pack
from graph_search_v25_exact import g
def db(path=":memory:"):
    d=sqlite3.connect(path)
    d.execute("CREATE TABLE learned(id INTEGER PRIMARY KEY,parent INTEGER,mask INTEGER,phase INTEGER,ratio REAL)")
    return d
def scoring(d,p,m,c,ph,epoch):
    if c<=0:return 0.
    if (m&~p).bit_count()==1:return base_score(p,m,c,ph)
    hit=d.execute("SELECT ratio FROM learned WHERE parent=? AND mask=? AND phase=? AND id<=? ORDER BY id DESC LIMIT 1",(p,m,ph,epoch)).fetchone()
    return math.log(max(1e-12,hit[0]))/c if hit else 0.
def signature(d,cid,budget):
    rows=d.execute("SELECT mask,c,n,score,purchase FROM v18_sets WHERE cid=? AND c<=? ORDER BY mask",(cid,budget)).fetchall()
    for m,c,n,s,raw in rows:
        assert len(unpack(raw))==n
        assert g.valid_order(PARENT,unpack(raw))==(m,c)
    return [r[:4] for r in rows]
PARENT=0
def check():
    global PARENT
    with tempfile.TemporaryDirectory() as td:
        a=db();p=Path(td)/"test.sqlite";b=db(p)
        a0=CanonicalCatalog(a,lambda *x:scoring(a,*x))
        b0=CanonicalCatalog(b,lambda *x:scoring(b,*x))
        owner=SimpleNamespace(_cat64=OrderedDict(),stats=defaultdict(int))
        b1=ParallelCatalog(b0,owner)
        with ProcessPoolExecutor(max_workers=1,mp_context=mp.get_context("spawn")) as pool:
            for parent in (0,1):
                PARENT=parent
                ca=a0.get(parent,0,0);cb=b1.get(parent,0,0)
                b.commit()
                for budget in (10,30,80):
                    plans=pool.submit(prefetch,str(p),[(cb,parent,0,0)],24).result(timeout=10)
                    owner._cat64.update(plans)
                    while a0.grow(ca,parent,0,0,budget,limit=8):pass
                    while b1.grow(cb,parent,0,0,budget,limit=8):pass
                    assert signature(a,ca,budget)==signature(b,cb,budget),(parent,budget)
                    b.commit()
        import zlib,numpy as np
        from rank_batch_v26 import ranks
        b.executescript("CREATE TABLE rr_groups(id INTEGER PRIMARY KEY,parent,phase,epoch,maxbudget,pos,endpos,events); CREATE TABLE v18_links(gid INTEGER PRIMARY KEY,cid); CREATE TABLE rr_events(gid,i,last,done); CREATE TABLE v26_event_bounds(gid,i,lb);")
        b.execute("INSERT INTO rr_groups VALUES(1,1,0,0,80,0,1,?)",(zlib.compress(np.array([[80.,1.,1.,1.,1.,0.]],dtype="<f8").tobytes()),))
        b.execute("INSERT INTO v18_links VALUES(1,?)",(cb,));b.commit()
        with ProcessPoolExecutor(max_workers=1,mp_context=mp.get_context("spawn")) as pool:
            _,rp=pool.submit(prefetch_expansions,str(p),[(cb,1,0,0,1)],32).result(timeout=10)
        assert len(rp)==1 and rp[0][0]==(cb,80,None)
        assert rp[0][1]==ranks(b,cb,80,None,129)
        print("V64 worker rank plans match exact SQL")
        assert owner.stats["V64 catalog hits"]>0,owner.stats
        a.close();b.close()
        print("V64 catalog equality across 6 budgets, actual spawned-worker plans",dict(owner.stats))
    s=Search.__new__(Search);s.db=sqlite3.connect(":memory:");s.stats=defaultdict(int)
    s.db.execute("CREATE TABLE work(id INTEGER PRIMARY KEY,p REAL,kind INTEGER,data BLOB,lb REAL,v64_owner INTEGER DEFAULT -1)")
    s.db.execute("CREATE INDEX v64_owner_priority ON work(v64_owner,p,id) WHERE v64_owner>=0")
    s.db.executemany("INSERT INTO work VALUES(?,?,?,?,?,?)",[(1,1.,0,b"1",.9,0),(2,1.01,1,b"2",.8,1),(3,1.1,0,b"3",.7,2),(4,1.005,0,b"4",.6,-1)])
    s._window64=.025;s._rr64=1;s._shards64=8;s._dispatch64=3;s._next_partition64=float("inf")
    assert s._head64(set(),False)==(2,1.01,1)
    assert s._head64(set(),False)==(1,1.,0)
    assert s.db.execute("SELECT MIN(lb) FROM work").fetchone()[0]==.6
    assert s._head64({1,4},False)==(2,1.01,1)
    s.db.close()
    print("V64 partition window, strict global dispatch, blocked rows and unmigrated lower bound verified")
    # Exercise real batched child insertion including same-key barriers.
    t=Search.__new__(Search);t.db=sqlite3.connect(":memory:")
    t.db.executescript("CREATE TABLE seen(k BLOB PRIMARY KEY,t REAL); CREATE TABLE work(id INTEGER PRIMARY KEY,p REAL,kind INTEGER,data BLOB,cur BLOB,lb REAL,v64_owner INTEGER DEFAULT -1);")
    t.stats=defaultdict(int);t._ready64=True;t._batch64=None;t._rank_seen=None
    t._children58=[];t._keys58=set();t._prebounds58={};t._profile58={};t.seen_hot=OrderedDict()
    t._shards64=8;t.pending=0;t.counts=[0,0];t.best=20.;t.child_floor26=0.
    t.finish_floor=lambda m:0;t.statekey=lambda x:x.key
    t.lower=lambda x:x.lb;t.lower_many=lambda xs:[x.lb for x in xs]
    for k,tt,lb in [(b"a",5.,8.),(b"b",6.,30.),(b"b",7.,9.),(b"a",6.,9.),(b"a",4.,7.),(b"c",8.,9.)]:
        x=SimpleNamespace(key=k,t=tt,lb=lb,m=1,s=0,e=0,r=0,start=0,u=0,hist=())
        t.add_state(x,history=lambda k=k,tt=tt:(k,tt))
    t._flush_children58()
    assert dict(t.db.execute("SELECT k,t FROM seen"))=={b"a":4.,b"b":7.,b"c":8.}
    rows=t.db.execute("SELECT data,v64_owner FROM work").fetchall()
    assert len(rows)==t.pending==t.counts[0]==4
    assert all(t.owner64(unpack(blob))==owner for blob,owner in rows)
    assert t.stats["V64 write batches"]>0
    assert t.db.execute("SELECT MIN(lb) FROM work").fetchone()[0]==7.
    t.db.close()
    print("V64 batched durable work and seen, same-key barriers and owners verified")
    # Actual queue entry must call the new scheduler, not V47/V61.
    import scheduler_8441_proof_v64 as scheduler
    x=Search.__new__(Search);calls=[]
    x.migrate=lambda:calls.append("migrate");x.root_prepass=lambda:calls.append("root")
    old=scheduler.run
    try:scheduler.run=lambda obj:calls.append("v64");x.run_queue()
    finally:scheduler.run=old
    assert calls==["migrate","root","v64"]
    print("V64 real scheduler dispatch verified")
if __name__=="__main__":check()
