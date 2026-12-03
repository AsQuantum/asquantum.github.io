"""V10: evidence-based ranking and bounded candidate generation.
Compatible with V9's exact search-state schema and unchanged physics.
"""
import os,sys,math,json,time,sqlite3,argparse,collections,statistics,zlib
import concurrent.futures as cf
import multiprocessing as mp
from pathlib import Path
import numpy as np
import graph_search_v9 as v9
import graph_search_ranked_v5 as g
from production_cache_v8 import key as pk,SIG,arr
from solve_event_v5 import DT
import worker_v9 as w
ROOT=Path(__file__).parent
pack,unpack=v9.pack,v9.unpack
ALL=(1<<37)-1

def shape(x):
    k=g.challenge_key(x)
    return k[:5]+k[7:]
def bins(x):
    return (round(math.log10(1+x.s)*4),round(math.log10(1+x.e)*4) if x.m>>19&1 else 0)
def estimate(points):
    if 42 in points:return points[42]
    ex=sorted(e for e in points if 20<=e<42)
    if len(ex)<2:return None
    end=ex[-1];start=max((e for e in ex if e<=end-4),default=ex[0])
    if start==end:return None
    return points[end]+(42-end)*max(.01,(points[end]-points[start])/(end-start))
class Predictor:
    def __init__(self,db,jump):
        self.db=db;self.jump=jump;self.buckets=collections.defaultdict(dict);self.exact={}
        self.loaded=0
        # Load recent existing challenge requests, including timed-out runs.
        exists=db.execute("SELECT 1 FROM sqlite_master WHERE name='challenge_requests'").fetchone()
        if exists:
            rows=db.execute("SELECT c.k,c.descriptor FROM curves c JOIN (SELECT DISTINCT k FROM challenge_requests LIMIT 30000) q ON q.k=c.k").fetchall()
            for k,d in rows:
                sig,ch,j,m,s,e,r,start,u=unpack(d)
                if sig!=SIG or not ch or j!=jump:continue
                x=g.State(m,s,e,r,0.,(),start,u);self.observe(x,k)
    def observe(self,x,k=None):
        k=pk(x,True,self.jump) if k is None else k
        points=dict(self.db.execute("SELECT exponent,seconds FROM landmarks WHERE k=? AND exponent>=20",(k,)))
        pred=estimate(points)
        if pred is None:return
        self.loaded+=1
        if 42 in points:self.exact[k]=pred
        b=bins(x);group=self.buckets[shape(x)]
        old=group.get(b)
        quality=42 if 42 in points else max(points)
        if old is None or quality>=old[0]:group[b]=(quality,pred)
    def predict(self,x):
        k=pk(x,True,self.jump)
        if k in self.exact:return self.exact[k]
        group=self.buckets.get(shape(x));b=bins(x)
        if group:
            near=[]
            for i in range(-3,4):
                for j in range(-2,3):
                    v=group.get((b[0]+i,b[1]+j))
                    if v:near.append((abs(i)+abs(j),-v[0],v[1]))
            if near:return min(near)[2]
        # Benchmark-derived fallback, not a mathematical bound.
        return max(8.,min(240.,38.83*math.exp(max(-1.5,min(2.,(g.strength(34359738367,2)-g.strength(x.m,2))/160.)))*((1+10864.766)/(1+x.s))**.12))
    def time(self,x):return x.t+self.predict(x)

