"""V15 exact branch-and-bound for the defined collapse-only purchase model.
Uses a conservative dust-budget relaxation; no beam or heuristic deletion.
Independent queue, original V8 production cache.
"""
from graph_search_v12_fullmap import *
import graph_search_v12_fullmap as v12
from relaxation_v15 import Relaxation,TOTAL
import hashlib
import worker_v11 as w
from functools import lru_cache
@lru_cache(maxsize=200000)
def spent(m):return sum(g.C[i] for i in range(37) if m>>i&1)
EPS=1e-6

class Search(v12.Search):
    def __init__(self,a,db):
        # The bound has its own version signature; never mix an old exact
        # frontier with a different pruning rule.
        sig=hashlib.sha256((ROOT/"relaxation_v15.py").read_bytes()+Path(__file__).read_bytes()).hexdigest()
        table=db.execute("SELECT 1 FROM sqlite_master WHERE name='meta'").fetchone()
        if table and db.execute("SELECT 1 FROM meta WHERE k='config'").fetchone():
            row=db.execute("SELECT v FROM meta WHERE k='v15_bound'").fetchone()
            if not row or unpack(row[0])!=sig:raise ValueError("下界版本不符，请使用独立--db")
        self.relax=Relaxation(1800)
        super().__init__(a,db)
        self.best_name="best-route-v15"+("-"+Path(a.db).stem if a.db else "")+".json"
        self.config.update(mode="exact-dust-relaxation",bound_signature=sig)
        self.setmeta("v15_bound",sig)
        self.db.execute("CREATE TABLE IF NOT EXISTS v15_group_bounds(gid INTEGER PRIMARY KEY,lb REAL NOT NULL)")
        self.db.execute("CREATE TABLE IF NOT EXISTS v15_roots(k BLOB PRIMARY KEY,data BLOB NOT NULL) WITHOUT ROWID")
        cols={r[1] for r in self.db.execute("PRAGMA table_info(work)")}
        if "lb" not in cols:
            self.db.execute("ALTER TABLE work ADD COLUMN lb REAL NOT NULL DEFAULT 0")
            for ident,data in self.db.execute("SELECT id,data FROM work").fetchall():
                self.db.execute("UPDATE work SET lb=? WHERE id=?",(self.lower(unpack(data)),ident))
        self.db.execute("CREATE INDEX IF NOT EXISTS work_lower ON work(lb)")
        for k in ("松弛状态剪枝","松弛奖励剪枝","松弛组合剪枝","无后续路径","根候选","根下界排除","根实测排除","根保留","根物理任务","根缓存命中"):
            self.stats.setdefault(k,0)
        self.db.commit()
    def lower(self,x):
        return x.t+self.finish_floor(x.m)+self.relax.value(max(x.e,x.s+spent(x.m)))-EPS
    def event_bounds(self,x,rows):
        a=np.asarray(rows,dtype=float)
        if not len(a):return np.empty(0)
        e=np.maximum(a[:,4],a[:,0]+spent(x.m))
        return x.t+self.finish_floor(x.m)+1+a[:,1]+self.relax.values(e)-EPS
    def statekey(self,x):
        # Only exact semantic equivalences: after 40 collapses the reward
        # round factor saturates; earlier energy gifts masked by a larger
        # gift never affect production or future reset actions.
        start=x.start&g.START
        for i in (34,33):
            if start>>i&1:
                start&=~sum(1<<j for j in (31,33) if j<i)
                break
        r=x.r if self.max_rounds else min(40,x.r)
        return pack(((x.m,x.s,x.e,r,start,x.u),False))
    def enqueue(self,x,seed=False):
        if x.m!=ALL and self.lower(x)>=self.best:
            self.stats["松弛状态剪枝"]=self.stats.get("松弛状态剪枝",0)+1;return
        super().enqueue(x,seed)
    def put(self,p,kind,x,cur=None):
        # During base initialization the lb column is not yet installed.
        if not getattr(self,"ready_lb",False):
            super().put(p,kind,x,cur);return
        if kind==0:lb=self.lower(x)
        elif kind==1:
            row=self.db.execute("SELECT lb FROM v15_group_bounds WHERE gid=?",(cur,)).fetchone()
            if row is None:
                lb=float(np.min(self.event_bounds(x,self.read_events(cur))))
                self.db.execute("INSERT INTO v15_group_bounds VALUES(?,?)",(cur,lb))
            else:lb=row[0]
        else:raise RuntimeError("no challenge")
        # Lower bound is separate from heuristic ordering.
        if lb>=self.best:
            self.stats["松弛状态剪枝"]+=1
            if kind==1:self.drop_group(cur)
            return
        self.db.execute("INSERT INTO work(p,kind,data,cur,lb) VALUES(?,?,?,?,?)",(float(p),kind,pack(x),None if cur is None else pack(cur),lb))
        self.pending+=1
        if self.counts is not None:self.counts[kind]+=1
    def drop_group(self,gid):
        self.db.execute("DELETE FROM v15_group_bounds WHERE gid=?",(gid,))
        super().drop_group(gid)
    def apply_normal(self,x,p,tr):
        self.stats["状态"]+=1;self.stats["实测评分"]+=1
        self.terminal_options(x,tr)
        if self.max_rounds and x.r>=self.max_rounds:return
        floor=self.finish_floor(x.m)
        collapse=[v for v in self.collapse_rows(x,tr) if x.t+v[1]+1+floor<self.best]
        if not collapse:self.stats["无坍缩剪枝"]+=1;return
        bounds=self.event_bounds(x,collapse)
        kept=[v for v,b in zip(collapse,bounds) if b<self.best]
        self.stats["松弛奖励剪枝"]+=len(collapse)-len(kept)
        if not kept:self.stats["无后续路径"]+=1;return
        # Search order only. Prefer measured lower bound with a production
        # estimate tie-break, and let the inherited scheduler serve old work.
        estimate=min(bounds)+.1*max(0.,self.cheap(x)-x.t)
        self.make_group(x,1,kept,estimate)
    def expand(self,x,p,kind,gid):
        row=self.db.execute("SELECT lb FROM v15_group_bounds WHERE gid=?",(gid,)).fetchone()
        if row and row[0]>=self.best:
            self.stats["松弛状态剪枝"]+=1;self.drop_group(gid);return
        super().expand(x,p,kind,gid)
    def consume(self,x,kind,row,m,c,o):
        # Total future purchase time is independent of which subset is bought
        # here. Re-check the now-current upper bound before creating a child.
        if self.event_bounds(x,[row])[0]>=self.best:
            self.stats["松弛组合剪枝"]+=1;return
        super().consume(x,kind,row,m,c,o)
    def init_bound(self):
        self.ready_lb=True
        if self.resuming and self.hist:
            print("恢复V15严格队列",self.pending,"上界",g.fmt(self.best),flush=True)
        else:
            super().init_bound()
        for name in ("best-route-v14.json","best-route-v13-focus.json"):
            p=ROOT/name
            if p.exists():self.seed_prefix(json.loads(p.read_text(encoding="utf-8"))["best"][1])
        self.checkpoint()
    def root_prepass(self):
        if self.meta("v15_root_done"):return
        if not self.meta("v15_root_started"):
            x=g.State(0,0.,0.,0,0.,())
            tr=self.curve(x)
            self.terminal_options(x,tr)
            groups=collections.defaultdict(list)
            for row in self.collapse_rows(x,tr):
                for m,c,o in g.combinations(0,math.floor(row[0])):
                    self.stats["根候选"]+=1
                    y=self.child(x,m,c,o,row)
                    if self.lower(y)>=self.best:
                        self.stats["根下界排除"]+=1;continue
                    groups[pk(y,False,self.jump)].append(y)
            self.db.executemany("INSERT INTO v15_roots VALUES(?,?)",((k,pack(v)) for k,v in groups.items()))
            self.setmeta("v15_root_started",True);self.checkpoint()
            print("第一轮批量筛查",self.stats["根候选"],"初步排除",self.stats["根下界排除"],"等效物理组",len(groups),flush=True)
        ctx=mp.get_context("spawn")
        with cf.ProcessPoolExecutor(max_workers=1,mp_context=ctx,initializer=w.init_writer,initargs=(self.cache_path,)) as writer,cf.ProcessPoolExecutor(max_workers=self.args.workers,mp_context=ctx,initializer=w.init_reader,initargs=(self.cache_path,)) as pool:
            while True:
                self.phase="第一轮批量精确筛查";self.progress()
                rows=self.db.execute("SELECT k,data FROM v15_roots ORDER BY k LIMIT 32").fetchall()
                if not rows:break
                reqs={}
                for k,b in rows:
                    states=unpack(b);valid=[x for x in states if self.lower(x)<self.best]
                    self.stats["根下界排除"]+=len(states)-len(valid)
                    if not valid:
                        self.db.execute("DELETE FROM v15_roots WHERE k=?",(k,));continue
                    x=min(valid,key=lambda x:x.t+self.finish_floor(x.m));lim=self.best-x.t-self.finish_floor(x.m)
                    reqs[k]=(valid,pool.submit(w.calculate,(False,x,lim,self.jump)))
                items=[];results={}
                for k,(states,f) in reqs.items():
                    packet=f.result();tr=w.decode(packet);aliases=[];results[k]=[]
                    self.stats["根物理任务"]+=1
                    self.stats["根缓存命中"]+=packet[8][0]
                    for name,val in zip(("磁盘轨迹命中","轨迹续算","新增生产缓存","竞争续算"),packet[8]):self.stats[name]+=val
                    for x in states:
                        lim=self.best-x.t-self.finish_floor(x.m)
                        curve,a,req=w.consumer(packet,tr,x,lim,False,self.jump);aliases.append(a)
                        c=TOTAL-spent(x.m)
                        direct=x.s>=c or bool(len(curve) and np.any(curve[:,3]>=c))
                        reset=not self.max_rounds or x.r<self.max_rounds
                        final=bool(reset and len(curve) and np.any((curve[:,1]>0)&(curve[:,1]+curve[:,3]>=c)))
                        if direct or final:self.terminal_options(x,curve)
                        possible=direct
                        if reset and len(curve):
                            a2=curve[curve[:,1]>0]
                            if len(a2):
                                e=np.maximum(a2[:,4]+a2[:,1],a2[:,3]+a2[:,1]+spent(x.m))
                                lb=x.t+self.finish_floor(x.m)+1+a2[:,0]+self.relax.values(e)-EPS
                                possible=possible or bool(np.any(lb<self.best))
                        results[k].append((x,possible))
                    items.append(w.writer_item(packet,aliases,[]))
                if items:
                    ack=writer.submit(w.commit_batch,items).result()
                    if not all(ack):raise RuntimeError("生产缓存并发冲突；请停止其他求解器后恢复")
                for k,res in results.items():
                    for x,ok in res:
                        if ok:self.stats["根保留"]+=1;self.enqueue(x)
                        else:self.stats["根实测排除"]+=1
                    self.db.execute("DELETE FROM v15_roots WHERE k=?",(k,))
                self.checkpoint()
        # Root work row represents the entire unexpanded initial subtree until
        # all root groups have committed. It is removed only here.
        for ident,data in self.db.execute("SELECT id,data FROM work WHERE kind=0").fetchall():
            if unpack(data).r==0:self.remove(ident)
        self.setmeta("v15_root_done",True);self.checkpoint()
        print("第一轮筛查结束",self.stats["根候选"],"排除",self.stats["根下界排除"]+self.stats["根实测排除"],"保留",self.stats["根保留"],flush=True)
    def run_queue(self):
        self.root_prepass()
        super().run_queue()
    def progress(self,force=False):
        if force or time.monotonic()-self.last>=10:
            row=self.db.execute("SELECT MIN(lb) FROM work").fetchone()
            lb=min(self.best,row[0]) if row and row[0] is not None else self.best
            print("当前模型下界",g.fmt(max(0.,lb)),"可行上界",g.fmt(self.best),"差距",f"{max(0.,self.best-lb):.3f}s","普通",self.counts[0],"坍缩生成",self.counts[1],flush=True)
        v6.QueueSearch.progress(self,force)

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
    dbpath=Path(a.db or ROOT/("search-v15-exact"+suffix+".sqlite")).resolve()
    dbpath.parent.mkdir(parents=True,exist_ok=True)
    import msvcrt
    with open(str(dbpath)+".lock","a+b") as lock:
        if lock.tell()==0:lock.write(b"0");lock.flush()
        lock.seek(0)
        try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise SystemExit("队列正在运行")
        with (ROOT/("search-v15-exact"+suffix+".log")).open("a",encoding="utf-8") as log:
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
                    s.save();print("V15买满37颗最快",g.fmt(s.best),"待处理",s.pending," | "+" ".join(f"{k}={v:,}" for k,v in s.stats.items()),flush=True);s.prod.close()
                db.close();sys.stdout=sys.stdout.console
if __name__=="__main__":main()
