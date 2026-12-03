"""V9 parallel production; single transactional scheduler, durable work rows."""
import os,sys,math,json,time,sqlite3,hashlib,zlib,argparse
import concurrent.futures as cf
import multiprocessing as mp
from pathlib import Path
import numpy as np
import graph_search_v8 as v8
import graph_search_v6 as v6
import graph_search_ranked_v5 as g
from production_cache_v8 import key as pk,at
from solve_event_v5 import DT
import worker_v9 as w
ROOT=Path(__file__).parent
pack,unpack=v6.pack,v6.unpack

class Search(v8.RoundSearch):
    def __init__(self,a,db):
        self.entry_mode=a.entry_mode
        v8.VERSION="v9-"+a.entry_mode+"-"+hashlib.sha256(Path(__file__).read_bytes()+(ROOT/"worker_v9.py").read_bytes()).hexdigest()[:16]
        super().__init__(a,db)
        self.best_name="best-route-v9"+("-manual" if not self.hands_free else "")+("-"+a.entry_mode if a.entry_mode!="current" else "")+".json"
        self.config.update(mode="parallel-rounds",entry_mode=a.entry_mode,workers=a.workers)
        self.cache_path=str(Path(a.cache_db or ROOT/"production-cache-v8.sqlite").resolve())
        self.db.execute("CREATE TABLE IF NOT EXISTS terminal_seen(k BLOB PRIMARY KEY,t REAL NOT NULL) WITHOUT ROWID")
        self.db.commit()
        for k in ("并发提交","并发完成","挑战超时","挑战成功","挑战等效去重","竞争续算","挑战实测学习"):
            self.stats.setdefault(k,0)
    def unlocked(self,x):
        return self.entry_mode=="any" or (self.entry_mode=="ever" and any(h["kind"]=="collapse" and h["energy"]>=1e40 for h in x.hist))
    def statekey(self,x):return pack((g.state_key(x),self.unlocked(x)))
    def enqueue(self,x,seed=False):
        if x.t+self.finish_floor(x.m)>=self.best:
            self.stats["时间剪枝"]+=1;return
        k=self.statekey(x)
        old=self.db.execute("SELECT t FROM seen WHERE k=?",(k,)).fetchone()
        if old is not None and old[0]<=x.t:
            self.stats["精确去重"]+=1;return
        self.db.execute("INSERT INTO seen VALUES(?,?) ON CONFLICT(k) DO UPDATE SET t=excluded.t",(k,x.t))
        self.put(-1000.-x.r if seed else self.cheap(x),0,x);self.stats["入队"]+=1
    def current(self,x):
        r=self.db.execute("SELECT t FROM seen WHERE k=?",(self.statekey(x),)).fetchone()
        return r is not None and r[0]==x.t
    def init_bound(self):
        if self.resuming and self.hist:
            print("恢复V9队列",self.pending,"最快",g.fmt(self.best),flush=True);return
        for name in (self.best_name,"best-route-v8.json","best-route-v5-ranked.json","bounded-results.json"):
            p=ROOT/name
            if not p.exists():continue
            try:
                self.replay(json.loads(p.read_text(encoding="utf-8"))["best"][1])
                for x in self.seed_states:self.enqueue(x,seed=True)
                if self.hist:break
            except (KeyError,ValueError,IndexError) as e:print("种子重放失败",e,flush=True)
        self.checkpoint()
        print("V9上界",g.fmt(self.best),"已有可行路线",bool(self.hist),flush=True)
    def entry_rows(self,x,tr):
        if not self.unlocked(x):
            yield from super().entry_rows(x,tr);return
        E=1e9 if x.start>>34&1 else 1e6 if x.start>>33&1 else 1e3 if x.start>>31&1 else 10.
        last=(x.s,x.e,x.u)
        yield (0.,0.,E,float(x.s),float(x.e),int(x.u))
        for tt,d,h,s,e,E,pre,u in tr:
            if x.t+tt+1>=self.best:break
            sig=(s,e,int(u))
            if last==sig:continue
            last=sig
            yield (float(tt),float(d),float(h),float(s),float(e),int(u))
    def learn_existing(self,x,tr,parent,ch=False):
        if (x.m&~parent).bit_count()<2 or parent&~x.m:return
        phase=2 if ch else (0 if x.r<=2 else 1)
        ctx=pack((x.s,x.e,x.r,x.start&g.START,x.u,self.jump))
        if self.db.execute("SELECT 1 FROM learned WHERE parent=? AND mask=? AND phase=? AND context=?",(parent,x.m,phase,ctx)).fetchone():return
        ref=g.State(parent,x.s,x.e,x.r,x.t,(),parent if ch else x.start,(x.u if parent>>13&1 else 0) if ch else x.u)
        k=pk(ref,ch,self.jump)
        for exp in ((42,) if ch else ((12,) if phase==0 else (40,20,12))):
            a=self.prod.db.execute("SELECT seconds FROM landmarks WHERE k=? AND exponent=?",(k,exp)).fetchone()
            b=tr if ch else at(tr,10.**exp)
            if a and math.isfinite(b) and b>0:
                self.db.execute("INSERT OR IGNORE INTO learned(parent,mask,phase,ratio,context) VALUES(?,?,?,?,?)",(parent,x.m,phase,a[0]/b,ctx))
                self.stats["挑战实测学习" if ch else "组合实测学习"]+=1;return
    def apply_normal(self,x,p,tr):
        self.stats["状态"]+=1;self.stats["实测评分"]+=1
        if p<0:p=self.cheap(x)
        self.learn_existing(x,tr,x.start)
        collapse=list(self.collapse_rows(x,tr));entry=list(self.entry_rows(x,tr))
        if not collapse and not entry:self.stats["无坍缩剪枝"]+=1;return
        if entry:self.make_group(x,2,entry,x.t+entry[0][0]+max(8.,.2*(p-x.t)))
        if collapse and (not self.max_rounds or x.r<self.max_rounds):
            self.make_group(x,1,collapse,x.t+collapse[0][1]+max(10.,.5*(p-x.t)))
    def terminal_current(self,x):
        r=self.db.execute("SELECT t FROM terminal_seen WHERE k=?",(pk(x,True,self.jump),)).fetchone()
        return r is not None and r[0]==x.t
    def consume(self,x,kind,row,m,c,o):
        if kind==1:return super().consume(x,kind,row,m,c,o)
        self.stats["轮询组合"]+=1;self.stats["组合"]+=1;self.stats["候选"]+=1
        tt,d,h,b,e,u=row;t=x.t+tt+1+.5*len(o)
        if t+DT/3.1625>=self.best:self.stats["时间剪枝"]+=1;return
        rec=dict(kind="enter",time=tt,dust=d,energy=h,before=b,after=b-c,bought=list(o),mask=m,reset_mask=m,retained_upgrades=int(u) if m&(1<<13) else 0)
        st=g.State(m,b-c,e,x.r,t,x.hist+(rec,),m,rec["retained_upgrades"])
        k=pk(st,True,self.jump)
        old=self.db.execute("SELECT t FROM terminal_seen WHERE k=?",(k,)).fetchone()
        if old is not None and old[0]<=t:
            self.stats["挑战等效去重"]+=1;return
        self.db.execute("INSERT INTO terminal_seen VALUES(?,?) ON CONFLICT(k) DO UPDATE SET t=excluded.t",(k,t))
        self.put(t+25.,3,st,x.m)
    def accept(self,x,parent,result):
        success,tt,H,E=result
        if not success:self.stats["挑战超时"]+=1;return
        self.stats["挑战成功"]+=1;self.learn_existing(x,tt,parent,True)
        total=x.t+tt
        if total<self.best:
            self.update(total,x.hist+(dict(kind="challenge",time=float(tt),energy=float(H),before=x.s,after=x.s,bought=[],mask=x.m),))
    def remove(self,ident):
        self.db.execute("DELETE FROM work WHERE id=?",(ident,));self.pending-=1;self.stats["出队"]+=1
    def run_queue(self):
        pool=cf.ProcessPoolExecutor(max_workers=self.args.workers,mp_context=mp.get_context("spawn"),initializer=w.init,initargs=(self.cache_path,))
        jobs={}
        def take(kind,oldest=False):
            rows=self.db.execute("SELECT id,p,kind,data,cur FROM work WHERE kind=? ORDER BY "+("id" if oldest else "p,id")+" LIMIT ?",(kind,len(jobs)+1)).fetchall()
            return next((r for r in rows if r[0] not in jobs),None)
        print("计算进程",self.args.workers,"共享缓存",self.cache_path,flush=True)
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
                    self.tick+=1
                # Each lane gets regular service; in-flight jobs keep their
                # durable rows until the result is committed.
                slot=self.tick%8;lanes=(0,3,1,0,3,2,1,0)
                order=[lanes[slot],0,3,1,2]
                if len(jobs)>=self.args.workers*2:order=[1,2]
                if len(jobs)>=self.args.workers*2 and self.pending-len(jobs)>self.args.workers*512:order=[]
                q=None
                for kind in dict.fromkeys(order):
                    q=take(kind,slot in (5,6))
                    if q:break
                if q is None:
                    self.checkpoint()
                    if jobs:
                        cf.wait([j[0] for j in jobs.values()],timeout=.05,return_when=cf.FIRST_COMPLETED);continue
                    if self.pending:raise RuntimeError("pending queue inconsistent")
                    break
                ident,p,kind,data,raw=q;x=unpack(data);cur=unpack(raw) if raw else None;self.depth=x.r
                self.tick+=1
                valid=self.terminal_current(x) if kind==3 else self.current(x)
                lim=self.best-x.t-(self.finish_floor(x.m) if kind!=3 else 0.)
                if not valid or lim<=0:
                    self.remove(ident)
                    self.stats["过期任务" if not valid else "时间剪枝"]+=1
                    if kind in (1,2):self.drop_group(cur)
                elif kind in (0,3):
                    self.phase="并行普通生产" if kind==0 else "并行挑战"
                    self.stats["轨迹" if kind==0 else "挑战模拟"]+=1
                    f=pool.submit(w.run,(0 if kind==0 else 1,x,lim,self.jump))
                    jobs[ident]=(f,p,kind,x,cur);self.stats["并发提交"]+=1
                else:
                    self.remove(ident);self.expand(x,p,kind,cur)
                if self.tick%16==0:self.checkpoint()
            self.checkpoint()
            print("队列已清空",flush=True)
        finally:
            # Outstanding work rows stay in DB; worker results already saved
            # in the production DB survive interruption.
            pool.shutdown(wait=True,cancel_futures=True)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--seconds",type=float,default=0);p.add_argument("--workers",type=int,default=min(6,max(1,(os.cpu_count() or 2)//2)))
    p.add_argument("--entry-mode",choices=("current","ever","any"),default="current")
    p.add_argument("--manual-challenge",action="store_true");p.add_argument("--no-jump",action="store_true")
    p.add_argument("--max-rounds",type=int,default=0);p.add_argument("--batch",type=int,default=32);p.add_argument("--cache-size",type=int,default=128)
    p.add_argument("--db");p.add_argument("--cache-db");p.add_argument("--test-only",action="store_true")
    a=p.parse_args()
    if a.test_only:v8.tests();return
    if not 1<=a.workers<=61 or a.batch<1:p.error("workers 1..61, batch >=1")
    suffix=("-manual" if a.manual_challenge else "")+("-"+a.entry_mode if a.entry_mode!="current" else "")
    dbpath=Path(a.db or ROOT/("search-v9"+suffix+".sqlite")).resolve()
    dbpath.parent.mkdir(parents=True,exist_ok=True)
    import msvcrt
    with open(str(dbpath)+".lock","a+b") as lock:
        if lock.tell()==0:lock.write(b"0");lock.flush()
        lock.seek(0)
        try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise SystemExit("队列正在运行")
        with (ROOT/("search-v9"+suffix+".log")).open("a",encoding="utf-8") as log:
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
                    s.save();print("V9最快",g.fmt(s.best),"待处理",s.pending," | "+" ".join(f"{k}={v:,}" for k,v in s.stats.items()),flush=True);s.prod.close()
                db.close();sys.stdout=sys.stdout.console
if __name__=="__main__":main()
