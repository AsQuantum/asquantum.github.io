"""V16: reset-aware relaxation and persistent frontier tightening.
Migrates a COPY of the stopped V15 database. No heuristic branch deletion.
"""
from graph_search_v15_exact import *
import graph_search_v15_exact as v15
from relaxation_v16 import Relaxation as ResetRelaxation
from functools import lru_cache
class Search(v15.Search):
    def __init__(self,a,db):
        self.relax2=ResetRelaxation(1800)
        self.certifying=False
        super().__init__(a,db)
        self.best_name="best-route-v16"+("-"+Path(a.db).stem if a.db else "")+".json"
        self.config["mode"]="reset-aware-exact"
        sig=hashlib.sha256(Path(__file__).read_bytes()+(ROOT/"relaxation_v16.py").read_bytes()).hexdigest()
        old=self.meta("v16_signature")
        if old is not None and old!=sig:raise ValueError("V16下界版本不同，使用新的队列")
        self.setmeta("v16_signature",sig)
        for k in ("V16迁移排除任务","V16迁移排除奖励","V16迁移扫描任务","V16动态奖励排除","V16动态下界提升"):
            self.stats.setdefault(k,0)
        self.db.commit()
    def lower(self,x):
        B=max(x.e,x.s+spent(x.m))
        return x.t+self.finish_floor(x.m)+max(self.relax.value(B),self.relax2.value(B,x.start))-EPS
    def event_bounds(self,x,rows):
        a=np.asarray(rows,dtype=float)
        if not len(a):return np.empty(0)
        e=np.maximum(a[:,4],a[:,0]+spent(x.m))
        return x.t+self.finish_floor(x.m)+1+a[:,1]+np.maximum(self.relax.values(e),self.relax2.values(e,x.m))-EPS
    def remaining(self,x,gid,arr=None,end=None):
        if arr is None:arr=self.read_events(gid)
        if end is None:
            row=self.db.execute("SELECT endpos FROM rr_groups WHERE id=?",(gid,)).fetchone()
            if row is None:return np.empty(0),np.empty(0,dtype=bool)
            end=row[0]
        bounds=self.event_bounds(x,arr[:end])
        alive=np.ones(len(bounds),dtype=bool)
        # Explicitly completed reward cursors never return to the search.
        for i, in self.db.execute("SELECT i FROM rr_events WHERE gid=? AND done=1 AND i<?",(gid,end)):
            alive[i]=False
        return bounds,alive
    def update_group_bound(self,x,gid,arr=None,end=None,computed=None):
        bounds,alive=self.remaining(x,gid,arr,end) if computed is None else computed
        expired=np.flatnonzero(alive&(bounds>=self.best))
        if len(expired):
            # The bound and incumbent are durable; excluded events remain
            # implicitly excluded after restart, without millions of rows.
            alive[expired]=False
        if not np.any(alive):return None
        lb=float(np.min(bounds[alive]))
        old=self.db.execute("SELECT lb FROM v15_group_bounds WHERE gid=?",(gid,)).fetchone()
        if old:
            lb=max(lb,old[0])
            self.stats["V16动态下界提升"]+=int(lb>old[0]+1e-8)
        self.db.execute("INSERT INTO v15_group_bounds VALUES(?,?) ON CONFLICT(gid) DO UPDATE SET lb=excluded.lb",(gid,lb))
        return lb
    def migrate(self):
        if self.meta("v16_migration_done"):return
        last=self.meta("v16_migration_pos") or 0
        stop=self.meta("v16_migration_stop")
        if stop is None:
            stop=self.db.execute("SELECT COALESCE(MAX(id),0) FROM work").fetchone()[0]
            self.setmeta("v16_migration_stop",stop);self.checkpoint()
        print("V16保留原游标，分批收紧既有前沿",last,"/",stop,flush=True)
        while True:
            self.phase="V16前沿收紧";self.progress()
            rows=self.db.execute("SELECT id,kind,data,cur,lb FROM work WHERE id>? AND id<=? ORDER BY id LIMIT 512",(last,stop)).fetchall()
            if not rows:break
            for ident,kind,data,raw,old in rows:
                x=unpack(data);self.stats["V16迁移扫描任务"]+=1
                if kind==0:lb=self.lower(x);gid=None
                elif kind==1:
                    gid=unpack(raw)
                    bounds,alive=self.remaining(x,gid)
                    self.stats["V16迁移排除奖励"]+=int(np.count_nonzero(alive&(bounds>=self.best)))
                    # Preserve existing event indices and rank cursors.
                    lb=self.update_group_bound(x,gid,computed=(bounds,alive))
                else:raise RuntimeError("非37星任务")
                if lb is None or max(old,lb)>=self.best:
                    self.remove(ident)
                    if gid is not None:self.drop_group(gid)
                    self.stats["V16迁移排除任务"]+=1
                else:
                    lb=max(old,lb)
                    self.db.execute("UPDATE work SET p=?,lb=? WHERE id=?",(lb,lb,ident))
            last=rows[-1][0];self.setmeta("v16_migration_pos",last);self.checkpoint()
        self.setmeta("v16_migration_done",True);self.checkpoint()
        print("V16迁移完成",self.stats["V16迁移扫描任务"],"排除任务",self.stats["V16迁移排除任务"],"排除奖励",self.stats["V16迁移排除奖励"],"剩余",self.pending,flush=True)
    def put(self,p,kind,x,cur=None):
        if not getattr(self,"ready_lb",False):
            return super().put(p,kind,x,cur)
        if kind==0:
            if p>=0:p=self.lower(x)
        elif kind==1:
            row=self.db.execute("SELECT lb FROM v15_group_bounds WHERE gid=?",(cur,)).fetchone()
            if row:p=row[0]
            else:p=float(np.min(self.event_bounds(x,self.read_events(cur))))
        return super().put(p,kind,x,cur)
    def expand(self,x,p,kind,gid):
        rec=self.db.execute("SELECT parent,phase,maxbudget,lap,pos,endpos,epoch FROM rr_groups WHERE id=?",(gid,)).fetchone()
        if rec is None:return
        parent,phase,mx,lap,pos,end,epoch=rec
        arr=self.read_events(gid)
        bounds,alive=self.remaining(x,gid,arr,end)
        alive &= bounds<self.best
        self.stats["扩展批次"]+=1
        for it in range(self.args.batch):
            if it%16==0:self.progress()
            # Includes lap 1: migration may already mark some rows done.
            while pos<end and not alive[pos]:pos+=1
            if pos>=end:
                if not np.any(alive):self.drop_group(gid);return
                lap+=1;pos=0;self.stats["完成轮询圈"]+=1
                break
            i=pos;row=tuple(map(float,arr[i]));b=min(mx,math.floor(row[0]))
            self.phase=f"坍缩第{lap}圈 | 星尘{row[2]:.3g} | 组{i+1}/{end}"
            if bounds[i]>=self.best:
                self.db.execute("INSERT INTO rr_events(gid,i,done) VALUES(?,?,1) ON CONFLICT(gid,i) DO UPDATE SET done=1",(gid,i));alive[i]=False;pos=i+1
                self.stats["V16动态奖励排除"]+=1;continue
            if self.grow_one(gid,parent,phase,mx,b,kind,epoch):continue
            old=self.db.execute("SELECT last FROM rr_events WHERE gid=? AND i=?",(gid,i)).fetchone()
            last=unpack(old[0]) if old and old[0] is not None else None
            item=self.next_rank(gid,b,last);pos=i+1
            if item is None:
                self.db.execute("INSERT INTO rr_events(gid,i,done) VALUES(?,?,1) ON CONFLICT(gid,i) DO UPDATE SET done=1",(gid,i))
                alive[i]=False;self.stats["结束奖励组"]+=1;continue
            sc,nn,c,m,raw=item
            self.db.execute("INSERT INTO rr_events(gid,i,last) VALUES(?,?,?) ON CONFLICT(gid,i) DO UPDATE SET last=excluded.last",(gid,i,pack((sc,nn,c,m))))
            self.stats["排名复用"]+=1
            self.consume(x,kind,row,m,c,unpack(raw))
        self.db.execute("UPDATE rr_groups SET lap=?,pos=?,endpos=? WHERE id=?",(lap,pos,end,gid))
        if self.update_group_bound(x,gid,arr,end) is None:self.drop_group(gid);return
        self.put(p,kind,x,gid)
    def checkpoint(self):
        # Only report a lower bound at a transaction boundary. During expand
        # the current group is temporarily removed from work.
        super().checkpoint()
        if getattr(self,"ready_lb",False):
            v=self.db.execute("SELECT MIN(lb) FROM work").fetchone()[0]
            self.cert_lb=min(self.best,v) if v is not None else self.best
    def progress(self,force=False):
        if force or time.monotonic()-self.last>=10:
            lb=getattr(self,"cert_lb",0.)
            print("已提交前沿下界",g.fmt(max(0.,lb)),"上界",g.fmt(self.best),"差距",f"{max(0.,self.best-lb):.3f}s","普通",self.counts[0],"坍缩生成",self.counts[1],flush=True)
        v6.QueueSearch.progress(self,force)
    def run_queue(self):
        self.migrate()
        super().run_queue()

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
    dbpath=Path(a.db or ROOT/("search-v16-exact"+suffix+".sqlite")).resolve()
    dbpath.parent.mkdir(parents=True,exist_ok=True)
    import msvcrt
    if not dbpath.exists():
        source=ROOT/("search-v15-exact"+suffix+".sqlite")
        if source.exists():
            tmp=dbpath.with_suffix(".copying")
            from contextlib import closing
            with open(str(source)+".lock","a+b") as sl:
                sl.seek(0)
                try:msvcrt.locking(sl.fileno(),msvcrt.LK_NBLCK,1)
                except OSError:raise SystemExit("请先停止V15")
                with closing(sqlite3.connect(source.resolve().as_uri()+"?mode=ro",uri=True,timeout=10)) as x,closing(sqlite3.connect(tmp)) as y:x.backup(y)
            tmp.replace(dbpath)
    with open(str(dbpath)+".lock","a+b") as lock:
        if lock.tell()==0:lock.write(b"0");lock.flush()
        lock.seek(0)
        try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise SystemExit("队列正在运行")
        with (ROOT/("search-v16-exact"+suffix+".log")).open("a",encoding="utf-8") as log:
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
                    s.save();print("V16买满37颗最快",g.fmt(s.best),"待处理",s.pending," | "+" ".join(f"{k}={v:,}" for k,v in s.stats.items()),flush=True);s.prod.close()
                db.close();sys.stdout=sys.stdout.console
if __name__=="__main__":main()
