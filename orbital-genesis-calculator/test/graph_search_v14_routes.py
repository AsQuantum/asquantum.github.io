"""V14 complete-route evolutionary optimizer for earliest 37 stars.
Persistent trials and population. V8 physics, V11 batched cache writer.
No challenge. Heuristic, not exhaustive.
"""
import argparse, collections, concurrent.futures as cf, hashlib, json, math, multiprocessing as mp, os, pickle, random, sqlite3, sys, time
from pathlib import Path
import numpy as np
import graph_search_ranked_v5 as g
from production_cache_v8 import Production,key,SIG
import worker_v11 as w
ROOT=Path(__file__).parent
ALL=(1<<37)-1
TOTAL=sum(g.C)
def pack(x):return pickle.dumps(x,protocol=5)
def unpack(x):return pickle.loads(x)
def cost(m):return sum(g.C[i] for i in range(37) if m>>i&1)
def order_to(m,target):
    o=[]
    while m!=target:
        f=g.available(m)&target
        if not f:break
        i=(f&-f).bit_length()-1;o.append(i);m|=1<<i
    return m,tuple(o)
def normalize(plan):
    out=[];m=0
    for target,reward in plan:
        n,o=order_to(m,int(target)|m)
        if n==ALL:break
        if n!=m:
            out.append((n,max(1,int(reward))))
            m=n
    return tuple(out)
def genome(hist):
    return normalize([(h["mask"],round(h["dust"])) for h in hist if h["kind"]=="collapse" and h["mask"]!=ALL])
def child(x,m,o,row):
    tt,d,H,b,e,E,pre,u=map(float,row);c=cost(m^x.m)
    t=x.t+tt+1+.5*len(o)
    rec=dict(kind="collapse",time=tt,dust=d,energy=H,before=b+d,after=b+d-c,bought=list(o),mask=m,reset_mask=x.m,retained_upgrades=int(u) if x.m>>13&1 else 0)
    return g.State(m,b+d-c,e+d,x.r+1,t,x.hist+(rec,),x.m,rec["retained_upgrades"])
def terminal(x,tr):
    _,o=order_to(x.m,ALL);c=cost(ALL^x.m);op=.5*len(o)
    best=None
    if x.s>=c:
        rec=dict(kind="buy_full",time=0.,dust=0.,energy=None,before=x.s,after=x.s-c,bought=list(o),mask=ALL,reset_mask=x.start,retained_upgrades=x.u)
        best=(x.t+op,x.hist+(rec,))
    elif len(tr):
        ix=np.flatnonzero(tr[:,3]>=c)
        if len(ix):
            tt,d,H,b,e,E,pre,u=map(float,tr[ix[0]])
            rec=dict(kind="buy_full",time=tt,dust=0.,energy=H,before=b,after=b-c,bought=list(o),mask=ALL,reset_mask=x.start,retained_upgrades=int(u))
            best=(x.t+tt+op,x.hist+(rec,))
    if len(tr):
        ix=np.flatnonzero((tr[:,1]>0)&(tr[:,1]+tr[:,3]>=c))
        if len(ix):
            y=child(x,ALL,o,tr[ix[0]])
            if best is None or y.t<best[0]:best=(y.t,y.hist)
    return best

