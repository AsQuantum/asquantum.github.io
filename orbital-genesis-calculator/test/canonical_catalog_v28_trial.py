"""Incremental canonical child expansion for the existing catalog schema.
Existing purchase order/rank keys are preserved. Only generation edges change.
"""
from shared_catalog_v18 import Catalog,pack,unpack,INF
from connected_enum_v28 import A,C
import graph_search_ranked_v5 as g
from functools import lru_cache

@lru_cache(maxsize=16384)
def canonical_front(parent,target):
    mask=parent;front=int(g.available(parent));forbidden=0
    while mask!=target:
        eligible=front&target
        if not eligible:raise ValueError("Disconnected target")
        bit=eligible&-eligible;i=bit.bit_length()-1
        forbidden|=front&(bit-1)
        mask|=bit
        front=(front|A[i])&~(mask|forbidden)
    return front

def first_canonical(parent,mask,c):
    f=canonical_front(parent,mask)
    return c+min((C[i] for i in range(len(C)) if f>>i&1),default=INF) if f else INF

class CanonicalCatalog(Catalog):
    def grow(self,cid,parent,phase,epoch,budget,limit=64):
        for _ in range(limit):
            row=self.db.execute("SELECT mask,c,n,purchase,nextcost FROM v18_sets WHERE cid=? AND nextcost<=? ORDER BY nextcost,mask LIMIT 1",(cid,budget)).fetchone()
            if row is None:return False
            m,c,n,raw,nxt=row
            o=unpack(raw);f=canonical_front(parent,m);rows=[];future=INF
            while f:
                bit=f&-f;f-=bit;i=bit.bit_length()-1;nc=c+C[i]
                if nc<nxt:continue
                if nc>budget:future=min(future,nc);continue
                nm=m|bit
                rows.append((cid,nm,nc,n+1,self.score(parent,nm,nc,phase,epoch),pack(o+(i,)),first_canonical(parent,nm,nc)))
            before=self.db.total_changes
            self.db.executemany("INSERT OR IGNORE INTO v18_sets VALUES(?,?,?,?,?,?,?)",rows)
            self.edges+=self.db.total_changes-before
            self.db.execute("UPDATE v18_sets SET nextcost=? WHERE cid=? AND mask=?",(future,cid,m));self.expanded+=1
        return bool(self.db.execute("SELECT 1 FROM v18_sets WHERE cid=? AND nextcost<=? LIMIT 1",(cid,budget)).fetchone())
