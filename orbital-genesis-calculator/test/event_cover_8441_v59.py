"""V59: lazy, transactional registration of only the selected reward events.
A separate cover table deliberately avoids the old full-group marker contract.
Downgrading to V58 may lose this extra pruning but cannot self-dominate an event.
"""
from collections import defaultdict
from event_cover_8441_v52 import label,dominates
class LocalCover:
    def __init__(self,db):
        self.db=db
        db.execute("CREATE TABLE IF NOT EXISTS v59_cover(k INTEGER NOT NULL,m INTEGER NOT NULL,t REAL NOT NULL,PRIMARY KEY(k,m)) WITHOUT ROWID")
        db.execute("CREATE TABLE IF NOT EXISTS v59_covered_groups(gid INTEGER PRIMARY KEY) WITHOUT ROWID")
    def _rows(self,keys):
        out=defaultdict(list);ks=list(dict.fromkeys(keys))
        for j in range(0,len(ks),500):
            part=ks[j:j+500]
            sql="SELECT k,m,t FROM v59_cover WHERE k IN ("+",".join("?" for _ in part)+")"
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
        if delete:self.db.executemany("DELETE FROM v59_cover WHERE k=? AND m=?",delete)
        if up:self.db.executemany("INSERT INTO v59_cover VALUES(?,?,?) ON CONFLICT(k,m) DO UPDATE SET t=MIN(t,excluded.t)",[(k,m,t) for (k,m),t in up.items()])
        return alive
    def dominated(self,labels):
        rows=self._rows(v[0] for v in labels if v is not None)
        return [v is not None and any(dominates(z,(v[1],v[2])) for z in rows[v[0]]) for v in labels]

class LazyCover:
    def __init__(self,db,old):
        self.db=db;self.old=old;self.local=LocalCover(db)
        db.execute("CREATE TABLE IF NOT EXISTS v59_event_registered(gid INTEGER NOT NULL,i INTEGER NOT NULL,PRIMARY KEY(gid,i)) WITHOUT ROWID")
    def known(self,gid):
        return {i for i, in self.db.execute("SELECT i FROM v59_event_registered WHERE gid=?",(gid,))}
    def drop(self,gid):
        self.db.execute("DELETE FROM v59_event_registered WHERE gid=?",(gid,))
    def check(self,gid,ids,labels,fully_registered,known):
        # The V52 strict test never eliminates an equal label that might be self.
        # Only newly registered events enter the V59 equal-label registration.
        drop=self.old.dominated(labels)
        existing=[];new=[]
        for j,(i,v) in enumerate(zip(ids,labels)):
            if drop[j] or v is None:continue
            if fully_registered or i in known:existing.append(j)
            else:new.append(j)
        if existing:
            bad=self.local.dominated([labels[j] for j in existing])
            for j,b in zip(existing,bad):drop[j]=b
        inserted=0
        if new:
            good=self.local.register([labels[j] for j in new])
            marks=[]
            for j,keep in zip(new,good):
                drop[j]=not keep
                if keep:
                    i=int(ids[j]);known.add(i);marks.append((gid,i))
            if marks:
                self.db.executemany("INSERT OR IGNORE INTO v59_event_registered VALUES(?,?)",marks)
                inserted=len(marks)
        return drop,inserted
