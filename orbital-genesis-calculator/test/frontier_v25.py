"""Resumable lazy migration. Old lower bounds remain admissible."""
import time,math
import numpy as np
from graph_search_v24_exact import unpack

class Frontier:
    def __init__(self,s):
        self.s=s;self.db=s.db
        self.cutoff=s.meta("v25_cutoff")
        if self.cutoff is None:
            self.cutoff=self.db.execute("SELECT COALESCE(MAX(id),0) FROM work").fetchone()[0]
            s.setmeta("v25_cutoff",self.cutoff)
        if "v25_fresh" not in {r[1] for r in self.db.execute("PRAGMA table_info(work)")}:
            self.db.execute("ALTER TABLE work ADD COLUMN v25_fresh INTEGER NOT NULL DEFAULT 0")
        self.where=f"v25_fresh=0 AND id<={int(self.cutoff)}"
        self.finished=bool(s.meta("v25_migration_done"))
        if not self.finished:
            self.db.execute(f"CREATE INDEX IF NOT EXISTS work_v25_stale ON work(lb,id) WHERE {self.where}")
        self.db.commit()
    def tighten(self,row):
        s=self.s
        ident,kind,data,raw,old=row
        x=unpack(data);gid=None
        s.stats["V25 migrated"]+=1
        if kind==0:lb=s.lower(x)
        elif kind==1:
            gid=unpack(raw)
            rec=self.db.execute("SELECT endpos FROM rr_groups WHERE id=?",(gid,)).fetchone()
            if rec is None:raise RuntimeError("Missing group")
            end=rec[0]
            bounds,alive=s.remaining(x,gid,end=end)
            s.stats["V25 events excluded"]+=int(np.count_nonzero(alive&(bounds>=s.best)))
            lb=s.update_group_bound(x,gid,computed=(bounds,alive))
        else:raise RuntimeError("Unexpected work kind")
        if lb is None or max(old,lb)>=s.best:
            s.remove(ident)
            if gid is not None:s.drop_group(gid)
            s.stats["V25 pruned"]+=1
            return False
        lb=max(old,lb)
        self.db.execute("UPDATE work SET p=CASE WHEN p<0 THEN p ELSE ? END,lb=?,v25_fresh=1 WHERE id=?",(lb,lb,ident))
        return True
    def refine(self,blocked=(),limit=128,seconds=.075):
        if self.finished or limit<=0:return 0
        start=time.monotonic()
        rows=self.db.execute(f"SELECT id,kind,data,cur,lb FROM work WHERE {self.where} ORDER BY lb,id LIMIT ?",(limit+len(blocked),)).fetchall()
        if not rows:
            self.finished=True
            self.s.setmeta("v25_migration_done",True)
            self.db.execute("DROP INDEX IF EXISTS work_v25_stale")
            print("V25 lazy migration complete",flush=True)
            return 0
        done=0
        for row in rows:
            if row[0] in blocked:continue
            self.tighten(row);done+=1
            if done>=limit or (done and time.monotonic()-start>=seconds):break
        return done
    def select(self,kind,oldest,blocked):
        # Re-select after tightening priority. Any untouched task retains
        # its original conservative scalar certificate.
        order="id" if oldest else "p,id"
        while True:
            rows=self.db.execute(f"SELECT id FROM work WHERE kind=? ORDER BY {order} LIMIT ?",(kind,len(blocked)+1)).fetchall()
            ident=next((r[0] for r in rows if r[0] not in blocked),None)
            if ident is None:return None
            row=self.db.execute("SELECT id,p,kind,data,cur,lb,v25_fresh FROM work WHERE id=?",(ident,)).fetchone()
            if row is None:continue
            if not self.finished and ident<=self.cutoff and not row[6]:
                self.tighten((ident,row[2],row[3],row[4],row[5]))
                continue
            return row[:5]
