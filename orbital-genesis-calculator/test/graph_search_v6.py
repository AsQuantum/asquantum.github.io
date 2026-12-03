"""V6: reward-first global best-first, persistent SQLite queue.
Same V5 physics and action model. Priorities are not bounds; no beam or combination cap.
Only trusted local DB files may be opened (serialized Python states).
"""
import argparse, math, pickle, sqlite3, time, sys, json, hashlib
from pathlib import Path
from collections import OrderedDict
import numpy as np
import graph_search_ranked_v5 as g
from solve_event_v5 import DT
ROOT=Path(__file__).parent
VERSION="v6-reward-first-2"
def pack(o):return pickle.dumps(o,protocol=5)
def unpack(b):return pickle.loads(b)
def key(x):return pack(g.state_key(x))
def cursor(m):return [(m,g.available(m),0,0,(),False)]
def next_set(stack,budget,phase):
    # One connected extension per call; the cursor is serializable.
    while stack:
        m,a,e,c,o,y=stack[-1]
        if not y:
            stack[-1]=(m,a,e,c,o,True)
            return m,c,o
        if not a:
            stack.pop();continue
        ids=[];f=a
        while f:
            b=f&-f;f-=b;ids.append(b.bit_length()-1)
        def score(i):
            return (g.strength(m|1<<i,phase)-g.strength(m,phase))/(1+math.log1p(g.C[i]))
        i=max(ids,key=lambda i:(score(i),-i))
        b=1<<i;a^=b
        stack[-1]=(m,a,e|b,c,o,True)
        if c+g.C[i]<=budget:
            nm=m|b
            stack.append((nm,(a|g.A[i])&~(nm|e)&g.ALL,e,c+g.C[i],o+(i,),False))
    return None

def sets(m,budget,phase):
    st=cursor(m)
    while True:
        item=next_set(st,budget,phase)
        if item is None:return
        yield item

