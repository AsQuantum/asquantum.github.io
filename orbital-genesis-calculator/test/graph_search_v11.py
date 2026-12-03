"""V11: deduplicated physics jobs and a single asynchronous SQLite writer.
Search rows remain durable until the cache writer acknowledges its transaction.
"""
from graph_search_v10 import *
import graph_search_v10 as original
import worker_v11 as w
from collections import deque
class Search(original.Search):
    def __init__(self,a,db):
        super().__init__(a,db)
        self.config["scheduler"]="V11-single-writer"
        self.best_name="best-route-v11"+("-manual" if not self.hands_free else "")+("-"+a.entry_mode if a.entry_mode!="current" else "")+".json"
        if a.db:self.best_name="best-route-v11-"+Path(a.db).stem+".json"
        for name in ("物理任务","任务合并","等待较长轨迹","写入批次","写入确认","写入冲突重试","最大写入积压"):
            self.stats.setdefault(name,0)
    def run_queue(self):
        self.prepass();self.fullmap_collapse_prepass()
        ctx=mp.get_context("spawn")
        writer=cf.ProcessPoolExecutor(max_workers=1,mp_context=ctx,initializer=w.init_writer,initargs=(self.cache_path,))
        pool=cf.ProcessPoolExecutor(max_workers=self.args.workers,mp_context=ctx,initializer=w.init_reader,initargs=(self.cache_path,))
        groups={};blocked=set();ready=deque();writing=None
        last_commit=time.monotonic();since_commit=0
        maxgroups=max(16,self.args.workers*8)
        maxattached=max(128,self.args.workers*64)
        batch=self.args.write_batch
        def take(kind,oldest=False):
            rows=self.db.execute("SELECT id FROM work WHERE kind=? ORDER BY "+("id" if oldest else "p,id")+" LIMIT ?",(kind,len(blocked)+1)).fetchall()
            ident=next((r[0] for r in rows if r[0] not in blocked),None)
            return self.db.execute("SELECT id,p,kind,data,cur FROM work WHERE id=?",(ident,)).fetchone() if ident is not None else None
        def prepare(grp,packet):
            tr=w.decode(packet);results=[];aliases=[];requests=[]
            for item in grp["items"]:
                ident,p,kind,x,cur,lim=item
                result,alias,req=w.consumer(packet,tr,x,lim,kind==3,self.jump)
                results.append((item,result));aliases.append(alias)
                if req is not None:requests.append(req)
            grp["packet"]=packet;grp["trace"]=tr
            grp["results"]=results;grp["delta"]=packet[8]
            grp["write"]=w.writer_item(packet,aliases,requests)
            grp["stage"]="ready";grp["ready_at"]=time.monotonic()
            ready.append(grp)
        def harvest():
            for grp in list(groups.values()):
                if grp["stage"]=="compute" and grp["future"].done():
                    prepare(grp,grp["future"].result())
            self.stats["最大写入积压"]=max(self.stats["最大写入积压"],len(ready))
        def flush(force=False):
            nonlocal writing
            if writing is not None or not ready:return
            if not force and len(ready)<batch and time.monotonic()-ready[0]["ready_at"]<.04:return
            grps=[ready.popleft() for _ in range(min(batch,len(ready)))]
            for grp in grps:
                grp["stage"]="write";grp.pop("packet",None);grp.pop("trace",None)
            writing=(writer.submit(w.commit_batch,[grp["write"] for grp in grps]),grps)
            self.stats["写入批次"]+=1
        def release(grp):
            for item in grp["items"]:blocked.discard(item[0])
            for ident in grp["deferred"]:blocked.discard(ident)
            groups.pop(grp["key"],None)
        def collect():
            nonlocal writing,since_commit
            if writing is None or not writing[0].done():return
            f,grps=writing;acks=f.result();writing=None
            for grp,ack in zip(grps,acks):
                if not ack:
                    self.stats["写入冲突重试"]+=1;release(grp);continue
                self.stats["写入确认"]+=1
                for k,v in zip(("磁盘轨迹命中","轨迹续算","新增生产缓存","竞争续算"),grp["delta"]):self.stats[k]+=v
                for (ident,p,kind,x,cur,lim),result in grp["results"]:
                    self.remove(ident);self.stats["并发完成"]+=1;since_commit+=1
                    if kind==0:
                        if self.current(x) and x.t+self.finish_floor(x.m)<self.best:
                            cutoff=self.best-x.t-self.finish_floor(x.m)
                            self.apply_normal(x,p,result[:np.searchsorted(result[:,0],cutoff+1e-10,side="right")])
                        else:self.stats["过期任务"]+=1
                    elif self.terminal_current(x):self.accept(x,cur,result)
                    else:self.stats["过期任务"]+=1
                release(grp)
        print("V11计算进程",self.args.workers,"独立写入进程1 批量",batch,"水位",self.args.watermark,flush=True)
        try:
            while self.pending:
                self.progress()
                collect();harvest();flush()
                self.tick+=1;since_commit+=1;slot=self.tick%8
                if self.tick%32==1:self.rerank()
                block1=self.counts[0]>=self.args.watermark;block2=self.counts[3]>=self.args.watermark
                self.stats["普通水位暂停"]+=int(block1);self.stats["挑战水位暂停"]+=int(block2)
                lanes=(3,0,0,3,1,2,3,0)
                order=[lanes[slot],3,0,1,2]
                ncalc=sum(grp["stage"]=="compute" for grp in groups.values())
                if len(groups)>=maxgroups or ncalc>=self.args.workers*3 or len(blocked)>=maxattached:order=[1,2]
                q=None
                for kind in dict.fromkeys(order):
                    if (kind==1 and block1) or (kind==2 and block2):continue
                    q=take(kind,slot in (5,7))
                    if q:break
                if q is None:
                    flush(force=True)
                    if since_commit and time.monotonic()-last_commit>=.5:
                        self.checkpoint();last_commit=time.monotonic();since_commit=0
                    futures=[grp["future"] for grp in groups.values() if grp["stage"]=="compute"]
                    if writing:futures.append(writing[0])
                    if futures:
                        cf.wait(futures,timeout=.02,return_when=cf.FIRST_COMPLETED);continue
                    if self.pending:raise RuntimeError("pending queue inconsistent")
                    break
                ident,p,kind,data,raw=q;x=unpack(data);cur=unpack(raw) if raw else None;self.depth=x.r
                valid=self.terminal_current(x) if kind==3 else self.current(x)
                lim=self.best-x.t-(self.finish_floor(x.m) if kind!=3 else 0.)
                if not valid or lim<=0:
                    self.remove(ident);self.stats["过期任务" if not valid else "时间剪枝"]+=1
                    if kind in (1,2):self.drop_group(cur)
                elif kind in (0,3):
                    ch=kind==3;k=pk(x,ch,self.jump)
                    grp=groups.get(k)
                    if grp is not None:
                        blocked.add(ident)
                        # A shorter or equal request uses a prefix. Later longer
                        # requests wait and extend from the committed checkpoint.
                        if grp["stage"] in ("compute","ready") and lim<=grp["limit"]+1e-10:
                            item=(ident,p,kind,x,cur,lim)
                            grp["items"].append(item);self.stats["任务合并"]+=1
                            if grp["stage"]=="ready":
                                result,alias,req=w.consumer(grp["packet"],grp["trace"],x,lim,ch,self.jump)
                                grp["results"].append((item,result));grp["write"][1].append(alias)
                                if req is not None:grp["write"][2].append(req)
                        else:
                            grp["deferred"].append(ident);self.stats["等待较长轨迹"]+=1
                    else:
                        known=self.known(x,lim) if ch else None
                        if known is not None:
                            self.remove(ident);self.stats["磁盘轨迹命中"]+=1
                            if known is False:self.stats["缓存证明剪枝"]+=1
                            else:self.accept(x,cur,known)
                        else:
                            self.phase="挑战计算/提交" if ch else "普通生产计算/提交"
                            f=pool.submit(w.calculate,(ch,x,lim,self.jump))
                            groups[k]={"key":k,"limit":lim,"future":f,"stage":"compute","items":[(ident,p,kind,x,cur,lim)],"deferred":[]}
                            blocked.add(ident);self.stats["物理任务"]+=1
                            self.stats["挑战模拟" if ch else "轨迹"]+=1;self.stats["并发提交"]+=1
                else:
                    self.remove(ident);self.expand(x,p,kind,cur)
                if since_commit>=128 or time.monotonic()-last_commit>=.5:
                    self.checkpoint();last_commit=time.monotonic();since_commit=0
            self.checkpoint();print("队列已清空",flush=True)
        finally:
            # Preserve completed/in-flight calculation results even on Ctrl+C.
            # Search work rows not acknowledged by the scheduler remain durable.
            pool.shutdown(wait=True,cancel_futures=True)
            try:
                if writing is not None:writing[0].result()
                for grp in list(groups.values()):
                    if grp["stage"]=="compute" and not grp["future"].cancelled():
                        if grp["future"].exception() is None:prepare(grp,grp["future"].result())
                while ready:
                    grps=[ready.popleft() for _ in range(min(batch,len(ready)))]
                    writer.submit(w.commit_batch,[grp["write"] for grp in grps]).result()
            finally:writer.shutdown(wait=True,cancel_futures=True)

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
    dbpath=Path(a.db or ROOT/("search-v9"+suffix+".sqlite")).resolve()
    dbpath.parent.mkdir(parents=True,exist_ok=True)
    import msvcrt
    with open(str(dbpath)+".lock","a+b") as lock:
        if lock.tell()==0:lock.write(b"0");lock.flush()
        lock.seek(0)
        try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise SystemExit("队列正在运行")
        with (ROOT/("search-v11"+suffix+".log")).open("a",encoding="utf-8") as log:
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
                    s.save();print("V11最快",g.fmt(s.best),"待处理",s.pending," | "+" ".join(f"{k}={v:,}" for k,v in s.stats.items()),flush=True);s.prod.close()
                db.close();sys.stdout=sys.stdout.console
if __name__=="__main__":main()
