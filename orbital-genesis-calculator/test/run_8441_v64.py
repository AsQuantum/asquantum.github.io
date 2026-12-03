"""V64 partitioned best-first execution, asynchronous catalog expansion,
transaction-local batched writes. The authoritative queue remains one SQLite
transaction; every in-flight task keeps its work row until acknowledgment.
"""
import os,sys,time,hashlib
from collections import OrderedDict,defaultdict
import run_8441_v63 as v63
import scheduler_8441_proof_v64 as scheduler
from graph_search_v25_exact import pack,unpack,ALL
from parallel_catalog_8441_v64 import ParallelCatalog,prefetch_expansions
from rank_batch_v26 import ranks
from event_frontier_8441_v64 import EventFrontier

class Search(v63.Search):
    def __init__(self,a,db):
        self._ready64=False;self._batch64=None
        self._cat64=OrderedDict();self._rank64=OrderedDict();self._catjobs64={};self._catpending64=set();self._catnext64=0.;self._cattime64={}
        self._shards64=max(2,min(32,int(os.getenv("SOLVER_SEARCH_SHARDS","8"))))
        self._rr64=0;self._dispatch64=0;self._next_partition64=0.
        self._window64=max(0.,min(.1,float(os.getenv("SOLVER_SHARD_WINDOW",".025"))))
        super().__init__(a,db)
        if "v64_owner" not in {r[1] for r in db.execute("PRAGMA table_info(work)")}:
            db.execute("ALTER TABLE work ADD COLUMN v64_owner INTEGER NOT NULL DEFAULT -1")
        db.execute("CREATE INDEX IF NOT EXISTS v64_owner_priority ON work(v64_owner,p,id) WHERE v64_owner>=0")
        oldshards=self.meta("v64_shards")
        if oldshards is not None:self._shards64=int(oldshards)
        self.setmeta("v64_shards",self._shards64)
        self.catalog=ParallelCatalog(self.catalog,self)
        self.events26=EventFrontier(self)
        self._ready64=True
        self._last64=time.monotonic()
        self._names64=("V64 catalog hits","V64 catalog misses","V64 catalog jobs","V64 catalog rows","V64 local dispatch","V64 partition assigned","V64 write batches","V64 batched children","V64 rank plans","V64 rank hits")
        for k in self._names64:self.stats.setdefault(k,0)
        self._prev64={k:self.stats[k] for k in self._names64}
        super().checkpoint()
        print(f"V64 state owners {self._shards64}; parallel catalog; atomic batched writes; priority window {self._window64:g}s",flush=True)
    def owner64(self,x):
        return int.from_bytes(hashlib.blake2b(self.statekey(x),digest_size=8).digest(),"little")%self._shards64
    def put(self,p,kind,x,cur=None):
        prev=getattr(self,"pending",0)
        result=super().put(p,kind,x,cur)
        if getattr(self,"_ready64",False) and self.pending>prev:
            self.db.execute("UPDATE work SET v64_owner=? WHERE id=last_insert_rowid()",(self.owner64(x),))
        return result
    def _assign64(self,ident,blob=None):
        if blob is None:
            row=self.db.execute("SELECT data FROM work WHERE id=?",(ident,)).fetchone()
            if row is None:return -1
            blob=row[0]
        owner=self.owner64(unpack(blob))
        self.db.execute("UPDATE work SET v64_owner=? WHERE id=? AND v64_owner<0",(owner,ident))
        self.stats["V64 partition assigned"]+=1
        return owner
    def _head64(self,blocked,full):
        # Unmigrated (-1) rows and blocked jobs still belong to the global
        # queue. Never report the minimum of just assigned partitions.
        now=time.monotonic()
        if now>=getattr(self,"_next_partition64",0.):
            self._next_partition64=now+.5
            # Populate local queues ahead of dispatch, with bounded migration
            # cost. No expensive scan of the millions of distant old rows.
            near=self.db.execute("SELECT id,data,v64_owner FROM work ORDER BY p,id LIMIT 128").fetchall()
            assignments=[(self.owner64(unpack(blob)),ident) for ident,blob,owner in near if owner<0]
            if assignments:
                self.db.executemany("UPDATE work SET v64_owner=? WHERE id=? AND v64_owner<0",assignments)
                self.stats["V64 partition assigned"]+=len(assignments)
        cursor=self.db.execute("SELECT id,p,kind,v64_owner FROM work ORDER BY p,id")
        try:head=next((r for r in cursor if r[0] not in blocked),None)
        finally:cursor.close()
        if head is None:return None
        ident,p,kind,owner=head
        if owner<0:owner=self._assign64(ident)
        self._dispatch64+=1
        if self._dispatch64%4!=0 or not self._window64:return ident,p,kind
        # Bounded work sharing from a local ordered partition. Three out of
        # four dispatches stay globally strict; no starvation by speculation.
        shard=self._rr64%self._shards64;self._rr64+=1
        c=self.db.execute("SELECT id,p,kind FROM work WHERE v64_owner>=0 AND v64_owner=? AND p<=? ORDER BY p,id LIMIT 48",(shard,p+self._window64))
        try:alt=next((r for r in c if r[0] not in blocked and (not full or r[2]==1)),None)
        finally:c.close()
        if alt is not None and alt[0]!=ident:
            self.stats["V64 local dispatch"]+=1;return alt
        return ident,p,kind
    def _catalog64_poll(self,pool,ncalc):
        for f,jobs in list(self._catjobs64.items()):
            if not f.done():continue
            self._catjobs64.pop(f,None)
            self._catpending64.difference_update(j[0] for j in jobs)
            try:results,rankplans=f.result()
            except Exception:continue
            for key,plan in results:self._cat64[key]=plan;self._cat64.move_to_end(key)
            self.stats["V64 catalog rows"]+=len(results)
            for key,plan in rankplans:self._rank64[key]=plan;self._rank64.move_to_end(key)
            self.stats["V64 rank plans"]+=len(rankplans)
        while len(self._cat64)>4096:self._cat64.popitem(last=False)
        while len(self._rank64)>1024:self._rank64.popitem(last=False)
        now=time.monotonic()
        # Share the physics pool dynamically with V61 cover prefetch.
        slots=min(2,max(0,self.args.workers-2-ncalc-len(self._jobs61)))-len(self._catjobs64)
        if slots<=0 or now<self._catnext64 or not self._db61:return
        self._catnext64=now+.15
        rows=self.db.execute("SELECT id,data,cur,v64_owner FROM work WHERE kind=1 ORDER BY p,id LIMIT 96").fetchall()
        cached={cid for cid,t in self._cattime64.items() if now-t<.75};todo=defaultdict(list);seen=set()
        if len(self._cattime64)>4096:self._cattime64={cid:t for cid,t in self._cattime64.items() if now-t<.75}
        gids=[unpack(raw) for ident,blob,raw,owner in rows]
        links={}
        if gids:
            sql="SELECT l.gid,c.id,c.parent,c.phase,c.epoch FROM v18_links l JOIN v18_catalogs c ON c.id=l.cid WHERE l.gid IN ("+",".join("?" for _ in gids)+")"
            links={r[0]:r[1:] for r in self.db.execute(sql,gids)}
        for ident,blob,raw,owner in rows:
            gid=unpack(raw)
            rec=links.get(gid)
            if not rec or rec[0] in seen or rec[0] in cached or rec[0] in self._catpending64:continue
            # Completely expanded catalogs do not consume worker slots.
            if owner<0:owner=self._assign64(ident,blob)
            seen.add(rec[0]);todo[owner].append((*rec,gid))
            if len(seen)>=slots*8:break
        # Assign entire catalog jobs to an ownership partition, then let the
        # idle worker pool steal the next available partition batch.
        for shard,jobs in sorted(todo.items(),key=lambda z:-len(z[1])):
            if slots<=0:break
            part=tuple(jobs[:8]);f=pool.submit(prefetch_expansions,self._db61,part,96)
            self._catjobs64[f]=part;self._catpending64.update(j[0] for j in part)
            for j in part:self._cattime64[j[0]]=now
            self.stats["V64 catalog jobs"]+=len(part);slots-=1
    def ranks64(self,db,cid,budget,last,limit):
        key=(cid,budget,last)
        hit=self._rank64.get(key)
        if hit is not None and limit<=129:
            self.stats["V64 rank hits"]+=1
            self._rank64.move_to_end(key)
            return hit[:limit]
        return ranks(db,cid,budget,last,limit)
    def _cover61_poll(self,pool,ncalc):
        # Reserve one worker for catalog work while cover remains productive.
        old=self._workers61
        available=max(0,self.args.workers-2-ncalc-len(self._catjobs64))
        catalog_heavy=self._profile58.get("catalog growth",0.)>1.2*self._profile58.get("cover bulk strict",0.)
        reserve=min(2 if catalog_heavy else 1,max(0,available-1))
        self._workers61=min(old,max(0,available-reserve))
        try:super()._cover61_poll(pool,ncalc+len(self._catjobs64))
        finally:self._workers61=old
        self._catalog64_poll(pool,ncalc)
    def _insert_child58(self,x,k,seed,history,lb):
        if self._batch64 is None:return super()._insert_child58(x,k,seed,history,lb)
        if lb>=self.best:
            self.stats["松弛状态剪枝"]+=1;return
        if history:x.hist=history()
        owner=self.owner64(x)
        self._batch64.append((owner,k,x.t,-1000.-x.r if seed else lb,pack(x),lb))
    def _flush_children58(self):
        if not self._children58 or not getattr(self,"_ready64",False) or self._batch64 is not None:
            return super()._flush_children58()
        self._batch64=[]
        try:
            super()._flush_children58()
            rows=self._batch64
            if rows:
                t=time.perf_counter()
                # State equivalence still uses full keys, never hashes.
                # Reorder only unique staged keys from V63's same-key barrier.
                rows.sort(key=lambda r:(r[0],r[1]))
                self.db.executemany("INSERT INTO seen VALUES(?,?) ON CONFLICT(k) DO UPDATE SET t=excluded.t",[(k,t0) for owner,k,t0,p,data,lb in rows])
                self.db.executemany("INSERT INTO work(p,kind,data,cur,lb,v64_owner) VALUES(?,0,?,NULL,?,?)",[(p,data,lb,owner) for owner,k,t0,p,data,lb in rows])
                for owner,k,t0,p,data,lb in rows:self.remember(k,t0)
                self.pending+=len(rows);self.counts[0]+=len(rows);self.stats["入队"]+=len(rows)
                self.stats["V64 write batches"]+=1;self.stats["V64 batched children"]+=len(rows)
                self._record58("child SQLite",time.perf_counter()-t)
        finally:self._batch64=None
    def progress(self,force=False):
        super().progress(force)
        if not getattr(self,"_ready64",False) or time.monotonic()-self._last64<30:return
        now={k:self.stats.get(k,0) for k in self._names64}
        d={k:now[k]-self._prev64[k] for k in now}
        print(f"  V64 partitions | assigned {d['V64 partition assigned']:,} / local dispatch {d['V64 local dispatch']:,} | catalog worker jobs {d['V64 catalog jobs']:,}, plans {d['V64 catalog rows']:,}, hits {d['V64 catalog hits']:,}, fallback {d['V64 catalog misses']:,} | rank plans {d['V64 rank plans']:,}, hits {d['V64 rank hits']:,} | child writes {d['V64 batched children']:,}/{d['V64 write batches']:,} batches | global durable proof includes all owners and in-flight rows",flush=True)
        self._prev64=now;self._last64=time.monotonic()
    def run_queue(self):
        self.migrate();self.root_prepass()
        print("V64 active partition scheduler",flush=True)
        return scheduler.run(self)

if __name__=="__main__":
    if "--kernel-check" in sys.argv:
        from check_8441_v64 import check
        check()
    else:
        v63.v62.v61.v60.v59.v58.v56.v55.v54.run(base=Search,scheduler_module=scheduler,version=52)