class QueueSearch(g.Search):
    def __init__(self,args,db):
        super().__init__(args.seconds,not args.manual_challenge,args.max_rounds,not args.no_jump,args.cache_size,0)
        self.args=args;self.db=db;self.best_name="best-route-v6.json" if self.hands_free else "best-route-v6-manual.json"
        self.mode="星尘优先全局队列";self.config=dict(mode="global",version=VERSION,max_rounds=args.max_rounds,jump=self.jump,batch=args.batch)
        self.stats.update(入队=0,出队=0,无坍缩剪枝=0,奖励事件=0,挑战入口=0,扩展批次=0,实测评分=0,过期任务=0)
        self.pending=0;self.events_cache=OrderedDict();self.tick=0
        self.db.executescript("""
        CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v BLOB);
        CREATE TABLE IF NOT EXISTS seen(k BLOB PRIMARY KEY,t REAL NOT NULL) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS work(id INTEGER PRIMARY KEY AUTOINCREMENT,p REAL NOT NULL,kind INTEGER NOT NULL,data BLOB NOT NULL,cur BLOB);
        CREATE INDEX IF NOT EXISTS work_priority ON work(p,id);
        CREATE INDEX IF NOT EXISTS work_kind ON work(kind,id);
        CREATE INDEX IF NOT EXISTS work_kind_priority ON work(kind,p,id);
        """)
        signature=tuple(hashlib.sha256((ROOT/n).read_bytes()).hexdigest() for n in ("solve_event_v5.py","graph_search_ranked_v5.py","node-benchmark-v5.json"))
        config=(VERSION,self.hands_free,self.max_rounds,self.jump,signature)
        old=self.meta("config")
        if old is not None and old!=config:raise ValueError("队列模型或参数不同；请使用不同 --db 文件。")
        self.resuming=old is not None
        if not self.resuming:
            self.setmeta("config",config)
            self.enqueue(g.State(0,0.,0.,0,0.,()))
        else:
            record=self.meta("record")
            if record:self.best,self.hist=record
            st=self.meta("stats")
            if st:self.stats.update(st)
        self.pending=self.db.execute("SELECT count(*) FROM work").fetchone()[0]
        self.db.commit()
    def meta(self,k):
        r=self.db.execute("SELECT v FROM meta WHERE k=?",(k,)).fetchone()
        return unpack(r[0]) if r else None
    def setmeta(self,k,v):
        self.db.execute("INSERT OR REPLACE INTO meta VALUES(?,?)",(k,pack(v)))
    def checkpoint(self):
        self.setmeta("record",(self.best,self.hist));self.setmeta("stats",self.stats)
        self.db.commit()
    def progress(self,force=False):
        now=time.monotonic()
        if force or now-self.last>=10:
            print(f"运行{now-self.started:.1f}s | 待处理{self.pending:,} | 当前坍缩{self.depth}次 | {self.phase} | 最快{g.fmt(self.best)} | "+' '.join(f'{k}={v:,}' for k,v in self.stats.items()),flush=True)
            self.last=now
        if self.seconds and now-self.started>=self.seconds:raise KeyboardInterrupt
    def init_bound(self):
        if self.resuming and self.hist:
            print("恢复磁盘队列",self.pending,"当前最快",g.fmt(self.best),flush=True)
            return
        seeds=[]
        for name in ("bounded-results.json","best-route.json","best-route-v5.json" if self.hands_free else "best-route-v5-manual.json","best-route-v5-ranked.json" if self.hands_free else "best-route-v5-ranked-manual.json",self.best_name):
            p=ROOT/name
            if p.exists():
                try:seeds.append(json.loads(p.read_text(encoding="utf-8"))["best"][1])
                except (KeyError,ValueError):pass
        for hist in seeds:
            try:
                self.replay(hist)
                for x in self.seed_states:self.enqueue(x,seed=True)
            except (KeyError,ValueError,IndexError) as exc:print("旧路线重放失败",exc,flush=True)
        self.checkpoint()
        print("重新验证上界",g.fmt(self.best),"已知可行路线",bool(self.hist),flush=True)
    def cheap(self,x):
        phase=0 if x.r<2 else 1
        # Sorting only. Add elapsed time, estimate production via empirical node
        # weights and reserves, and credit actual reset bonuses, not just ownership.
        strength=g.strength(x.m,phase)
        not_started=(x.m&g.START)&~x.start
        strength-=.65*g.strength(not_started,phase)
        rem=340.*math.exp(-max(0.,strength)/100.)/((1.+x.s)**.13)
        if g.full(x.m,8,14):rem*=.55
        return x.t+rem+20.
    def put(self,p,kind,x,cur=None):
        self.db.execute("INSERT INTO work(p,kind,data,cur) VALUES(?,?,?,?)",(float(p),kind,pack(x),None if cur is None else pack(cur)))
        self.pending+=1
    def enqueue(self,x,seed=False):
        if x.t+self.finish_floor(x.m)>=self.best:
            self.stats["时间剪枝"]+=1;return
        k=key(x)
        old=self.db.execute("SELECT t FROM seen WHERE k=?",(k,)).fetchone()
        if old is not None and old[0]<=x.t:
            self.stats["精确去重"]+=1;return
        self.db.execute("INSERT INTO seen(k,t) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET t=excluded.t",(k,x.t))
        self.put(-1000.-x.r if seed else self.cheap(x),0,x);self.stats["入队"]+=1
    def current(self,x):
        row=self.db.execute("SELECT t FROM seen WHERE k=?",(key(x),)).fetchone()
        return row is not None and row[0]==x.t
    def entry_rows(self,x,tr):
        last=None
        for tt,d,h,s,e,E,pre,u in tr:
            if h<1e40:continue
            if x.t+tt+1>=self.best:break
            sig=(s,e,int(u))
            if last==sig:continue
            last=sig
            yield (float(tt),float(d),float(h),float(s),float(e),int(u))
    def rows(self,x,kind,tr=None):
        k=(key(x),kind,self.best)
        old=self.events_cache.get(k)
        if old is not None:
            self.events_cache.move_to_end(k);return old
        if tr is None:tr=self.curve(x)
        v=list(self.collapse_rows(x,tr)) if kind==1 else list(self.entry_rows(x,tr))
        self.events_cache[k]=v
        if len(self.events_cache)>64:self.events_cache.popitem(last=False)
        return v
    def probe(self,x,p):
        self.phase="实际生产曲线评分"
        self.stats["状态"]+=1;self.stats["实测评分"]+=1
        tr=self.curve(x)
        if p<0:p=self.cheap(x)
        if not len(tr):self.stats["无坍缩剪枝"]+=1;return
        collapse=self.rows(x,1,tr);entry=self.rows(x,2,tr)
        if not collapse and not entry:
            self.stats["无坍缩剪枝"]+=1;return
        # Actual trajectory measures the next viable reset/entry time. All scores
        # are ordering signals, never used to discard an otherwise valid state.
        if entry:
            t40=entry[0][0]
            self.put(x.t+t40+max(8.,.2*(p-x.t)),2,x,(0,None))
        if collapse and (not self.max_rounds or x.r<self.max_rounds):
            first=collapse[0][1]
            measured=x.t+first+max(10.,.5*(p-x.t))
            self.put(measured,1,x,(0,None))
    def expand(self,x,p,kind,cur):
        ev=self.rows(x,kind)
        i,stack=cur
        phase=(0 if x.r<2 else 1) if kind==1 else 2
        n=0
        self.phase="逐星尘枚举购买" if kind==1 else "逐余额枚举挑战入口"
        self.stats["扩展批次"]+=1
        remaining_cost=sum(g.C[j] for j in range(37) if not x.m>>j&1)
        while i<len(ev) and n<self.args.batch:
            if n%32==0:self.progress()
            row=ev[i]
            if kind==1:
                b,tt,d,h,e,u=row
                if x.t+tt+1+self.finish_floor(x.m)>=self.best:break
            else:
                tt,d,h,b,e,u=row
                if x.t+tt+self.finish_floor(x.m)>=self.best:break
                need=sum(g.C[j] for j in range(37) if (g.HANDS_FREE&~x.m)>>j&1) if self.hands_free else 0
                if b<need:
                    i+=1;stack=None;n+=1;continue
            if stack is None:
                stack=cursor(x.m);self.stats["奖励事件" if kind==1 else "挑战入口"]+=1
            item=next_set(stack,min(math.floor(b),remaining_cost),phase)
            if item is None:
                i+=1;stack=None;n+=1;continue
            m,c,o=item;n+=1;self.stats["组合"]+=1;self.stats["候选"]+=1
            if kind==1:
                if x.t+tt+1+.5*len(o)+self.finish_floor(m)>=self.best:
                    self.stats["时间剪枝"]+=1;continue
                self.enqueue(self.child(x,m,c,o,row))
            else:
                if self.hands_free and m&g.HANDS_FREE!=g.HANDS_FREE:continue
                t=x.t+tt+1+.5*len(o)
                if t+DT/3.1625>=self.best:self.stats["时间剪枝"]+=1;continue
                st=g.State(m,b-c,e,x.r,t,x.hist,m,int(u) if m&(1<<13) else 0)
                ch=self.challenge(st)
                if ch is None:continue
                total=t+ch[0]
                if total<self.best:
                    self.update(total,x.hist+(dict(kind="enter",time=tt,dust=d,energy=h,before=b,after=b-c,bought=list(o),mask=m,reset_mask=m,retained_upgrades=st.u),dict(kind="challenge",time=float(ch[0]),energy=float(ch[2]),before=b-c,after=b-c,bought=[],mask=m)))
        if i<len(ev) and n>=self.args.batch:
            # No loss: resume exact same dust/combination cursor.
            event_time=ev[i][1] if kind==1 else ev[i][0]
            first_time=ev[0][1] if kind==1 else ev[0][0]
            self.put(x.t+event_time+max(8.,.45*(self.cheap(x)-x.t)),kind,x,(i,stack))
    def run_queue(self):
        while self.pending:
            self.progress()
            # Separate service lanes prevent an inexpensive generator from
            # flooding the queue and ensure real curve/challenge work is done.
            # In each eight-task cycle, give five slots to state probes, two
            # to generation, one to challenge entry. Empty lanes fall back.
            self.tick+=1
            slot=self.tick%8
            kind=2 if slot==0 else (1 if slot in (2,6) else 0)
            if slot==6:
                # Oldest expansion once per cycle gives every cursor a turn.
                q=self.db.execute("SELECT id,p,kind,data,cur FROM work WHERE kind=1 ORDER BY id LIMIT 1").fetchone()
            else:
                q=self.db.execute("SELECT id,p,kind,data,cur FROM work WHERE kind=? ORDER BY p,id LIMIT 1",(kind,)).fetchone()
            if q is None:q=self.db.execute("SELECT id,p,kind,data,cur FROM work ORDER BY p,id LIMIT 1").fetchone()
            if q is None:break
            ident,p,kind,data,cur=q
            self.db.execute("DELETE FROM work WHERE id=?",(ident,));self.pending-=1
            x=unpack(data);self.depth=x.r;self.stats["出队"]+=1
            if not self.current(x):
                self.stats["过期任务"]+=1
            elif x.t+self.finish_floor(x.m)>=self.best:
                self.stats["时间剪枝"]+=1
            elif kind==0:self.probe(x,p)
            else:self.expand(x,p,kind,unpack(cur))
            if self.tick%32==0:self.checkpoint()
        self.checkpoint()
        print("队列已清空：定义的离散搜索空间已遍历完毕",flush=True)

