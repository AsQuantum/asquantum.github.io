"""V18: share exact combination catalogs between all equivalent parent groups.
No new pruning assumptions; keep V17 bounds and every event rank cursor.
"""
from graph_search_v17_exact import *
import graph_search_v17_exact as v17
from shared_catalog_v18 import Catalog
class Search(v17.Search):
    def __init__(self,a,db):
        self.catalog=None;self.group_catalog={}
        super().__init__(a,db)
        sig=hashlib.sha256(Path(__file__).read_bytes()+(ROOT/"shared_catalog_v18.py").read_bytes()).hexdigest()
        old=self.meta("v18_signature")
        if old is not None and old!=sig:raise ValueError("V18组合库版本不同，请使用独立队列")
        self.setmeta("v18_signature",sig)
        self.best_name="best-route-v18"+("-"+Path(a.db).stem if a.db else "")+".json"
        self.config["mode"]="shared-catalog-exact"
        self.catalog=Catalog(db,self.combo_score)
        self.db.execute("CREATE TABLE IF NOT EXISTS v18_links(gid INTEGER PRIMARY KEY,cid INTEGER NOT NULL)")
        for k in ("V18共享库新建","V18共享库复用","V18旧组合导入","V18冗余组合释放","V18共享库新增组合","V18共享库展开"):
            self.stats.setdefault(k,0)
        self.db.commit()
    def catalog_for(self,gid,parent=None,phase=None,epoch=None):
        cid=self.group_catalog.get(gid)
        if cid is not None:return cid
        link=self.db.execute("SELECT cid FROM v18_links WHERE gid=?",(gid,)).fetchone()
        if link:
            cid=link[0]
        else:
            rec=self.db.execute("SELECT parent,phase,epoch,maxbudget FROM rr_groups WHERE id=?",(gid,)).fetchone()
            if rec is None:raise RuntimeError("缺失组合组")
            parent,phase,epoch,mx=rec
            old=self.catalog.created;reuse=self.catalog.reuse
            cid=self.catalog.get(parent,phase,epoch)
            self.stats["V18共享库新建"]+=self.catalog.created-old
            self.stats["V18共享库复用"]+=self.catalog.reuse-reuse
            if self.catalog.created>old:
                # An expanded old row contains every legal immediate child
                # up to its former cap, which cannot be below its current cap.
                # For later budget extensions, resume at cap+1. Unexpanded
                # rows conservatively resume at c+1 (all prices positive).
                before=self.db.total_changes
                self.db.execute("""INSERT OR IGNORE INTO v18_sets(cid,mask,c,n,score,purchase,nextcost)
                  SELECT ?,mask,c,n,score,purchase,CASE WHEN expanded=1 THEN MAX(c+1,?+1) ELSE c+1 END
                  FROM rr_sets WHERE gid=?""",(cid,mx,gid))
                self.stats["V18旧组合导入"]+=self.db.total_changes-before
            # The durable rank cursor is the tuple (score,n,c,mask), not a
            # row ID. Every original rank can be regenerated from the shared
            # catalog. Discard only the redundant per-group catalog in COPY.
            before=self.db.total_changes
            self.db.execute("DELETE FROM rr_sets WHERE gid=?",(gid,))
            self.stats["V18冗余组合释放"]+=self.db.total_changes-before
            self.db.execute("INSERT INTO v18_links VALUES(?,?)",(gid,cid))
        if len(self.group_catalog)>=100000:self.group_catalog.clear()
        self.group_catalog[gid]=cid
        return cid
    def grow_one(self,gid,parent,phase,mx,budget,kind,epoch):
        if kind!=1:raise RuntimeError("V18只搜索37星")
        cid=self.catalog_for(gid,parent,phase,epoch)
        a,b=self.catalog.edges,self.catalog.expanded
        pending=self.catalog.grow(cid,parent,phase,epoch,min(mx,budget),limit=8)
        self.stats["V18共享库新增组合"]+=self.catalog.edges-a
        self.stats["V18共享库展开"]+=self.catalog.expanded-b
        self.stats["缓存组合"]+=self.catalog.edges-a
        self.stats["展开组合"]+=self.catalog.expanded-b
        return pending
    def next_rank(self,gid,budget,last):
        return self.catalog.rank(self.catalog_for(gid),budget,last)
    def drop_group(self,gid):
        if self.catalog is not None:
            self.group_catalog.pop(gid,None)
            self.db.execute("DELETE FROM v18_links WHERE gid=?",(gid,))
        super().drop_group(gid)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--watermark",type=int,default=2048)
    p.add_argument("--write-batch",type=int,default=32)
    p.add_argument("--seconds",type=float,default=0);p.add_argument("--workers",type=int,default=min(6,max(1,(os.cpu_count() or 2)//2)))
    p.add_argument("--entry-mode",choices=("current","ever","any"),default="current")
    p.add_argument("--manual-challenge",action="store_true");p.add_argument("--no-jump",action="store_true")
    p.add_argument("--max-rounds",type=int,default=0);p.add_argument("--batch",type=int,default=32);p.add_argument("--cache-size",type=int,default=128)
    p.add_argument("--db");p.add_argument("--cache-db");p.add_argument("--test-only",action="store_true")
    a=p.parse_args()
    if a.test_only:
        import graph_search_v8 as v8
        v8.tests();return
    if not 1<=a.workers<=61 or a.batch<1 or a.watermark<32 or not 1<=a.write_batch<=256:p.error("workers 1..61, batch >=1")
    suffix=("-manual" if a.manual_challenge else "")+("-"+a.entry_mode if a.entry_mode!="current" else "")
    dbpath=Path(a.db or ROOT/("search-v18-exact"+suffix+".sqlite")).resolve()
    dbpath.parent.mkdir(parents=True,exist_ok=True)
    import msvcrt
    if not dbpath.exists():
        source=ROOT/("search-v17-exact"+suffix+".sqlite")
        if source.exists():
            tmp=dbpath.with_suffix(".copying")
            from contextlib import closing
            with open(str(source)+".lock","a+b") as sl:
                sl.seek(0)
                try:msvcrt.locking(sl.fileno(),msvcrt.LK_NBLCK,1)
                except OSError:raise SystemExit("请先停止V17")
                with closing(sqlite3.connect(source.resolve().as_uri()+"?mode=ro",uri=True,timeout=10)) as x,closing(sqlite3.connect(tmp)) as y:x.backup(y)
            tmp.replace(dbpath)
    with open(str(dbpath)+".lock","a+b") as lock:
        if lock.tell()==0:lock.write(b"0");lock.flush()
        lock.seek(0)
        try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise SystemExit("队列正在运行")
        with (ROOT/("search-v18-exact"+suffix+".log")).open("a",encoding="utf-8") as log:
            sys.stdout=g.Tee(log,sys.stdout);db=sqlite3.connect(dbpath,timeout=60)
            db.execute("PRAGMA journal_mode=WAL");db.execute("PRAGMA synchronous=FULL")
            s=None
            try:
                s=Search(a,db);s.init_bound();s.run_queue()
            except KeyboardInterrupt:
                db.rollback()
                if s:
                    s.pending=db.execute("SELECT count(*) FROM work").fetchone()[0];s.checkpoint()
                print("已暂停，未完成任务保留",flush=True)
            finally:
                if s:
                    s.save();print("V18买满37颗最快",g.fmt(s.best),"待处理",s.pending," | "+" ".join(f"{k}={v:,}" for k,v in s.stats.items()),flush=True);s.prod.close()
                db.close();sys.stdout=sys.stdout.console
if __name__=="__main__":main()
