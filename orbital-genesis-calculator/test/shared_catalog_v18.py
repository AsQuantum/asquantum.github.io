"""Exact shared connected-set catalogs. No physics or search pruning.
A catalog is keyed by (parent,phase,epoch). Each row records the next
unmaterialized child cost; extending a budget never repeats old edges.
"""
import sqlite3,pickle
import graph_search_ranked_v5 as g
INF=10**9
def pack(x):return pickle.dumps(x,protocol=5)
def unpack(x):return pickle.loads(x)
def first_cost(mask,c):
    f=g.available(mask)
    return c+min((g.C[i] for i in range(37) if f>>i&1),default=INF)
class Catalog:
    def __init__(self,db,score):
        self.db=db;self.score=score
        db.executescript("""
        CREATE TABLE IF NOT EXISTS v18_catalogs(id INTEGER PRIMARY KEY, parent INTEGER NOT NULL,phase INTEGER NOT NULL,epoch INTEGER NOT NULL, UNIQUE(parent,phase,epoch));
        CREATE TABLE IF NOT EXISTS v18_sets(cid INTEGER NOT NULL,mask INTEGER NOT NULL,c INTEGER NOT NULL,n INTEGER NOT NULL,score REAL NOT NULL,purchase BLOB NOT NULL,nextcost INTEGER NOT NULL,PRIMARY KEY(cid,mask)) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS v18_next ON v18_sets(cid,nextcost,mask);
        CREATE INDEX IF NOT EXISTS v18_rank ON v18_sets(cid,score DESC,n DESC,c DESC,mask DESC);
        """)
        self.created=0;self.reuse=0;self.edges=0;self.expanded=0
        self.ids={}
    def get(self,parent,phase,epoch):
        k=(parent,phase,epoch)
        if k in self.ids:self.reuse+=1;return self.ids[k]
        row=self.db.execute("SELECT id FROM v18_catalogs WHERE parent=? AND phase=? AND epoch=?",k).fetchone()
        if row is None:
            cid=self.db.execute("INSERT INTO v18_catalogs(parent,phase,epoch) VALUES(?,?,?)",k).lastrowid
            self.db.execute("INSERT INTO v18_sets VALUES(?,?,0,0,0,?,?)",(cid,parent,pack(()),first_cost(parent,0)))
            self.created+=1
        else:cid=row[0];self.reuse+=1
        if len(self.ids)>=100000:self.ids.clear()
        self.ids[k]=cid
        return cid
    def grow(self,cid,parent,phase,epoch,budget,limit=64):
        """Return True iff budget is not yet fully covered after this batch."""
        for _ in range(limit):
            row=self.db.execute("SELECT mask,c,n,purchase,nextcost FROM v18_sets WHERE cid=? AND nextcost<=? ORDER BY nextcost,mask LIMIT 1",(cid,budget)).fetchone()
            if row is None:return False
            m,c,n,raw,nxt=row
            o=unpack(raw);f=g.available(m);rows=[];future=INF
            while f:
                b=f&-f;f-=b;i=b.bit_length()-1;nc=c+g.C[i]
                if nc<nxt:continue
                if nc>budget:future=min(future,nc);continue
                nm=m|b
                rows.append((cid,nm,nc,n+1,self.score(parent,nm,nc,phase,epoch),pack(o+(i,)),first_cost(nm,nc)))
            before=self.db.total_changes
            self.db.executemany("INSERT OR IGNORE INTO v18_sets VALUES(?,?,?,?,?,?,?)",rows)
            self.edges+=self.db.total_changes-before
            self.db.execute("UPDATE v18_sets SET nextcost=? WHERE cid=? AND mask=?",(future,cid,m));self.expanded+=1
        return bool(self.db.execute("SELECT 1 FROM v18_sets WHERE cid=? AND nextcost<=? LIMIT 1",(cid,budget)).fetchone())
    def rank(self,cid,budget,last):
        if last is None:
            return self.db.execute("SELECT score,n,c,mask,purchase FROM v18_sets WHERE cid=? AND c<=? ORDER BY score DESC,n DESC,c DESC,mask DESC LIMIT 1",(cid,budget)).fetchone()
        return self.db.execute("SELECT score,n,c,mask,purchase FROM v18_sets WHERE cid=? AND c<=? AND (score,n,c,mask)<(?,?,?,?) ORDER BY score DESC,n DESC,c DESC,mask DESC LIMIT 1",(cid,budget,*last)).fetchone()