def tests():
    for m,b in ((0,0),(0,9),(0,20),(0,100),(0,350),(1|1<<29|1<<30,100),(1|1<<8|1<<9,100)):
        expected={(a,c) for a,c,o in g.combinations(m,b)}
        for phase in range(3):
            stack=cursor(m);found=[]
            while True:
                item=next_set(stack,b,phase)
                if item is None:break
                found.append(item);stack=unpack(pack(stack))
            assert len(found)==len(expected)
            assert {(a,c) for a,c,o in found}==expected
            for a,c,o in found:assert g.valid_order(m,o)==(a,c)
    # Reward-first cross product equals combination-first cross product.
    m=1|1<<15
    rewards=(2,3,7,9,12,20)
    one={(d,n,c) for d in rewards for n,c,o in sets(m,d,0)}
    two={(d,n,c) for n,c,o in g.combinations(m,max(rewards)) for d in rewards if c<=d}
    assert one==two
    print("通过：合法邻接、三阶段排序、可序列化组合游标、星尘外循环与原组合全集等价",flush=True)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--seconds",type=float,default=0)
    p.add_argument("--manual-challenge",action="store_true");p.add_argument("--no-jump",action="store_true")
    p.add_argument("--max-rounds",type=int,default=0);p.add_argument("--batch",type=int,default=32)
    p.add_argument("--cache-size",type=int,default=128);p.add_argument("--db")
    p.add_argument("--test-only",action="store_true")
    a=p.parse_args()
    if a.test_only:tests();return
    if a.batch<1:p.error("--batch must be positive")
    dbpath=Path(a.db) if a.db else ROOT/("search-v6-manual.sqlite" if a.manual_challenge else "search-v6.sqlite")
    dbpath=dbpath.resolve();dbpath.parent.mkdir(parents=True,exist_ok=True)
    # One process per database. The OS releases the byte lock even after a crash.
    import msvcrt
    with open(str(dbpath)+".lock","a+b") as lock:
        if lock.tell()==0:lock.write(b"0");lock.flush()
        lock.seek(0)
        try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise SystemExit("该队列已被另一个搜索进程使用。")
        with (ROOT/("search-v6-manual.log" if a.manual_challenge else "search-v6.log")).open("a",encoding="utf-8") as log:
            sys.stdout=g.Tee(log,sys.stdout)
            db=sqlite3.connect(str(dbpath),timeout=10)
            db.execute("PRAGMA journal_mode=WAL");db.execute("PRAGMA synchronous=NORMAL")
            s=None
            try:
                s=QueueSearch(a,db);s.init_bound();s.run_queue()
            except KeyboardInterrupt:
                db.rollback()
                if s:
                    s.pending=db.execute("SELECT count(*) FROM work").fetchone()[0]
                    s.checkpoint()
                print("已暂停：保留完整已提交队列，最近未提交批次下次重算。",flush=True)
            finally:
                if s:
                    s.save()
                    print("V6最快",g.fmt(s.best),"待处理",s.pending," | "+" ".join(f"{k}={v:,}" for k,v in s.stats.items()),flush=True)
                db.close();sys.stdout=sys.stdout.console
if __name__=="__main__":main()