class Opt:
    def __init__(self,a,db):
        self.a=a;self.db=db;self.rng=random.Random(a.seed);self.start=time.monotonic();self.last=self.start
        self.path=str(Path(a.cache_db or ROOT/"production-cache-v8.sqlite").resolve())
        self.prod=Production(self.path);self.prod.close()
        self.db.executescript("""
        CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v BLOB NOT NULL) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS trials(plan BLOB PRIMARY KEY,t REAL,progress INTEGER NOT NULL,elapsed REAL NOT NULL,hist BLOB) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS population(plan BLOB PRIMARY KEY,t REAL NOT NULL,hist BLOB NOT NULL) WITHOUT ROWID;
        """)
        conf=(SIG,not a.no_jump,a.seed,a.slack)
        if self.meta("conf") not in (None,conf):raise ValueError("模型或搜索参数变化，请另用--db")
        self.set("conf",conf)
        self.best=self.meta("best") or (math.inf,())
        self.stats=self.meta("stats") or dict(trials=0,complete=0,fail=0,updates=0,cache=0,new=0,extend=0,merged=0,batches=0)
        st=self.meta("rng")
        if st:self.rng.setstate(st)
        self.out=ROOT/("best-route-v14"+("-"+Path(a.db).stem if a.db else "")+".json")
        self.seeds=[]
        for name in ("best-route-v14.json","best-route-v13-focus.json","best-route-v13-focus-search-v13-wide.json","best-route-v12-fullmap.json","best-route-v10-fullmap.json"):
            p=ROOT/name
            if not p.exists():continue
            t,h=json.loads(p.read_text(encoding="utf-8"))["best"];self.seeds.append(genome(h))
            if self.best[0]==math.inf:self.best=(float(t),tuple(h))
        if not self.seeds:raise RuntimeError("缺少已验证的初始路线")
        self.db.commit()
    def meta(self,k):
        r=self.db.execute("SELECT v FROM meta WHERE k=?",(k,)).fetchone()
        return unpack(r[0]) if r else None
    def set(self,k,v):self.db.execute("INSERT INTO meta VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v",(k,pack(v)))
    def checkpoint(self):
        self.set("best",self.best);self.set("stats",self.stats);self.set("rng",self.rng.getstate());self.db.commit()
    def save(self):
        g.atomic_json(self.out,dict(model="V5-reset-corrected-dt0.1",objective="earliest-37-stars",best=self.best,stats=self.stats))
        lines=[f"最快买满37颗星：{g.fmt(self.best[0])} ({self.best[0]:.9f}s)","完整路线变异搜索；不是游戏实测或最优证明。"]
        for h in self.best[1]:
            lines.append(f"{h['kind']} {h['time']:.6f}s | 星尘 {h['dust']:.6g} | {h['mask'].bit_count()}/37 | 余额 {h['after']:.6g}")
            lines.append("购买："+" → ".join(g.names[i] for i in h["bought"]))
        self.out.with_suffix(".txt").write_text("\n".join(lines),encoding="utf-8")
    def mutate(self,plan):
        r=self.rng;seq=list(plan)
        if not seq:return tuple()
        j=r.randrange(len(seq));mode=r.randrange(8)
        m,d=seq[j]
        if mode<3:
            if mode==0:nd=d+r.choice((-8,-4,-2,-1,1,2,4,8))
            elif mode==1:nd=round(d*math.exp(r.uniform(-.35,.35)))
            else:nd=cost(m^(seq[j-1][0] if j else 0))+r.choice((0,1,2,5,10,25))
            seq[j]=(m,max(1,nd))
        elif mode==3:
            # Advance a legal node, including a future constellation prerequisite.
            f=g.available(m)
            if f:
                ids=[i for i in range(37) if f>>i&1]
                i=r.choice(ids);seq[j]=(m|1<<i,d)
        elif mode==4:
            prev=seq[j-1][0] if j else 0
            ids=[i for i in range(37) if (m^prev)>>i&1]
            if ids:seq[j]=(m^(1<<r.choice(ids)),d)
        elif mode==5 and len(seq)>1:
            del seq[j]
        elif mode==6 and len(seq)<5:
            prev=seq[j-1][0] if j else 0
            new=prev
            for _ in range(r.randint(1,4)):
                f=g.available(new)&m
                if not f:break
                ids=[i for i in range(37) if f>>i&1];new|=1<<r.choice(ids)
            if new!=prev and new!=m:seq.insert(j,(new,max(1,cost(new^prev))))
        else:
            # Replace a stage with one of the previously verified purchase masks.
            base=r.choice(self.seeds);k=min(j,len(base)-1)
            if k>=0:
                nm,nd=base[k];seq[j]=(nm,nd)
        return normalize(seq)
    def next_plans(self):
        # True completion time determines elites; retain distinct purchase
        # sequences to avoid a population of only tiny reward differences.
        pop=[];masks=collections.Counter()
        for p,t in self.db.execute("SELECT plan,t FROM population ORDER BY t LIMIT 512"):
            z=unpack(p);mk=tuple(m for m,d in z)
            if masks[mk]<4:pop.append(z);masks[mk]+=1
            if len(pop)>=32:break
        base=genome(self.best[1]);parents=[base]+pop+self.seeds
        plans={}
        for z in self.seeds+[base]:
            if not self.db.execute("SELECT 1 FROM trials WHERE plan=?",(pack(z),)).fetchone():plans[z]=None
        # Explicitly test all legal first-stage small-budget sets once.
        # Keep later target masks; the first reward is at least the actual cost.
        if not self.meta("root_done"):
            cursor=self.meta("root_cursor") or 0
            opts=list(g.combinations(0,12))
            opts.sort(key=lambda v:(v[1],v[0]))
            stop=min(len(opts),cursor+max(0,self.a.batch-len(plans)))
            for m,c,o in opts[cursor:stop]:
                if not m:continue
                z=normalize(((m,max(1,c)),)+base[1:])
                if z and not self.db.execute("SELECT 1 FROM trials WHERE plan=?",(pack(z),)).fetchone():plans[z]=None
            self.set("root_cursor",stop)
            if stop>=len(opts):self.set("root_done",True)
        for _ in range(self.a.batch*40):
            if len(plans)>=self.a.batch:break
            z=rbase=self.rng.choice(parents)
            for _ in range(self.rng.choice((1,1,2,3))):z=self.mutate(z)
            if not z or z in plans:continue
            if not self.db.execute("SELECT 1 FROM trials WHERE plan=?",(pack(z),)).fetchone():plans[z]=None
        return list(plans)[:self.a.batch]
    def run_batch(self,plans,pool,writer):
        ceiling=self.best[0]+self.a.slack
        root=g.State(0,0.,0.,0,0.,())
        active=[(z,root,0,None) for z in plans];done=[]
        while active:
            groups=collections.defaultdict(list);requests={}
            for z,x,j,best in active:
                lim=ceiling-x.t-.5*(37-x.m.bit_count())
                if lim<=0:
                    done.append((z,x,best));continue
                k=key(x,False,not self.a.no_jump);groups[k].append((z,x,j,best,lim))
                if k not in requests or lim>requests[k][1]:requests[k]=(x,lim)
            futures={k:pool.submit(w.calculate,(False,x,lim,not self.a.no_jump)) for k,(x,lim) in requests.items()}
            packets={k:f.result() for k,f in futures.items()}
            self.stats["merged"]+=sum(len(v)-1 for v in groups.values())
            nxt=[];writes=[]
            for k,items in groups.items():
                p=packets[k];tr=w.decode(p);aliases=[]
                for z,x,j,best,lim in items:
                    curve,a,req=w.consumer(p,tr,x,lim,False,not self.a.no_jump);aliases.append(a)
                    end=terminal(x,curve)
                    if end and (best is None or end[0]<best[0]):best=end
                    if j>=len(z):
                        done.append((z,x,best));continue
                    m,d=z[j];nm,o=order_to(x.m,m|x.m);c=cost(nm^x.m)
                    ix=np.flatnonzero((curve[:,1]>=d)&(curve[:,1]+curve[:,3]>=c))
                    if not len(ix) or not o:
                        done.append((z,x,best));continue
                    y=child(x,nm,o,curve[ix[0]])
                    nxt.append((z,y,j+1,best))
                writes.append(w.writer_item(p,aliases,[]))
                for name,val in zip(("cache","extend","new"),p[8][:3]):self.stats[name]+=val
            if writes:
                ack=writer.submit(w.commit_batch,writes).result()
                if not all(ack):raise RuntimeError("缓存写入竞争，请停止其他求解器后重试")
                self.stats["batches"]+=1
            active=nxt
        for z,x,end in done:
            self.stats["trials"]+=1
            if end:
                self.stats["complete"]+=1;t,h=end;actual=genome(h)
                self.db.execute("INSERT OR IGNORE INTO trials VALUES(?,?,?,?,?)",(pack(z),t,37,t,pack(h)))
                self.db.execute("INSERT INTO population VALUES(?,?,?) ON CONFLICT(plan) DO UPDATE SET t=excluded.t,hist=excluded.hist WHERE excluded.t<population.t",(pack(actual),t,pack(h)))
                if t<self.best[0]-1e-9:
                    self.best=(t,h);self.stats["updates"]+=1
                    print("刷新",g.fmt(t),"奖励",[v["dust"] for v in h],flush=True)
            else:
                self.stats["fail"]+=1
                self.db.execute("INSERT OR IGNORE INTO trials VALUES(?,?,?,?,?)",(pack(z),None,x.m.bit_count(),x.t,None))
        self.checkpoint();self.save()
    def run(self):
        ctx=mp.get_context("spawn")
        initial=self.stats["trials"]
        with cf.ProcessPoolExecutor(max_workers=1,mp_context=ctx,initializer=w.init_writer,initargs=(self.path,)) as writer,cf.ProcessPoolExecutor(max_workers=self.a.workers,mp_context=ctx,initializer=w.init_reader,initargs=(self.path,)) as pool:
            while True:
                if self.a.seconds and time.monotonic()-self.start>=self.a.seconds:break
                if self.a.trials and self.stats["trials"]-initial>=self.a.trials:break
                plans=self.next_plans()
                if not plans:break
                self.run_batch(plans,pool,writer)
                if time.monotonic()-self.last>=5:
                    self.last=time.monotonic();print("完整路线",self.stats,"最快",g.fmt(self.best[0]),flush=True)
        self.checkpoint();self.save()