class Search(v9.Search):
    def __init__(self,a,db):
        # Keep V9 schema/signature intact so committed work resumes in place.
        self.counts=None
        super().__init__(a,db)
        self.best_name="best-route-v10"+("-manual" if not self.hands_free else "")+("-"+a.entry_mode if a.entry_mode!="current" else "")+".json"
        self.config.update(mode="v10-backpressure",workers=a.workers,watermark=a.watermark)
        self.counts=collections.Counter(dict(db.execute("SELECT kind,count(*) FROM work GROUP BY kind")))
        self.pred=Predictor(self.prod.db,self.jump)
        for k in ("缓存证明剪枝","挑战预测更新","超时学习","队列重排","完整星图试验","完整星图优先","普通水位暂停","挑战水位暂停"):
            self.stats.setdefault(k,0)
        self.fullbest=self.meta("v10_fullbest") or (math.inf,())
        self.mode="V10缓存预测及队列限流"
    def put(self,p,kind,x,cur=None):
        if kind==3 and hasattr(self,"pred"):p=self.pred.time(x)
        super().put(p,kind,x,cur)
        if self.counts is not None:self.counts[kind]+=1
    def remove(self,ident):
        row=self.db.execute("SELECT kind FROM work WHERE id=?",(ident,)).fetchone()
        super().remove(ident)
        if row:self.counts[row[0]]-=1
    def checkpoint(self):
        if hasattr(self,"fullbest"):self.setmeta("v10_fullbest",self.fullbest)
        super().checkpoint()
    def progress(self,force=False):
        now=time.monotonic()
        if force or now-self.last>=10:
            print("队列分布 普通",self.counts[0],"坍缩生成",self.counts[1],"入口生成",self.counts[2],"挑战",self.counts[3],"完整星图最快",g.fmt(self.fullbest[0]),flush=True)
        super().progress(force)
    def init_bound(self):
        super().init_bound()
        print("读取挑战实测预测样本",self.pred.loaded,"| 生产队列水位",self.args.watermark,flush=True)
    def full_order(self,m):
        order=[]
        while m!=ALL:
            a=g.available(m)
            if not a:raise ValueError("星图无法连通")
            i=(a&-a).bit_length()-1;order.append(i);m|=1<<i
        return tuple(order)
    def prepass(self):
        if self.meta("v10_fullmap_prepass"):return
        # Evaluate a full-map route independently of the incumbent cutoff.
        # Reconstruct the current verified collapse prefix exactly.
        x=g.State(0,0.,0.,0,0.,());prefix=tuple(self.hist)
        for rec in prefix:
            if rec["kind"]!="collapse":break
            m,c=g.valid_order(x.m,rec["bought"])
            tr=self.curve(x,limit=float(rec["time"])+.1)
            rows=tr[(tr[:,1]>=rec["dust"])&(tr[:,3]+tr[:,1]>=c)]
            if not len(rows):break
            tt,d,h,s,e,E,pre,u=map(float,rows[0])
            x=self.child(x,m,c,tuple(rec["bought"]),(s+d,tt,d,h,e+d,int(u)))
        o=self.full_order(x.m);cost=sum(g.C[i] for i in o)
        print("完整星图优先试验：已购",x.m.bit_count(),"剩余成本",cost,flush=True)
        if g.full(x.m,8,14) or x.s>=cost:
            tr=self.curve(x,limit=max(40.,min(120.,self.best+100-x.t)))
            rows=tr[(tr[:,3]>=cost)&((tr[:,2]>=1e40)|self.unlocked(x))]
            # Sample then refine the best neighborhood; all actual evaluated
            # trajectories saved to the shared production database.
            indices=set(np.linspace(0,len(rows)-1,min(48,len(rows)),dtype=int)) if len(rows) else set()
            bestidx=None
            def trial(j):
                nonlocal bestidx
                tt,d,h,s,e,E,pre,u=map(float,rows[j])
                t=x.t+tt+1+.5*len(o)
                rec=dict(kind="enter",time=tt,dust=d,energy=h,before=s,after=s-cost,bought=list(o),mask=ALL,reset_mask=ALL,retained_upgrades=int(u))
                st=g.State(ALL,s-cost,e,x.r,t,x.hist+(rec,),ALL,int(u))
                self.stats["完整星图试验"]+=1
                ch=self.challenge(st,limit=120.)
                self.pred.observe(st)
                if ch is None:return
                total=t+float(ch[0])
                if total<self.fullbest[0]:
                    bestidx=j
                    self.fullbest=(total,st.hist+(dict(kind="challenge",time=float(ch[0]),energy=float(ch[2]),before=st.s,after=st.s,bought=[],mask=ALL),))
                    self.save_full()
                    if total<self.best:self.update(total,self.fullbest[1])
            for j in sorted(indices):
                self.progress();trial(j)
            if bestidx is not None:
                radius=max(3,len(rows)//48)
                for j in range(max(0,bestidx-radius),min(len(rows),bestidx+radius+1)):
                    if j not in indices:self.progress();trial(j)
        self.setmeta("v10_fullmap_prepass",True);self.checkpoint()
    def fullmap_collapse_prepass(self):
        if self.meta("v10_fullmap_collapse_prepass"):return
        # A separate finite neighborhood experiment. Keep the full search
        # intact; these samples are only extra early incumbent candidates.
        prefix=tuple(self.hist);x=g.State(0,0.,0.,0,0.,());states=[x]
        for rec in prefix:
            if rec["kind"]!="collapse":break
            m,c=g.valid_order(x.m,rec["bought"])
            tr=self.curve(x,limit=float(rec["time"])+.1)
            rows=tr[(tr[:,1]>=rec["dust"])&(tr[:,3]+tr[:,1]>=c)]
            if not len(rows):break
            tt,d,h,b,e,E,pre,u=map(float,rows[0])
            x=self.child(x,m,c,tuple(rec["bought"]),(b+d,tt,d,h,e+d,int(u)));states.append(x)
        print("完整星图坍缩试验：比较第3次及第4次坍缩买满",flush=True)
        for x in states[2:4]:
            if self.max_rounds and x.r>=self.max_rounds:continue
            o=self.full_order(x.m);c=sum(g.C[i] for i in o)
            bound=min(self.fullbest[0],self.best+120.)
            horizon=bound-x.t-1-.5*len(o)-1-DT/3.1625
            if horizon<=0:continue
            tr=self.curve(x,limit=horizon)
            ev=[v for v in self.collapse_rows(x,tr) if v[0]>=c]
            if not ev:continue
            # Earliest affordable all-star purchase plus increasingly later
            # reward thresholds; retain actual balance and reset upgrade mask.
            idxs=set(np.linspace(0,len(ev)-1,min(8,len(ev)),dtype=int))
            idxs.update(min(len(ev)-1,j) for j in (0,1,3,8,16,32,64))
            for j in sorted(idxs):
                self.progress()
                y=self.child(x,ALL,c,o,ev[j])
                bound=min(self.fullbest[0],self.best+120.)
                if y.t+1>=bound:continue
                # Use the independent full-map upper bound for this local test,
                # not the unrestricted incumbent.
                tr2=self.curve(y,limit=bound-y.t-1)
                rows=tr2[(tr2[:,2]>=1e40)|self.unlocked(y)]
                if not len(rows):continue
                ix=set(np.linspace(0,len(rows)-1,min(10,len(rows)),dtype=int))
                ix.update(min(len(rows)-1,k) for k in (0,1,4,12,24))
                for k in sorted(ix):
                    self.progress()
                    tt,d,h,b,e,E,pre,u=map(float,rows[k])
                    t=y.t+tt+1;bound=min(self.fullbest[0],self.best+120.)
                    if t>=bound:continue
                    rec=dict(kind="enter",time=tt,dust=d,energy=h,before=b,after=b,bought=[],mask=ALL,reset_mask=ALL,retained_upgrades=int(u))
                    st=g.State(ALL,b,e,y.r,t,y.hist+(rec,),ALL,int(u))
                    self.stats["完整星图试验"]+=1
                    ch=self.challenge(st,limit=bound-t)
                    self.pred.observe(st)
                    if ch is None:continue
                    total=t+float(ch[0])
                    if total<self.fullbest[0]:
                        self.fullbest=(total,st.hist+(dict(kind="challenge",time=float(ch[0]),energy=float(ch[2]),before=b,after=b,bought=[],mask=ALL),));self.save_full()
                        if total<self.best:
                            self.update(total,self.fullbest[1]);self.enqueue(y,seed=True)
        self.setmeta("v10_fullmap_collapse_prepass",True);self.checkpoint()
    def save(self):
        super().save()
        if self.hist:
            p=ROOT/self.best_name.replace(".json",".txt")
            t=p.read_text(encoding="utf-8").replace("V5 最快模拟路线","V10 最快模拟路线",1)
            tmp=p.with_suffix(".tmp");tmp.write_text(t,encoding="utf-8");tmp.replace(p)
    def save_full(self):
        if math.isfinite(self.fullbest[0]):
            dst=ROOT/self.best_name.replace(".json","-fullmap.json")
            g.atomic_json(dst,dict(best=self.fullbest,model="V10-fullmap",entry_mode=self.entry_mode))
            print("完整星图路线",g.fmt(self.fullbest[0]),flush=True)
    def apply_normal(self,x,p,tr):
        super().apply_normal(x,p,tr)
        # Directly try an affordable ALL-node entry rather than waiting for
        # its combination rank. The regular round-robin remains unchanged.
        if self.counts[3]>=self.args.watermark:return
        if not g.full(x.m,8,14) and x.s<sum(g.C[i] for i in range(37) if not x.m>>i&1):return
        o=self.full_order(x.m);c=sum(g.C[i] for i in o)
        rows=[r for r in self.entry_rows(x,tr) if r[3]>=c]
        if not rows:return
        for j in sorted(set(np.linspace(0,len(rows)-1,min(5,len(rows)),dtype=int))):
            self.consume(x,2,rows[j],ALL,c,o);self.stats["完整星图优先"]+=1
    def accept(self,x,parent,result):
        success,tt,H,E=result
        self.pred.observe(x);self.stats["挑战预测更新"]+=1
        if not success:
            # Learn from a common reached energy milestone, not only 1e42.
            phase=2;ctx=pack((x.s,x.e,x.r,x.start&g.START,x.u,self.jump))
            if (x.m&~parent).bit_count()>=2 and not parent&~x.m:
                ref=g.State(parent,x.s,x.e,x.r,x.t,(),parent,x.u if parent>>13&1 else 0)
                a=pk(ref,True,self.jump);b=pk(x,True,self.jump)
                row=self.prod.db.execute("SELECT l.seconds,r.seconds FROM landmarks l JOIN landmarks r ON l.exponent=r.exponent WHERE l.k=? AND r.k=? AND l.exponent>=20 AND r.seconds>0 ORDER BY l.exponent DESC LIMIT 1",(a,b)).fetchone()
                if row:
                    cur=self.db.execute("INSERT OR IGNORE INTO learned(parent,mask,phase,ratio,context) VALUES(?,?,?,?,?)",(parent,x.m,phase,row[0]/row[1],ctx))
                    self.stats["超时学习"]+=cur.rowcount
        elif x.m==ALL and x.t+tt<self.fullbest[0]:
            self.fullbest=(x.t+tt,x.hist+(dict(kind="challenge",time=float(tt),energy=float(H),before=x.s,after=x.s,bought=[],mask=x.m),));self.save_full()
        super().accept(x,parent,result)
    def known(self,x,lim):
        k=pk(x,True,self.jump);flow=2.53*(1.25 if x.m>>28&1 else 1.)
        steps=max(0,int(lim*flow/DT+1e-10))
        row=self.prod.db.execute("SELECT steps,terminal,state FROM curves WHERE k=?",(k,)).fetchone()
        if row is None:return None
        s=arr(row[2],44).ravel()
        if row[1] and s[2]>=1e42:
            tt=s[0]*DT/flow
            return (1,float(tt),float(s[2]),float(s[1])) if tt<=lim+1e-10 else False
        if row[0]>=steps and s[2]<1e42:return False
        return None
    def rerank(self):
        # Incremental persistent migration of old V9 challenge priorities.
        stop=self.meta("v10_rerank_end")
        if stop is None:
            stop=self.db.execute("SELECT COALESCE(MAX(id),0) FROM work").fetchone()[0];self.setmeta("v10_rerank_end",stop)
        last=self.meta("v10_rerank_pos") or 0
        if last>=stop:return
        rows=self.db.execute("SELECT id,data FROM work WHERE kind=3 AND id>? AND id<=? ORDER BY id LIMIT 512",(last,stop)).fetchall()
        for i,b in rows:
            x=unpack(b);self.db.execute("UPDATE work SET p=? WHERE id=?",(self.pred.time(x),i))
        self.setmeta("v10_rerank_pos",rows[-1][0] if rows else stop)
        self.stats["队列重排"]+=len(rows)
    def run_queue(self):
        self.prepass()
        self.fullmap_collapse_prepass()
        pool=cf.ProcessPoolExecutor(max_workers=self.args.workers,mp_context=mp.get_context("spawn"),initializer=w.init,initargs=(self.cache_path,))
        jobs={}
        def take(kind,oldest=False):
            rows=self.db.execute("SELECT id,p,kind,data,cur FROM work WHERE kind=? ORDER BY "+("id" if oldest else "p,id")+" LIMIT ?",(kind,len(jobs)+1)).fetchall()
            return next((r for r in rows if r[0] not in jobs),None)
        print("V10计算进程",self.args.workers,"水位",self.args.watermark,flush=True)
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
                self.tick+=1;slot=self.tick%8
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
                    self.checkpoint()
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
                if self.tick%16==0:self.checkpoint()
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
        with (ROOT/("search-v10"+suffix+".log")).open("a",encoding="utf-8") as log:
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
                    s.save();print("V10最快",g.fmt(s.best),"待处理",s.pending," | "+" ".join(f"{k}={v:,}" for k,v in s.stats.items()),flush=True);s.prod.close()
                db.close();sys.stdout=sys.stdout.console
if __name__=="__main__":main()
