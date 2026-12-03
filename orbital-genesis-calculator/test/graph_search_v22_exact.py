"""V22: V21 exact queue + post-purchase wallet and peak energy envelope."""
from graph_search_v21_exact import *
import graph_search_v21_exact as v21
import relaxation_v17 as r17
from relaxation_v22_trial import upper_curve as shared_curve

def shared_relaxation():
    # Separate cache; never overwrite the V17 bound or production database.
    import hashlib
    sig=hashlib.sha256(b"".join((ROOT/n).read_bytes() for n in ("relaxation_v22_trial.py","relaxation_v17.py","relaxation_v16.py","solve_trace_v8.py"))).hexdigest()
    path=ROOT/"bound-v22-650.npz"
    old=v21.shared_relaxation()
    if path.exists():
        with np.load(path,allow_pickle=False) as d:
            if str(d["signature"])==sig and np.array_equal(d["budget"],old.b) and d["lb"].shape==old.lb.shape:
                old.lb=np.maximum(old.lb,d["lb"]);return old
    curve=r17.upper_curve
    try:
        r17.upper_curve=shared_curve
        new=r17.Relaxation(650,cache=False)
    finally:r17.upper_curve=curve
    new.lb=np.maximum(old.lb,new.lb)
    tmp=path.with_suffix(".tmp.npz")
    np.savez_compressed(tmp,signature=sig,budget=new.b,lb=new.lb)
    tmp.replace(path)
    return new

class Search(v21.Search):
    def __init__(self,a,db):
        self.relax6=shared_relaxation()
        super().__init__(a,db)
        sig=hashlib.sha256(Path(__file__).read_bytes()+(ROOT/"relaxation_v22_trial.py").read_bytes()).hexdigest()
        old=self.meta("v22_signature")
        if old is not None and old!=sig:raise ValueError("V22 signature mismatch")
        self.setmeta("v22_signature",sig)
        self.best_name="best-route-v22"+("-"+Path(a.db).stem if a.db else "")+".json"
        self.config["mode"]="shared-energy-exact"
        for k in ("V22 scanned","V22 pruned","V22 events pruned"):self.stats.setdefault(k,0)
        self.db.commit()

    def lower(self,x):
        return max(super().lower(x),x.t+self.finish_floor(x.m)+self.relax6.value(max(x.e,x.s+spent(x.m)),x.start)-EPS)

    def shared22_event_bounds(self,x,rows):
        a=np.asarray(rows,dtype=float)
        if not len(a):return np.empty(0)
        e=np.maximum(a[:,4],a[:,0]+spent(x.m))
        return x.t+self.finish_floor(x.m)+1+a[:,1]+self.relax6.values(e,x.m)-EPS

    def event_bounds(self,x,rows):
        return np.maximum(super().event_bounds(x,rows),self.shared22_event_bounds(x,rows))

    def migrate(self):
        super().migrate()
        if self.meta("v22_migration_done"):return
        last=self.meta("v22_migration_pos") or 0
        stop=self.meta("v22_migration_stop")
        if stop is None:
            stop=self.db.execute("SELECT COALESCE(MAX(id),0) FROM work").fetchone()[0]
            self.setmeta("v22_migration_stop",stop);self.checkpoint()
        print("V22 tightening copied frontier; rank cursors preserved",last,"/",stop,flush=True)
        while True:
            self.phase="V22 migration";self.progress()
            rows=self.db.execute("SELECT id,kind,data,cur,lb FROM work WHERE id>? AND id<=? ORDER BY id LIMIT 512",(last,stop)).fetchall()
            if not rows:break
            for ident,kind,data,raw,old in rows:
                x=unpack(data);self.stats["V22 scanned"]+=1;gid=None
                if kind==0:
                    lb=self.lower(x)
                elif kind==1:
                    gid=unpack(raw)
                    # The old scalar bound remains valid; only apply the new
                    # cheap DP here. Full conditional bound on later expansion.
                    arr=self.read_events(gid)
                    rec=self.db.execute("SELECT endpos FROM rr_groups WHERE id=?",(gid,)).fetchone()
                    if rec is None:raise RuntimeError("Missing group")
                    end=rec[0];bounds=self.shared22_event_bounds(x,arr[:end])
                    alive=np.ones(len(bounds),dtype=bool)
                    for i, in self.db.execute("SELECT i FROM rr_events WHERE gid=? AND done=1 AND i<?",(gid,end)):alive[i]=False
                    self.stats["V22 events pruned"]+=int(np.count_nonzero(alive&(bounds>=self.best)))
                    lb=self.update_group_bound(x,gid,computed=(bounds,alive))
                else:raise RuntimeError("Unexpected task kind")
                if lb is None or max(old,lb)>=self.best:
                    self.remove(ident)
                    if gid is not None:self.drop_group(gid)
                    self.stats["V22 pruned"]+=1
                else:
                    lb=max(old,lb)
                    self.db.execute("UPDATE work SET p=?,lb=? WHERE id=?",(lb,lb,ident))
            last=rows[-1][0];self.setmeta("v22_migration_pos",last);self.checkpoint()
        self.setmeta("v22_migration_done",True);self.checkpoint()
        print("V22 migration complete",self.stats["V22 scanned"],"pruned",self.stats["V22 pruned"],"remaining",self.pending,flush=True)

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
    dbpath=Path(a.db or ROOT/("search-v22-exact"+suffix+".sqlite")).resolve()
    dbpath.parent.mkdir(parents=True,exist_ok=True)
    import msvcrt
    if not dbpath.exists():
        source=ROOT/("search-v21-exact"+suffix+".sqlite")
        if not source.exists():raise SystemExit("Missing V21 checkpoint; refusing to restart")
        if source.exists():
            tmp=dbpath.with_suffix(".copying")
            from contextlib import closing
            with open(str(source)+".lock","a+b") as sl:
                sl.seek(0)
                try:msvcrt.locking(sl.fileno(),msvcrt.LK_NBLCK,1)
                except OSError:raise SystemExit("请先停止V21")
                with closing(sqlite3.connect(source.resolve().as_uri()+"?mode=ro",uri=True,timeout=10)) as x,closing(sqlite3.connect(tmp)) as y:x.backup(y)
            tmp.replace(dbpath)
    with open(str(dbpath)+".lock","a+b") as lock:
        if lock.tell()==0:lock.write(b"0");lock.flush()
        lock.seek(0)
        try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise SystemExit("队列正在运行")
        with (ROOT/("search-v22-exact"+suffix+".log")).open("a",encoding="utf-8") as log:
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
                    s.save();print("V22买满37颗最快",g.fmt(s.best),"待处理",s.pending," | "+" ".join(f"{k}={v:,}" for k,v in s.stats.items()),flush=True);s.prod.close()
                db.close();sys.stdout=sys.stdout.console
if __name__=="__main__":main()
