"""V19 hot-path improvements; exact V18 model, rank order and bounds."""
from graph_search_v18_exact import *
import graph_search_v18_exact as v18
from rank_seek_v19 import rank
from collections import OrderedDict
class Search(v18.Search):
    def __init__(self,a,db):
        self.seen_hot=OrderedDict()
        self.bounds_hot=OrderedDict();self.bounds_bytes=0
        super().__init__(a,db)
        sig=hashlib.sha256(Path(__file__).read_bytes()+(ROOT/"rank_seek_v19.py").read_bytes()).hexdigest()
        old=self.meta("v19_signature")
        if old is not None and old!=sig:raise ValueError("V19版本不符")
        self.setmeta("v19_signature",sig)
        self.best_name="best-route-v19"+("-"+Path(a.db).stem if a.db else "")+".json"
        self.config["mode"]="shared-catalog-fast-exact"
        for k in ("V19内存去重","V19下界数组复用","V19延迟历史构建","V19索引排名"):
            self.stats.setdefault(k,0)
        self.db.commit()
    def next_rank(self,gid,budget,last):
        self.stats["V19索引排名"]+=1
        return rank(self.db,self.catalog_for(gid),budget,last)
    def remember(self,k,t):
        self.seen_hot[k]=t;self.seen_hot.move_to_end(k)
        if len(self.seen_hot)>200000:self.seen_hot.popitem(last=False)
    def duplicate(self,k,t):
        v=self.seen_hot.get(k)
        if v is not None and v<=t:
            self.seen_hot.move_to_end(k);self.stats["V19内存去重"]+=1
            return True
        row=self.db.execute("SELECT t FROM seen WHERE k=?",(k,)).fetchone()
        if row is not None:
            self.remember(k,row[0])
            return row[0]<=t
        return False
    def add_state(self,x,seed=False,history=None):
        if x.t+self.finish_floor(x.m)>=self.best:
            self.stats["时间剪枝"]+=1;return
        if x.m==ALL:
            if history:x.hist=history()
            self.goal(x.t,x.hist,"collapse");return
        k=self.statekey(x)
        if self.duplicate(k,x.t):
            self.stats["精确去重"]+=1
            if history:self.stats["V19延迟历史构建"]+=1
            return
        lb=self.lower(x)
        if lb>=self.best:
            self.stats["松弛状态剪枝"]+=1;return
        if history:x.hist=history()
        self.db.execute("INSERT INTO seen VALUES(?,?) ON CONFLICT(k) DO UPDATE SET t=excluded.t",(k,x.t))
        self.remember(k,x.t)
        p=-1000.-x.r if seed else lb
        self.db.execute("INSERT INTO work(p,kind,data,cur,lb) VALUES(?,0,?,NULL,?)",(p,pack(x),lb))
        self.pending+=1;self.counts[0]+=1;self.stats["入队"]+=1
    def enqueue(self,x,seed=False):
        if not getattr(self,"ready_lb",False):return super().enqueue(x,seed)
        self.add_state(x,seed)
    def consume(self,x,kind,row,m,c,o):
        if kind!=1:raise RuntimeError("V19只搜索37星")
        self.stats["轮询组合"]+=1;self.stats["组合"]+=1;self.stats["候选"]+=1
        b,tt,d,h,e,u=row
        t=x.t+tt+1+.5*len(o)
        st=g.State(m,b-c,e,x.r+1,t,(),x.m,int(u) if x.m&(1<<13) else 0)
        def history():
            return x.hist+(dict(kind="collapse",time=tt,dust=d,energy=h,before=b,after=b-c,bought=list(o),mask=m,reset_mask=x.m,retained_upgrades=st.u),)
        self.add_state(st,history=history)
    def remaining(self,x,gid,arr=None,end=None):
        if arr is None:arr=self.read_events(gid)
        if end is None:
            row=self.db.execute("SELECT endpos FROM rr_groups WHERE id=?",(gid,)).fetchone()
            if row is None:return np.empty(0),np.empty(0,dtype=bool)
            end=row[0]
        key=(gid,end)
        bounds=self.bounds_hot.get(key)
        if bounds is None:
            bounds=self.event_bounds(x,arr[:end])
            self.bounds_hot[key]=bounds;self.bounds_bytes+=bounds.nbytes
            while self.bounds_bytes>64*1024*1024 or len(self.bounds_hot)>16000:
                _,a=self.bounds_hot.popitem(last=False);self.bounds_bytes-=a.nbytes
        else:
            self.bounds_hot.move_to_end(key);self.stats["V19下界数组复用"]+=1
        alive=np.ones(len(bounds),dtype=bool)
        for i, in self.db.execute("SELECT i FROM rr_events WHERE gid=? AND done=1 AND i<?",(gid,end)):alive[i]=False
        return bounds,alive
    def drop_group(self,gid):
        # Endpos is fixed in this search version; invalidate any reused gid.
        row=self.db.execute("SELECT endpos FROM rr_groups WHERE id=?",(gid,)).fetchone()
        if row:
            a=self.bounds_hot.pop((gid,row[0]),None)
            if a is not None:self.bounds_bytes-=a.nbytes
        super().drop_group(gid)

    def expand(self,x,p,kind,gid):
        rec=self.db.execute("SELECT parent,phase,maxbudget,lap,pos,endpos,epoch FROM rr_groups WHERE id=?",(gid,)).fetchone()
        if rec is None:return
        parent,phase,mx,lap,pos,end,epoch=rec
        arr=self.read_events(gid)
        bounds,alive=self.remaining(x,gid,arr,end)
        alive &= bounds<self.best
        if not np.any(alive):self.drop_group(gid);return
        cap=min(mx,math.floor(float(np.max(arr[:end,0][alive]))))
        if cap<mx:
            self.db.execute("UPDATE rr_groups SET maxbudget=? WHERE id=?",(cap,gid));mx=cap
            self.stats["V17预算收缩"]+=1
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
        if self.update_group_bound(x,gid,arr,end,computed=(bounds,alive)) is None:self.drop_group(gid);return
        self.put(p,kind,x,gid)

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
    dbpath=Path(a.db or ROOT/("search-v19-exact"+suffix+".sqlite")).resolve()
    dbpath.parent.mkdir(parents=True,exist_ok=True)
    import msvcrt
    if not dbpath.exists():
        source=ROOT/("search-v18-exact"+suffix+".sqlite")
        if source.exists():
            tmp=dbpath.with_suffix(".copying")
            from contextlib import closing
            with open(str(source)+".lock","a+b") as sl:
                sl.seek(0)
                try:msvcrt.locking(sl.fileno(),msvcrt.LK_NBLCK,1)
                except OSError:raise SystemExit("请先停止V18")
                with closing(sqlite3.connect(source.resolve().as_uri()+"?mode=ro",uri=True,timeout=10)) as x,closing(sqlite3.connect(tmp)) as y:x.backup(y)
            tmp.replace(dbpath)
    with open(str(dbpath)+".lock","a+b") as lock:
        if lock.tell()==0:lock.write(b"0");lock.flush()
        lock.seek(0)
        try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise SystemExit("队列正在运行")
        with (ROOT/("search-v19-exact"+suffix+".log")).open("a",encoding="utf-8") as log:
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
                    s.save();print("V19买满37颗最快",g.fmt(s.best),"待处理",s.pending," | "+" ".join(f"{k}={v:,}" for k,v in s.stats.items()),flush=True);s.prod.close()
                db.close();sys.stdout=sys.stdout.console
if __name__=="__main__":main()
