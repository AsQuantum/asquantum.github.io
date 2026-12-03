"""V64 asynchronous canonical catalog expansion. Workers only read committed snapshots.
Exact row tokens are validation keys; owner alone advances nextcost and writes children.
"""
from collections import OrderedDict
from contextlib import closing
from pathlib import Path
import sqlite3,math,heapq
from canonical_catalog_v28_trial import CanonicalCatalog,canonical_front,first_canonical
from shared_catalog_v18 import pack,unpack,INF
from connected_enum_v28 import C
from graph_search_v8 import score as base_score

def edges(parent,row,scoring,budget=None):
    m,c,n,raw,nxt=row
    o=unpack(raw);f=canonical_front(parent,m);out=[]
    while f:
        bit=f&-f;f-=bit;i=bit.bit_length()-1;nc=c+C[i]
        if nc<nxt:continue
        nm=m|bit
        out.append((nm,nc,n+1,scoring(nm,nc) if budget is None or nc<=budget else 0.,pack(o+(i,)),first_canonical(parent,nm,nc)))
    return tuple(out)

def prefetch(path,jobs,limit):
    result=[]
    try:
        with closing(sqlite3.connect(Path(path).resolve().as_uri()+"?mode=ro",uri=True,timeout=.2)) as db:
            db.execute("PRAGMA query_only=ON");db.execute("BEGIN")
            for cid,parent,phase,epoch in jobs:
                if db.execute("SELECT parent,phase,epoch FROM v18_catalogs WHERE id=?",(cid,)).fetchone()!=(parent,phase,epoch):continue
                def scoring(m,c):
                    if c<=0:return 0.
                    if (m&~parent).bit_count()==1:return base_score(parent,m,c,phase)
                    hit=db.execute("SELECT ratio FROM learned WHERE parent=? AND mask=? AND phase=? AND id<=? ORDER BY id DESC LIMIT 1",(parent,m,phase,epoch)).fetchone()
                    return math.log(max(1e-12,hit[0]))/c if hit else 0.
                rows=db.execute("SELECT mask,c,n,purchase,nextcost FROM v18_sets WHERE cid=? AND nextcost<? ORDER BY nextcost,mask LIMIT ?",(cid,INF,limit)).fetchall()
                # Independently generate a bounded canonical descendant wave.
                # The exact row token is checked by the queue owner before use.
                heap=[(row[4],row[0],row) for row in rows];heapq.heapify(heap)
                visited=set()
                while heap and len(visited)<limit:
                    _,m,row=heapq.heappop(heap)
                    if row in visited:continue
                    visited.add(row);plan=edges(parent,row,scoring)
                    result.append(((cid,parent,phase,epoch,*row),plan))
                    for nm,nc,n,sc,raw,nxt in plan:
                        if nxt<INF:heapq.heappush(heap,(nxt,nm,(nm,nc,n,raw,nxt)))
            db.rollback()
    except (sqlite3.Error,OSError,ValueError):pass
    return result

class ParallelCatalog(CanonicalCatalog):
    def __init__(self,old,owner):
        self.__dict__.update(old.__dict__);self.owner=owner
    def grow(self,cid,parent,phase,epoch,budget,limit=64):
        # Expand a batch of already present canonical rows. New children
        # remain eligible through nextcost; ranking only begins after no
        # affordable edge remains. No dependence on the order within a wave.
        rows=self.db.execute("SELECT mask,c,n,purchase,nextcost FROM v18_sets WHERE cid=? AND nextcost<=? ORDER BY nextcost,mask LIMIT ?",(cid,budget,limit)).fetchall()
        if not rows:return False
        inserts=[];updates=[]
        for row in rows:
            key=(cid,parent,phase,epoch,*row)
            plan=self.owner._cat64.pop(key,None)
            if plan is None:
                self.owner.stats["V64 catalog misses"]+=1
                plan=edges(parent,row,lambda m,c:self.score(parent,m,c,phase,epoch),budget)
            else:self.owner.stats["V64 catalog hits"]+=1
            future=INF
            for edge in plan:
                if edge[1]>budget:future=min(future,edge[1]);continue
                inserts.append((cid,*edge))
            updates.append((future,cid,row[0],row[4]))
        before=self.db.total_changes
        self.db.executemany("INSERT OR IGNORE INTO v18_sets VALUES(?,?,?,?,?,?,?)",inserts)
        self.edges+=self.db.total_changes-before
        self.db.executemany("UPDATE v18_sets SET nextcost=? WHERE cid=? AND mask=? AND nextcost=?",updates)
        self.expanded+=len(rows)
        return bool(self.db.execute("SELECT 1 FROM v18_sets WHERE cid=? AND nextcost<=? LIMIT 1",(cid,budget)).fetchone())

def prefetch_expansions(path,jobs,limit):
    """Catalog plans + exact affordable rank batches for a local state partition.
    Rank results are reusable only after catalog completeness has been proven.
    """
    import zlib,numpy as np
    from rank_batch_v26 import ranks
    catalogs=tuple(j[:4] for j in jobs)
    plans=prefetch(path,catalogs,limit)
    rankplans=[]
    try:
        with closing(sqlite3.connect(Path(path).resolve().as_uri()+"?mode=ro",uri=True,timeout=.2)) as db:
            db.execute("PRAGMA query_only=ON");db.execute("BEGIN")
            for cid,parent,phase,epoch,gid in jobs:
                row=db.execute("SELECT g.parent,g.phase,g.epoch,g.maxbudget,g.pos,g.endpos,g.events FROM rr_groups g JOIN v18_links l ON l.gid=g.id WHERE g.id=? AND l.cid=?",(gid,cid)).fetchone()
                if row is None or row[:3]!=(parent,phase,epoch):continue
                _,_,_,mx,pos,end,blob=row
                arr=np.frombuffer(zlib.decompress(blob),dtype="<f8").reshape(-1,6)
                ids=list(dict.fromkeys([pos]+[i for i, in db.execute("SELECT i FROM v26_event_bounds WHERE gid=? ORDER BY lb,i LIMIT 4",(gid,))]))
                for i in ids:
                    if not 0<=i<end:continue
                    old=db.execute("SELECT last,done FROM rr_events WHERE gid=? AND i=?",(gid,i)).fetchone()
                    if old and old[1]:continue
                    last=unpack(old[0]) if old and old[0] is not None else None
                    budget=min(mx,math.floor(float(arr[i,0])))
                    # No future expansion can add an affordable row once
                    # this positive-cost canonical frontier is complete.
                    if db.execute("SELECT 1 FROM v18_sets WHERE cid=? AND nextcost<=? LIMIT 1",(cid,budget)).fetchone():continue
                    rankplans.append(((cid,budget,last),ranks(db,cid,budget,last,129)))
            db.rollback()
    except (sqlite3.Error,OSError,ValueError):pass
    return plans,rankplans
