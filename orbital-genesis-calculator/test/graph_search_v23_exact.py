"""V23: V22 production bound conditioned on purchased stars and round count."""
from graph_search_v22_exact import *
import graph_search_v22_exact as v22
from conditional_v23 import Conditional as NewConditional

class Search(v22.Search):
    def __init__(self,a,db):
        self.conditional23=NewConditional(v22.shared_relaxation())
        super().__init__(a,db)
        sig=hashlib.sha256(Path(__file__).read_bytes()+(ROOT/"conditional_v23.py").read_bytes()+(ROOT/"relaxation_v22_trial.py").read_bytes()).hexdigest()
        old=self.meta("v23_signature")
        if old is not None and old!=sig:raise ValueError("V23 signature mismatch")
        self.setmeta("v23_signature",sig)
        self.best_name="best-route-v23"+("-"+Path(a.db).stem if a.db else "")+".json"
        self.config["mode"]="conditional-shared-energy-exact"
        for k in ("V23 scanned","V23 pruned","V23 events pruned"):self.stats.setdefault(k,0)
        self.db.commit()

    def lower(self,x):
        lb=super().lower(x)
        if lb>=self.best:return lb
        B=max(x.e,x.s+spent(x.m))
        return max(lb,x.t+self.finish_floor(x.m)+self.conditional23.value(x.m,x.r,B,x.start)-EPS)

    def conditional23_bounds(self,x,rows,existing):
        a=np.asarray(rows,dtype=float)
        if not len(a):return existing
        e=np.maximum(a[:,4],a[:,0]+spent(x.m))
        base=x.t+self.finish_floor(x.m)+1+a[:,1]-EPS
        return self.conditional23.values(x.m,x.r+1,e,base,self.best,existing,parts=4)

    def event_bounds(self,x,rows):
        return self.conditional23_bounds(x,rows,super().event_bounds(x,rows))

    def migrate(self):
        super().migrate()
        if self.meta("v23_migration_done"):return
        last=self.meta("v23_migration_pos") or 0
        stop=self.meta("v23_migration_stop")
        if stop is None:
            stop=self.db.execute("SELECT COALESCE(MAX(id),0) FROM work").fetchone()[0]
            self.setmeta("v23_migration_stop",stop);self.checkpoint()
        print("V23 conditional frontier tightening; rank cursors preserved",last,"/",stop,flush=True)
        while True:
            self.phase="V23 migration";self.progress()
            rows=self.db.execute("SELECT id,kind,data,cur,lb FROM work WHERE id>? AND id<=? ORDER BY id LIMIT 256",(last,stop)).fetchall()
            if not rows:break
            for ident,kind,data,raw,old in rows:
                x=unpack(data);self.stats["V23 scanned"]+=1;gid=None
                if kind==0:lb=self.lower(x)
                elif kind==1:
                    gid=unpack(raw)
                    arr=self.read_events(gid)
                    rec=self.db.execute("SELECT endpos FROM rr_groups WHERE id=?",(gid,)).fetchone()
                    if rec is None:raise RuntimeError("Missing group")
                    end=rec[0]
                    bounds=self.conditional23_bounds(x,arr[:end],self.shared22_event_bounds(x,arr[:end]))
                    alive=np.ones(len(bounds),dtype=bool)
                    for i, in self.db.execute("SELECT i FROM rr_events WHERE gid=? AND done=1 AND i<?",(gid,end)):alive[i]=False
                    self.stats["V23 events pruned"]+=int(np.count_nonzero(alive&(bounds>=self.best)))
                    lb=self.update_group_bound(x,gid,computed=(bounds,alive))
                else:raise RuntimeError("Unexpected task kind")
                if lb is None or max(old,lb)>=self.best:
                    self.remove(ident)
                    if gid is not None:self.drop_group(gid)
                    self.stats["V23 pruned"]+=1
                else:
                    lb=max(old,lb)
                    self.db.execute("UPDATE work SET p=?,lb=? WHERE id=?",(lb,lb,ident))
            last=rows[-1][0];self.setmeta("v23_migration_pos",last);self.checkpoint()
        self.setmeta("v23_migration_done",True);self.checkpoint()
        print("V23 migration complete",self.stats["V23 scanned"],"pruned",self.stats["V23 pruned"],"remaining",self.pending,flush=True)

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
    dbpath=Path(a.db or ROOT/("search-v23-exact"+suffix+".sqlite")).resolve()
    dbpath.parent.mkdir(parents=True,exist_ok=True)
    import msvcrt
    if not dbpath.exists():
        source=ROOT/("search-v22-exact"+suffix+".sqlite")
        if not source.exists():raise SystemExit("Missing V22 checkpoint; refusing to restart")
        if source.exists():
            tmp=dbpath.with_suffix(".copying")
            from contextlib import closing
            with open(str(source)+".lock","a+b") as sl:
                sl.seek(0)
                try:msvcrt.locking(sl.fileno(),msvcrt.LK_NBLCK,1)
                except OSError:raise SystemExit("请先停止V22")
                with closing(sqlite3.connect(source.resolve().as_uri()+"?mode=ro",uri=True,timeout=10)) as x,closing(sqlite3.connect(tmp)) as y:x.backup(y)
            tmp.replace(dbpath)
    with open(str(dbpath)+".lock","a+b") as lock:
        if lock.tell()==0:lock.write(b"0");lock.flush()
        lock.seek(0)
        try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise SystemExit("队列正在运行")
        with (ROOT/("search-v23-exact"+suffix+".log")).open("a",encoding="utf-8") as log:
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
                    s.save();print("V23买满37颗最快",g.fmt(s.best),"待处理",s.pending," | "+" ".join(f"{k}={v:,}" for k,v in s.stats.items()),flush=True);s.prod.close()
                db.close();sys.stdout=sys.stdout.console
if __name__=="__main__":main()