def main():
    p=argparse.ArgumentParser();p.add_argument("--workers",type=int,default=6);p.add_argument("--batch",type=int,default=32);p.add_argument("--seconds",type=float,default=0);p.add_argument("--trials",type=int,default=0);p.add_argument("--slack",type=float,default=45.);p.add_argument("--seed",type=int,default=42);p.add_argument("--db");p.add_argument("--cache-db");p.add_argument("--no-jump",action="store_true")
    a=p.parse_args()
    if not 1<=a.workers<=61 or not 1<=a.batch<=128 or a.slack<0:p.error("invalid workers/batch/slack")
    import msvcrt
    path=Path(a.db or ROOT/"search-v14-routes.sqlite").resolve()
    with open(str(path)+".lock","a+b") as lock:
        if lock.tell()==0:lock.write(b"0");lock.flush()
        lock.seek(0)
        try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise SystemExit("队列正在运行")
        db=sqlite3.connect(path,timeout=60);db.execute("PRAGMA journal_mode=WAL");db.execute("PRAGMA synchronous=FULL")
        opt=Opt(a,db)
        try:opt.run()
        except KeyboardInterrupt:
            db.rollback();opt.best=opt.meta("best") or opt.best;opt.stats=opt.meta("stats") or opt.stats
            print("暂停，已提交路线及生产缓存保留",flush=True)
        finally:opt.save();print("V14最快",g.fmt(opt.best[0]),opt.stats,flush=True);db.close()
if __name__=="__main__":main()
