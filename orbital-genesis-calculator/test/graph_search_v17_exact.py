"""V17: joint Steiner cost + parent-conditional bound.
Continues a stopped V16 checkpoint COPY; no changes to running V16.
"""
from graph_search_v16_exact import *
import graph_search_v16_exact as v16
from relaxation_v17 import Relaxation as SteinerRelaxation
from conditional_v17 import Conditional
class Search(v16.Search):
    def __init__(self,a,db):
        self.relax3=SteinerRelaxation(650)
        self.conditional=Conditional(self.relax3)
        self.active_cap=None
        super().__init__(a,db)
        sig=hashlib.sha256(Path(__file__).read_bytes()+(ROOT/"relaxation_v17.py").read_bytes()+(ROOT/"conditional_v17.py").read_bytes()).hexdigest()
        old=self.meta("v17_signature")
        if old is not None and old!=sig:raise ValueError("V17下界版本不同，使用新的队列")
        self.setmeta("v17_signature",sig)
        self.best_name="best-route-v17"+("-"+Path(a.db).stem if a.db else "")+".json"
        self.config["mode"]="steiner-conditional-exact"
        for k in ("V17迁移排除任务","V17迁移排除奖励","V17迁移扫描任务","V17预算收缩","V17条件包络","V17包络复用"):
            self.stats.setdefault(k,0)
        self.db.commit()
    def lower(self,x):
        B=max(x.e,x.s+spent(x.m))
        return max(super().lower(x),x.t+self.finish_floor(x.m)+self.relax3.value(B,x.start)-EPS)
    def event_bounds(self,x,rows):
        a=np.asarray(rows,dtype=float)
        if not len(a):return np.empty(0)
        e=np.maximum(a[:,4],a[:,0]+spent(x.m))
        base=x.t+self.finish_floor(x.m)+1+a[:,1]-EPS
        b=np.maximum(super().event_bounds(x,rows),base+self.relax3.values(e,x.m))
        before=self.conditional.calls;hits=self.conditional.hits
        b=self.conditional.values(x.m,x.r+1,e,base,self.best,b,parts=4)
        if hasattr(self,"stats"):
            self.stats["V17条件包络"]=self.stats.get("V17条件包络",0)+self.conditional.calls-before
            self.stats["V17包络复用"]=self.stats.get("V17包络复用",0)+self.conditional.hits-hits
        return b
    def consume(self,x,kind,row,m,c,o):
        # Event bound was already checked by expand. Avoid recomputing
        # a separate conditional envelope for each concrete purchase set.
        return v12.Search.consume(self,x,kind,row,m,c,o)
    def expand(self,x,p,kind,gid):
        row=self.db.execute("SELECT maxbudget,endpos FROM rr_groups WHERE id=?",(gid,)).fetchone()
        if row is None:return
        mx,end=row
        arr=self.read_events(gid)
        bounds,alive=self.remaining(x,gid,arr,end)
        alive &= bounds<self.best
        if not np.any(alive):
            self.drop_group(gid);return
        cap=min(mx,math.floor(float(np.max(arr[:end,0][alive]))))
        # Deterministic event partitions and a nonincreasing incumbent
        # guarantee that the surviving maximum budget cannot increase.
        if cap<mx:
            self.db.execute("UPDATE rr_groups SET maxbudget=? WHERE id=?",(cap,gid))
            self.stats["V17预算收缩"]+=1
        super().expand(x,p,kind,gid)

    def migrate(self):
        if self.meta("v17_migration_done"):return
        last=self.meta("v17_migration_pos") or 0
        stop=self.meta("v17_migration_stop")
        if stop is None:
            stop=self.db.execute("SELECT COALESCE(MAX(id),0) FROM work").fetchone()[0]
            self.setmeta("v17_migration_stop",stop);self.checkpoint()
        print("V17保留原游标，分批收紧既有前沿",last,"/",stop,flush=True)
        while True:
            self.phase="V17前沿收紧";self.progress()
            rows=self.db.execute("SELECT id,kind,data,cur,lb FROM work WHERE id>? AND id<=? ORDER BY id LIMIT 512",(last,stop)).fetchall()
            if not rows:break
            for ident,kind,data,raw,old in rows:
                x=unpack(data);self.stats["V17迁移扫描任务"]+=1
                if kind==0:lb=self.lower(x);gid=None
                elif kind==1:
                    gid=unpack(raw)
                    bounds,alive=self.remaining(x,gid)
                    self.stats["V17迁移排除奖励"]+=int(np.count_nonzero(alive&(bounds>=self.best)))
                    # Preserve existing event indices and rank cursors.
                    lb=self.update_group_bound(x,gid,computed=(bounds,alive))
                else:raise RuntimeError("非37星任务")
                if lb is None or max(old,lb)>=self.best:
                    self.remove(ident)
                    if gid is not None:self.drop_group(gid)
                    self.stats["V17迁移排除任务"]+=1
                else:
                    lb=max(old,lb)
                    self.db.execute("UPDATE work SET p=?,lb=? WHERE id=?",(lb,lb,ident))
            last=rows[-1][0];self.setmeta("v17_migration_pos",last);self.checkpoint()
        self.setmeta("v17_migration_done",True);self.checkpoint()
        print("V17迁移完成",self.stats["V17迁移扫描任务"],"排除任务",self.stats["V17迁移排除任务"],"排除奖励",self.stats["V17迁移排除奖励"],"剩余",self.pending,flush=True)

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
    dbpath=Path(a.db or ROOT/("search-v17-exact"+suffix+".sqlite")).resolve()
    dbpath.parent.mkdir(parents=True,exist_ok=True)
    import msvcrt
    if not dbpath.exists():
        source=ROOT/("search-v16-exact"+suffix+".sqlite")
        if source.exists():
            tmp=dbpath.with_suffix(".copying")
            from contextlib import closing
            with open(str(source)+".lock","a+b") as sl:
                sl.seek(0)
                try:msvcrt.locking(sl.fileno(),msvcrt.LK_NBLCK,1)
                except OSError:raise SystemExit("请先停止V16")
                with closing(sqlite3.connect(source.resolve().as_uri()+"?mode=ro",uri=True,timeout=10)) as x,closing(sqlite3.connect(tmp)) as y:x.backup(y)
            tmp.replace(dbpath)
    with open(str(dbpath)+".lock","a+b") as lock:
        if lock.tell()==0:lock.write(b"0");lock.flush()
        lock.seek(0)
        try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise SystemExit("队列正在运行")
        with (ROOT/("search-v17-exact"+suffix+".log")).open("a",encoding="utf-8") as log:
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
                    s.save();print("V17买满37颗最快",g.fmt(s.best),"待处理",s.pending," | "+" ".join(f"{k}={v:,}" for k,v in s.stats.items()),flush=True);s.prod.close()
                db.close();sys.stdout=sys.stdout.console
if __name__=="__main__":main()
