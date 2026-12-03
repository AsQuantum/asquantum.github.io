"""V10 I/O optimization. Same search database, signature and physics."""
from graph_search_v10 import *
import graph_search_v10 as original
import worker_v10_fast as w
class Search(original.Search):
    def __init__(self,a,db):
        super().__init__(a,db)
        self.config["scheduler"]="V10-fast"
        if a.db:
            self.best_name="best-route-v10-fast-"+Path(a.db).stem+".json"
    def run_queue(self):
        self.prepass()
        self.fullmap_collapse_prepass()
        pool=cf.ProcessPoolExecutor(max_workers=self.args.workers,mp_context=mp.get_context("spawn"),initializer=w.init,initargs=(self.cache_path,))
        jobs={};last_commit=time.monotonic();since_commit=0
        def take(kind,oldest=False):
            # Fetch only lightweight ids while skipping inflight work, not
            # up to 13 copies of the serialized history for every dispatch.
            rows=self.db.execute("SELECT id FROM work WHERE kind=? ORDER BY "+("id" if oldest else "p,id")+" LIMIT ?",(kind,len(jobs)+1)).fetchall()
            ident=next((r[0] for r in rows if r[0] not in jobs),None)
            return self.db.execute("SELECT id,p,kind,data,cur FROM work WHERE id=?",(ident,)).fetchone() if ident is not None else None
        print("V10 Fast计算进程",self.args.workers,"水位",self.args.watermark,flush=True)
        try:
            while self.pending:
                self.progress()
                for ident,(f,p,kind,x,cur) in list(jobs.items()):
                    if not f.done():continue
                    payload,delta=f.result()
                    for k,v in zip(("磁盘轨迹命中","轨迹续算","新增生产缓存","竞争续算"),delta):self.stats[k]+=v
                    self.remove(ident);del jobs[ident];self.stats["并发完成"]+=1
                    if kind==0:
                        if self.current(x) and x.t+self.finish_floor(x.m)<self.best:
                            tr=np.frombuffer(zlib.decompress(payload),dtype=np.float64).reshape(-1,8)
                            lim=self.best-x.t-self.finish_floor(x.m)
                            self.apply_normal(x,p,tr[:np.searchsorted(tr[:,0],lim+1e-10,side="right")])
                        else:self.stats["过期任务"]+=1
                    elif self.terminal_current(x):self.accept(x,cur,payload)
                    else:self.stats["过期任务"]+=1
                self.tick+=1;since_commit+=1;slot=self.tick%8
                if self.tick%32==1:self.rerank()
                # Independent lane backpressure. Only generation pauses; its
                # exact persisted cursor remains in the queue.
                block1=self.counts[0]>=self.args.watermark
                block2=self.counts[3]>=self.args.watermark
                self.stats["普通水位暂停"]+=int(block1)
                self.stats["挑战水位暂停"]+=int(block2)
                lanes=(3,0,0,3,1,2,3,0)
                order=[lanes[slot],3,0,1,2]
                if len(jobs)>=self.args.workers*2:order=[1,2]
                q=None
                for kind in dict.fromkeys(order):
                    if (kind==1 and block1) or (kind==2 and block2):continue
                    q=take(kind,slot in (5,7))
                    if q:break
                if q is None:
                    if since_commit and (time.monotonic()-last_commit>=.5):
                        self.checkpoint();last_commit=time.monotonic();since_commit=0
                    if jobs:
                        cf.wait([j[0] for j in jobs.values()],timeout=.05,return_when=cf.FIRST_COMPLETED);continue
                    if self.pending:raise RuntimeError("pending queue inconsistent")
                    break
                ident,p,kind,data,raw=q;x=unpack(data);cur=unpack(raw) if raw else None;self.depth=x.r
                valid=self.terminal_current(x) if kind==3 else self.current(x)
                lim=self.best-x.t-(self.finish_floor(x.m) if kind!=3 else 0.)
                if not valid or lim<=0:
                    self.remove(ident);self.stats["过期任务" if not valid else "时间剪枝"]+=1
                    if kind in (1,2):self.drop_group(cur)
                elif kind==3:
                    self.phase="挑战缓存判定/并行"
                    known=self.known(x,lim)
                    if known is not None:
                        self.remove(ident);self.stats["磁盘轨迹命中"]+=1
                        if known is False:self.stats["缓存证明剪枝"]+=1
                        else:self.accept(x,cur,known)
                    else:
                        f=pool.submit(w.run,(1,x,lim,self.jump));jobs[ident]=(f,p,kind,x,cur)
                        self.stats["挑战模拟"]+=1;self.stats["并发提交"]+=1
                elif kind==0:
                    self.phase="并行普通生产"
                    f=pool.submit(w.run,(0,x,lim,self.jump));jobs[ident]=(f,p,kind,x,cur)
                    self.stats["轨迹"]+=1;self.stats["并发提交"]+=1
                else:
                    self.remove(ident);self.expand(x,p,kind,cur)
                if since_commit>=128 or time.monotonic()-last_commit>=.5:
                    self.checkpoint();last_commit=time.monotonic();since_commit=0
            self.checkpoint();print("队列已清空",flush=True)
        finally:pool.shutdown(wait=True,cancel_futures=True)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--watermark",type=int,default=2048)
    p.add_argument("--seconds",type=float,default=0);p.add_argument("--workers",type=int,default=min(6,max(1,(os.cpu_count() or 2)//2)))
    p.add_argument("--entry-mode",choices=("current","ever","any"),default="current")
    p.add_argument("--manual-challenge",action="store_true");p.add_argument("--no-jump",action="store_true")
    p.add_argument("--max-rounds",type=int,default=0);p.add_argument("--batch",type=int,default=32);p.add_argument("--cache-size",type=int,default=128)
    p.add_argument("--db");p.add_argument("--cache-db");p.add_argument("--test-only",action="store_true")
    a=p.parse_args()
    if a.test_only:
        import graph_search_v8 as v8
        v8.tests();return
    if not 1<=a.workers<=61 or a.batch<1 or a.watermark<32:p.error("workers 1..61, batch >=1")
    suffix=("-manual" if a.manual_challenge else "")+("-"+a.entry_mode if a.entry_mode!="current" else "")
    dbpath=Path(a.db or ROOT/("search-v9"+suffix+".sqlite")).resolve()
    dbpath.parent.mkdir(parents=True,exist_ok=True)
    import msvcrt
    with open(str(dbpath)+".lock","a+b") as lock:
        if lock.tell()==0:lock.write(b"0");lock.flush()
        lock.seek(0)
        try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise SystemExit("队列正在运行")
        with (ROOT/("search-v10-fast"+suffix+".log")).open("a",encoding="utf-8") as log:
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
                    s.save();print("V10 Fast最快",g.fmt(s.best),"待处理",s.pending," | "+" ".join(f"{k}={v:,}" for k,v in s.stats.items()),flush=True);s.prod.close()
                db.close();sys.stdout=sys.stdout.console
if __name__=="__main__":main()
