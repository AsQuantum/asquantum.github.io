"""V12: minimize time to purchase all 37 stars, no challenge simulations."""
from graph_search_v11 import *
import graph_search_v11 as parallel
import graph_search_v9 as v9
import graph_search_v6 as v6
from contextlib import closing
class Search(parallel.Search):
    def __init__(self,a,db):
        # A different objective requires an independent search frontier.
        # Physics keys and production database remain exactly unchanged.
        has_meta=db.execute("SELECT 1 FROM sqlite_master WHERE name='meta'").fetchone()
        if has_meta and db.execute("SELECT 1 FROM meta WHERE k='config'").fetchone():
            marker=db.execute("SELECT v FROM meta WHERE k='v12_objective'").fetchone()
            if not marker or unpack(marker[0])!="fullmap":raise ValueError("不是完整星图队列，请使用独立数据库")
        self.counts=None
        v9.Search.__init__(self,a,db)
        self.counts=collections.Counter(dict(db.execute("SELECT kind,count(*) FROM work GROUP BY kind")))
        if self.counts[2] or self.counts[3]:raise ValueError("完整星图队列不应含挑战任务")
        self.best_name="best-route-v12-fullmap"+("-"+Path(a.db).stem if a.db else "")+".json"
        self.config.update(mode="earliest-37-stars",scheduler="V11-single-writer",workers=a.workers,watermark=a.watermark)
        self.mode="最快37颗星"
        for k in ("缓存证明剪枝","普通水位暂停","挑战水位暂停","物理任务","任务合并","等待较长轨迹","写入批次","写入确认","写入冲突重试","最大写入积压","满星图测试","直接购买终点","坍缩购买终点"):
            self.stats.setdefault(k,0)
        self.setmeta("v12_objective","fullmap");self.db.commit()
    def finish_floor(self,m):
        # Every missing star takes 0.5s; no challenge or entry requirement.
        return .5*(37-m.bit_count())
    def cheap(self,x):
        remaining=sum(g.C[i] for i in range(37) if not x.m>>i&1)
        need=max(0.,remaining-x.s)
        strength=g.strength(x.m,0 if x.r<2 else 1)
        # Heuristic only: favor both current production and remaining cost.
        return x.t+self.finish_floor(x.m)+340.*math.exp(-max(0.,strength)/100.)*(math.log1p(need)/math.log1p(8448))/((1+x.s)**.13)
    def progress(self,force=False):
        if force or time.monotonic()-self.last>=10:
            print("队列分布 普通",self.counts[0],"坍缩生成",self.counts[1],"挑战 0","买满37颗最快",g.fmt(self.best),flush=True)
        v6.QueueSearch.progress(self,force)
    def prepass(self):pass
    def fullmap_collapse_prepass(self):pass
    def rerank(self):pass
    def save(self):
        if not self.hist:return
        g.atomic_json(ROOT/self.best_name,dict(model="V5-reset-corrected-dt0.1",objective="earliest-37-stars",best=[self.best,self.hist],stats=self.stats,config=self.config,wall_seconds=time.monotonic()-self.started))
        lines=[f"最快买满37颗星：{g.fmt(self.best)} ({self.best:.6f}秒)","只优化买满星图，不进入挑战；模拟而非游戏实测。"]
        t=0.
        for i,h in enumerate(self.hist,1):
            t+=h["time"]+(.5*len(h["bought"]))+(1. if h["kind"]=="collapse" else 0.)
            lines.append(f"第{i}阶段 {h['kind']} | 生产 {h['time']:.3f}s | 累计 {g.fmt(t)} | 已购 {h['mask'].bit_count()}/37 | 坍缩奖励 {h.get('dust',0):.6g} | 余额 {h['after']:.6g}")
            if h["bought"]:lines.append("购买："+" → ".join(g.names[j] for j in h["bought"]))
        p=ROOT/self.best_name.replace(".json",".txt");tmp=p.with_suffix(".tmp");tmp.write_text("\n".join(lines),encoding="utf-8");tmp.replace(p)
    def goal(self,t,hist,kind):
        self.stats["满星图测试"]+=1;self.stats["直接购买终点" if kind=="buy_full" else "坍缩购买终点"]+=1
        if t<self.best:
            self.update(t,hist)
            print("37颗星买满",g.fmt(t),flush=True)
    def terminal_options(self,x,tr):
        o=self.full_order(x.m);c=sum(g.C[i] for i in o);op=.5*len(o)
        # A terminal purchase does not require collapse or 1e40.
        if x.s>=c:
            rec=dict(kind="buy_full",time=0.,dust=0.,energy=None,before=x.s,after=x.s-c,bought=list(o),mask=ALL,reset_mask=x.start,retained_upgrades=x.u)
            self.goal(x.t+op,x.hist+(rec,),"buy_full")
        else:
            ix=np.flatnonzero(tr[:,3]>=c)
            if len(ix):
                tt,d,h,b,e,E,pre,u=map(float,tr[ix[0]])
                rec=dict(kind="buy_full",time=tt,dust=0.,energy=h,before=b,after=b-c,bought=list(o),mask=ALL,reset_mask=x.start,retained_upgrades=int(u))
                self.goal(x.t+tt+op,x.hist+(rec,),"buy_full")
        if not self.max_rounds or x.r<self.max_rounds:
            ix=np.flatnonzero((tr[:,1]>0)&(tr[:,1]+tr[:,3]>=c))
            if len(ix):
                tt,d,h,b,e,E,pre,u=map(float,tr[ix[0]])
                y=self.child(x,ALL,c,o,(b+d,tt,d,h,e+d,int(u)))
                self.goal(y.t,y.hist,"collapse")
    def enqueue(self,x,seed=False):
        if x.m==ALL:
            self.goal(x.t,x.hist,"collapse");return
        super().enqueue(x,seed)
    def consume(self,x,kind,row,m,c,o):
        if kind!=1:raise RuntimeError("目标不含挑战")
        return super().consume(x,kind,row,m,c,o)
    def apply_normal(self,x,p,tr):
        self.stats["状态"]+=1;self.stats["实测评分"]+=1
        self.terminal_options(x,tr)
        self.learn_existing(x,tr,x.start)
        if self.max_rounds and x.r>=self.max_rounds:return
        # Once the goal is reached, later reward events cannot improve it.
        floor=self.finish_floor(x.m)
        collapse=[v for v in self.collapse_rows(x,tr) if x.t+v[1]+1+floor<self.best]
        if not collapse:
            self.stats["无坍缩剪枝"]+=1;return
        if p<0:p=self.cheap(x)
        # Actual trajectory provides a cost-progress scheduling signal.
        # All candidate sets remain available; no heuristic pruning.
        need=max(1.,sum(g.C[i] for i in range(37) if not x.m>>i&1)-x.s)
        estimate=min(x.t+v[1]+floor+100.*max(0.,1.-v[2]/need) for v in collapse)
        self.make_group(x,1,collapse,estimate)
    def seed_prefix(self,hist):
        x=g.State(0,0.,0.,0,0.,())
        for rec in hist:
            if x.m==ALL:break
            if rec["kind"]!="collapse":break
            if self.max_rounds and x.r>=self.max_rounds:break
            m,c=g.valid_order(x.m,rec["bought"])
            tr=self.curve(x,limit=float(rec["time"])+.1)
            if not len(tr):break
            self.terminal_options(x,tr)
            rows=tr[(tr[:,1]>=rec["dust"])&(tr[:,3]+tr[:,1]>=c)]
            if not len(rows):break
            tt,d,h,b,e,E,pre,u=map(float,rows[0])
            x=self.child(x,m,c,tuple(rec["bought"]),(b+d,tt,d,h,e+d,int(u)))
            self.enqueue(x,seed=True)
    def init_bound(self):
        if self.resuming and self.hist:
            print("恢复37颗星队列",self.pending,"最快",g.fmt(self.best),flush=True);return
        for name in ("best-route-v11.json","best-route-v10-fullmap.json","best-route-v10.json"):
            p=ROOT/name
            if p.exists():
                try:self.seed_prefix(json.loads(p.read_text(encoding="utf-8"))["best"][1])
                except (ValueError,KeyError,IndexError) as e:print("种子验证失败",e,flush=True)
        self.checkpoint()
        print("37颗星目标初始上界",g.fmt(self.best),"挑战模拟关闭",flush=True)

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
    dbpath=Path(a.db or ROOT/("search-v12-fullmap"+suffix+".sqlite")).resolve()
    dbpath.parent.mkdir(parents=True,exist_ok=True)
    import msvcrt
    with open(str(dbpath)+".lock","a+b") as lock:
        if lock.tell()==0:lock.write(b"0");lock.flush()
        lock.seek(0)
        try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise SystemExit("队列正在运行")
        with (ROOT/("search-v12-fullmap"+suffix+".log")).open("a",encoding="utf-8") as log:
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
                    s.save();print("V12买满37颗最快",g.fmt(s.best),"待处理",s.pending," | "+" ".join(f"{k}={v:,}" for k,v in s.stats.items()),flush=True);s.prod.close()
                db.close();sys.stdout=sys.stdout.console
if __name__=="__main__":main()
