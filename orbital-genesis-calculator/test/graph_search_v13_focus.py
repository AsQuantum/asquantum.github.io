"""V13 focused full-map search. Heuristic beam; not exhaustive.
Independent checkpoint, original V8 physics/cache and V12 terminal rule.
"""
from graph_search_v12_fullmap import *
import graph_search_v12_fullmap as v12
import worker_v11 as w
from functools import lru_cache

@lru_cache(maxsize=200000)
def strength(m,phase):return g.strength(m,phase)
@lru_cache(maxsize=200000)
def spent(m):return sum(g.C[i] for i in range(37) if m>>i&1)
PYXIS=sum(1<<i for i in range(8,15))
FORNAX=sum(1<<i for i in range(15,22))
PHOENIX=sum(1<<i for i in range(29,37))

class Search(v12.Search):
    def __init__(self,a,db):
        if db.execute("SELECT 1 FROM sqlite_master WHERE name='meta'").fetchone() and db.execute("SELECT 1 FROM meta WHERE k='config'").fetchone():
            row=db.execute("SELECT v FROM meta WHERE k='v13_focus'").fetchone()
            if row is None or unpack(row[0])!=(a.beam,a.children):raise ValueError("聚焦队列或宽度不同，请使用独立--db")
        super().__init__(a,db)
        self.best_name="best-route-v13-focus"+("-"+Path(a.db).stem if a.db else "")+".json"
        self.setmeta("v13_focus",(a.beam,a.children));self.db.commit()
        self.config.update(mode="focused-fullmap-heuristic",beam=a.beam,children=a.children)
        for k in ("聚焦候选","低价值暂不搜索","束宽淘汰","聚焦批次","最大已购节点"):
            self.stats.setdefault(k,0)
        self.plans=[]
        for n in ("best-route-v13-focus.json","best-route-v12-fullmap.json","best-route-v10-fullmap.json"):
            p=ROOT/n
            if p.exists():
                self.plans.extend(int(h["mask"]) for h in json.loads(p.read_text(encoding="utf-8"))["best"][1] if h["kind"]=="collapse")
        self.plans=list(dict.fromkeys(self.plans))
    def cheap(self,x):
        need=max(0.,8448-spent(x.m)-x.s)
        ph=0 if x.r<2 else 1
        gain=max(0.,strength(x.m,ph))
        return x.t+self.finish_floor(x.m)+340.*math.exp(-gain/100.)*(math.log1p(need)/math.log1p(8448))/(1+x.s)**.13
    def init_bound(self):
        super().init_bound()
        if not self.resuming:
            for name in ("best-route-v13-focus.json","best-route-v12-fullmap.json"):
                p=ROOT/name
                if p.exists():self.seed_prefix(json.loads(p.read_text(encoding="utf-8"))["best"][1])
        self.checkpoint()
    def order_to(self,m,target):
        o=[]
        while m!=target:
            f=g.available(m)&target
            if not f:return None
            i=(f&-f).bit_length()-1;o.append(i);m|=1<<i
        return tuple(o)
    def choices(self,x,budget):
        parent=x.m;phase=0 if x.r<2 else 1
        seen={}
        def add(m,o,c):
            if o and c<=budget:seen.setdefault(m,(m,c,o))
        for target in self.plans:
            m=target|parent;o=self.order_to(parent,m)
            if o is not None:add(m,o,spent(m)-spent(parent))
        # Five greedy paths: immediate efficiency, raw power, star-cost
        # progress, Pyxis completion, and dust production prerequisites.
        weights=g.WEIGHTS[phase][0]
        for mode in range(5):
            m=parent;c=0;o=()
            while True:
                f=g.available(m);opts=[]
                while f:
                    bit=f&-f;f-=bit;i=bit.bit_length()-1
                    if c+g.C[i]>budget:continue
                    nm=m|bit;gain=strength(nm,phase)-strength(m,phase)
                    potential=max((weights[j] for j in range(37) if g.A[i]>>j&1 and not nm>>j&1),default=0.)
                    bonus=0.
                    if mode==3 and bit&PYXIS and not g.full(m,8,14):bonus=35.
                    if mode==4 and bit&PHOENIX:bonus=12.
                    if mode==4 and i in (17,19,32,34):bonus+=18.
                    if mode==2:rank=(gain+10.*potential+4.)/(1.+math.log1p(g.C[i]))+.025*g.C[i]
                    elif mode==1:rank=gain+12.*potential+.01*g.C[i]
                    else:rank=(gain+18.*potential+bonus+1.)/(1.+math.log1p(g.C[i]))
                    opts.append((rank,-i,i))
                if not opts:break
                i=max(opts)[2];m|=1<<i;c+=g.C[i];o=o+(i,)
                # Preserve early path prefixes and full constellation milestones.
                if len(o)<=4 or any(g.full(m,l,h) and not g.full(m^(1<<i),l,h) for l,h in g.GROUPS):add(m,o,c)
            add(m,o,c)
        return seen.values()
    def apply_normal(self,x,p,tr):
        self.stats["状态"]+=1;self.stats["实测评分"]+=1
        self.stats["最大已购节点"]=max(self.stats["最大已购节点"],x.m.bit_count())
        self.terminal_options(x,tr)
        if self.max_rounds and x.r>=self.max_rounds:return
        floor=self.finish_floor(x.m)
        # Actual events, no invented reward amounts. Sample logarithmically by
        # available dust plus the incumbent route's exact purchase thresholds.
        ev=[v for v in self.collapse_rows(x,tr) if x.t+v[1]+1+floor<self.best]
        if not ev:self.stats["无坍缩剪枝"]+=1;return
        balances=np.asarray([e[0] for e in ev]);maxb=max(balances)
        if maxb<1:return
        monotonic=np.maximum.accumulate(balances)
        targets=set(float(v) for v in np.geomspace(1,max(1.,min(maxb,8448)),12))
        targets.update((3,7,9,12,20,30,60,100,139,250,500,800,1200,2000,3242,4886))
        for m in self.plans:
            targets.add(float(spent(x.m|m)-spent(x.m)))
        ids={int(np.searchsorted(monotonic,b)) for b in targets if 0<b<=maxb}
        ids.add(len(ev)-1)
        candidate={}
        for j in sorted(ids):
            if j>=len(ev):continue
            row=ev[j];budget=min(8448-spent(x.m),math.floor(row[0]))
            if budget<=0:continue
            for m,c,o in self.choices(x,budget):
                if m==ALL:continue
                y=self.child(x,m,c,o,row)
                if y.t+self.finish_floor(y.m)>=self.best:continue
                k=g.state_key(y)
                old=candidate.get(k)
                if old is None or y.t<old.t:candidate[k]=y
        cand=list(candidate.values());self.stats["聚焦候选"]+=len(cand)
        # Diversify selection: time/production score, cost progress, and
        # constellation progress. Never mistake these scores for safe bounds.
        n=self.args.children
        chosen={}
        keys=(self.cheap,lambda y:y.t+200.*(8448-spent(y.m))/8448-0.15*strength(y.m,1),lambda y:self.cheap(y)-3*(y.m&PYXIS).bit_count()-1.5*y.m.bit_count())
        for fn in keys:
            for y in sorted(cand,key=fn)[:max(1,n//3)]:chosen[g.state_key(y)]=y
        for y in sorted(cand,key=self.cheap):
            if len(chosen)>=n:break
            chosen[g.state_key(y)]=y
        self.stats["低价值暂不搜索"]+=len(cand)-len(chosen)
        self.stats["组合"]+=len(chosen);self.stats["候选"]+=len(cand)
        for y in chosen.values():self.enqueue(y)
    def trim(self):
        # All workers acknowledged before trimming. Separate depth buckets
        # preserve multiple collapse-count strategies.
        rows=self.db.execute("SELECT id,p,data FROM work WHERE kind=0 ORDER BY p,id").fetchall()
        count=collections.Counter()
        for ident,p,b in rows:
            x=unpack(b);count[x.r]+=1
            if count[x.r]>self.args.beam:
                self.remove(ident);self.stats["束宽淘汰"]+=1;self.stats["启发淘汰"]+=1
    def local_search(self):
        if self.meta("v13_local_done"):return
        self.stats.setdefault("局部路线试验",0)
        self.stats.setdefault("局部刷新",0)
        # Change one collapse reward at a time, replay subsequent planned
        # purchases using exact saved trajectories; terminal purchase is free
        # to occur either directly or at the earliest affordable collapse.
        for sweep in range(2):
            oldbest=self.best
            for idx in range(3):
                self.progress()
                hist=tuple(self.hist)
                plan=[h for h in hist if h["kind"]=="collapse"]
                if len(plan)<=idx:continue
                x=g.State(0,0.,0.,0,0.,())
                for h in plan[:idx]:
                    m,c=g.valid_order(x.m,h["bought"])
                    tr=self.curve(x,limit=h["time"]+.05)
                    rows=tr[(tr[:,1]>=h["dust"])&(tr[:,3]+tr[:,1]>=c)]
                    if not len(rows):break
                    tt,d,H,b,e,E,pre,u=map(float,rows[0])
                    x=self.child(x,m,c,tuple(h["bought"]),(b+d,tt,d,H,e+d,int(u)))
                if x.r!=idx:continue
                h=plan[idx];m,c=g.valid_order(x.m,h["bought"])
                tr=self.curve(x,limit=max(0.,min(self.best-x.t-self.finish_floor(x.m),h["time"]+20.)))
                events=[row for row in self.collapse_rows(x,tr) if row[0]>=c]
                if not events:continue
                # Exact reward neighbors and broadly spaced feasible timings.
                a=np.array([v[2] for v in events]);anchor=int(np.argmin(abs(a-h["dust"])))
                indices=set(np.linspace(0,len(events)-1,min(10,len(events)),dtype=int))
                indices.update(j for j in range(anchor-4,anchor+5) if 0<=j<len(events))
                for j in sorted(indices):
                    self.progress();self.stats["局部路线试验"]+=1
                    y=self.child(x,m,c,tuple(h["bought"]),events[j])
                    if y.t+self.finish_floor(y.m)>=self.best:continue
                    before=self.best
                    for h2 in plan[idx+1:]:
                        lim=self.best-y.t-self.finish_floor(y.m)
                        if lim<=0 or y.m==ALL:break
                        tr2=self.curve(y,limit=lim);self.terminal_options(y,tr2)
                        if y.m==ALL or h2["mask"]==ALL:break
                        nm,cc=g.valid_order(y.m,h2["bought"])
                        rows=tr2[(tr2[:,1]>=h2["dust"])&(tr2[:,3]+tr2[:,1]>=cc)]
                        if not len(rows):break
                        tt,d,H,b,e,E,pre,u=map(float,rows[0])
                        y=self.child(y,nm,cc,tuple(h2["bought"]),(b+d,tt,d,H,e+d,int(u)))
                    if self.best<before:self.stats["局部刷新"]+=1;self.enqueue(y,seed=True)
                self.checkpoint()
            if self.best>=oldbest:break
        self.setmeta("v13_local_done",True);self.checkpoint()
    def run_queue(self):
        self.local_search()
        ctx=mp.get_context("spawn")
        writer=cf.ProcessPoolExecutor(max_workers=1,mp_context=ctx,initializer=w.init_writer,initargs=(self.cache_path,))
        pool=cf.ProcessPoolExecutor(max_workers=self.args.workers,mp_context=ctx,initializer=w.init_reader,initargs=(self.cache_path,))
        try:
            while self.pending:
                self.progress()
                rows=self.db.execute("SELECT id,p,data FROM work WHERE kind=0 ORDER BY p,id LIMIT ?",(max(8,self.args.workers*3),)).fetchall()
                if not rows:raise RuntimeError("unexpected non-normal work")
                jobs={};items=[]
                for ident,p,b in rows:
                    x=unpack(b);lim=self.best-x.t-self.finish_floor(x.m)
                    if not self.current(x) or lim<=0:
                        self.remove(ident);continue
                    k=pk(x,False,self.jump);items.append((ident,p,x,lim,k))
                    old=jobs.get(k)
                    if old is None or lim>old[1]:jobs[k]=(x,lim)
                futures={k:pool.submit(w.calculate,(False,x,lim,self.jump)) for k,(x,lim) in jobs.items()}
                self.stats["物理任务"]+=len(jobs);self.stats["轨迹"]+=len(jobs);self.stats["并发提交"]+=len(jobs);self.stats["任务合并"]+=len(items)-len(jobs)
                packets={k:f.result() for k,f in futures.items()}
                aliases=collections.defaultdict(list);results={}
                for ident,p,x,lim,k in items:
                    packet=packets[k];res,a,req=w.consumer(packet,w.decode(packet),x,lim,False,self.jump)
                    aliases[k].append(a);results[ident]=res
                keys=list(packets)
                acks=writer.submit(w.commit_batch,[w.writer_item(packets[k],aliases[k],[]) for k in keys]).result()
                self.stats["写入批次"]+=bool(keys)
                self.stats["写入确认"]+=sum(acks)
                ok={k for k,a in zip(keys,acks) if a}
                for k in ok:
                    for name,val in zip(("磁盘轨迹命中","轨迹续算","新增生产缓存","竞争续算"),packets[k][8]):self.stats[name]+=val
                for ident,p,x,lim,k in items:
                    if k not in ok:continue
                    self.remove(ident);self.stats["并发完成"]+=1
                    if self.current(x):
                        self.depth=x.r;self.phase="聚焦高价值生产"
                        self.apply_normal(x,p,results[ident])
                self.trim();self.stats["聚焦批次"]+=1;self.checkpoint()
            print("聚焦队列已完成；不是全量最优证明",flush=True)
        finally:
            pool.shutdown(wait=True,cancel_futures=True);writer.shutdown(wait=True,cancel_futures=True)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--beam",type=int,default=96);p.add_argument("--children",type=int,default=18)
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
    if a.beam<1 or a.children<3:p.error("beam >=1, children >=3")
    suffix=("-manual" if a.manual_challenge else "")+("-"+a.entry_mode if a.entry_mode!="current" else "")
    dbpath=Path(a.db or ROOT/("search-v13-focus"+suffix+".sqlite")).resolve()
    dbpath.parent.mkdir(parents=True,exist_ok=True)
    import msvcrt
    with open(str(dbpath)+".lock","a+b") as lock:
        if lock.tell()==0:lock.write(b"0");lock.flush()
        lock.seek(0)
        try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise SystemExit("队列正在运行")
        with (ROOT/("search-v13-focus"+suffix+".log")).open("a",encoding="utf-8") as log:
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
                    s.save();print("V13聚焦买满37颗最快",g.fmt(s.best),"待处理",s.pending," | "+" ".join(f"{k}={v:,}" for k,v in s.stats.items()),flush=True);s.prod.close()
                db.close();sys.stdout=sys.stdout.console
if __name__=="__main__":main()
