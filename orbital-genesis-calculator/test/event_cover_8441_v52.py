"""V52: collapse-event superset dominance, before child generation.
All cover rows are transactional with the durable queue, never just guesses."""
import math,sqlite3
from collections import defaultdict
from run_8441_v33 import spent,signature,INDEX,g
TOTAL=sum(g.C)
RADIX=TOTAL+1
TIME_EPS=1.e-8
def label(x,row,max_rounds=0):
    # Use only integer resource states; avoid unproved monotonicity or
    # floating point reassociation for passive fractional balances.
    b,t,d,h,e,u=map(float,row)
    p=spent(x.m)
    if not (math.isfinite(b) and math.isfinite(e) and b.is_integer() and e.is_integer()):return None
    B=int(b)+p;E=int(e)
    if not (0<=B<=TOTAL and 0<=E<=TOTAL):return None
    r=x.r+1 if max_rounds else min(40,x.r+1)
    U=int(u) if x.m>>13&1 else 0
    if not 0<=U<1024:return None
    sig=INDEX[signature(x.m)] # conservative, includes reset retention bit
    k=((((r*RADIX+E)*RADIX+B)*16+sig)*1024+U)
    if k>=2**63:return None
    return k,x.m,x.t+t+1.-.5*x.m.bit_count()
def dominates(old,new,allow_equal=False):
    p,t=old;m,q=new
    if p&~m:return False
    # A positive gap safely dominates even after floating arithmetic.
    # Equal-time same-parent labels denote identical child state times.
    return t+TIME_EPS<=q or (allow_equal and p==m and t<=q)
class EventCover:
    def __init__(self,db):
        self.db=db
        db.execute("CREATE TABLE IF NOT EXISTS v52_cover(k INTEGER NOT NULL,m INTEGER NOT NULL,t REAL NOT NULL,PRIMARY KEY(k,m)) WITHOUT ROWID")
        db.execute("CREATE TABLE IF NOT EXISTS v52_covered_groups(gid INTEGER PRIMARY KEY) WITHOUT ROWID")
    def _rows(self,keys):
        out=defaultdict(list);ks=list(dict.fromkeys(keys))
        for j in range(0,len(ks),500):
            part=ks[j:j+500]
            sql="SELECT k,m,t FROM v52_cover WHERE k IN ("+",".join("?" for _ in part)+")"
            for k,m,t in self.db.execute(sql,part):out[k].append((m,t))
        return out
    def register(self,labels):
        # Call only when all surviving events have durable coverage in the
        # same search transaction. The earlier covering event may itself
        # be covered transitively, or have been fully explored/pruned.
        rows=self._rows(v[0] for v in labels if v is not None)
        alive=[True]*len(labels);up={};delete=set()
        for i,v in enumerate(labels):
            if v is None:continue
            k,m,t=v;old=rows[k]
            if any(dominates(z,(m,t),True) for z in old):
                alive[i]=False;continue
            fresh=[]
            for p,q in old:
                if p==m or dominates((m,t),(p,q),True):
                    delete.add((k,p));up.pop((k,p),None)
                else:fresh.append((p,q))
            fresh.append((m,t));rows[k]=fresh;up[k,m]=t
        if delete:self.db.executemany("DELETE FROM v52_cover WHERE k=? AND m=?",delete)
        if up:self.db.executemany("INSERT INTO v52_cover VALUES(?,?,?) ON CONFLICT(k,m) DO UPDATE SET t=MIN(t,excluded.t)",[(k,m,t) for (k,m),t in up.items()])
        return alive
    def dominated(self,labels):
        rows=self._rows(v[0] for v in labels if v is not None)
        return [v is not None and any(dominates(z,(v[1],v[2])) for z in rows[v[0]]) for v in labels]
