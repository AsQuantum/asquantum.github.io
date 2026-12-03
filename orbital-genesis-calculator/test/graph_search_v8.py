"""V8: reward-first rank-rounds with offline progress.
Physics unchanged. Every feasible connected set and distinct reward event remains.
The score is an ordering estimate only, never a bound.
"""
import argparse, math, sqlite3, sys, time, json, hashlib, zlib
import numpy as np
from collections import OrderedDict
from functools import lru_cache
from production_cache_v8 import Production,at,SIG
from pathlib import Path
import graph_search_v6 as v6
import graph_search_ranked_v5 as g
from solve_event_v5 import DT
ROOT=Path(__file__).parent
pack,unpack=v6.pack,v6.unpack
VERSION="v8-learned-curves-1"

@lru_cache(maxsize=262144)
def score(parent,m,c,phase):
    if c<=0 or (m&~parent).bit_count()!=1:return 0.
    i=(m&~parent).bit_length()-1
    w,bonuses=g.WEIGHTS[phase]
    gain=w[i]
    for j,(lo,hi) in enumerate(g.GROUPS):
        if g.full(m,lo,hi) and not g.full(parent,lo,hi):gain+=bonuses[j]
    return gain/c

class RoundSearch(v6.QueueSearch):
    def __init__(self,a,db):
        v6.VERSION=VERSION+"-"+hashlib.sha256(Path(__file__).read_bytes()).hexdigest()[:16]+"-"+SIG[:16]
        super().__init__(a,db)
        self.best_name="best-route-v8.json" if self.hands_free else "best-route-v8-manual.json"
        self.config.update(version=VERSION,mode="ranked-rounds")
        self.mode="星尘分圈轮询"
        for k in ("缓存组合","展开组合","轮询组合","完成轮询圈","结束奖励组","排名复用"):
            self.stats.setdefault(k,0)
        self.event_arrays=OrderedDict()
        self.prod=Production(getattr(a,"cache_db",None) or ROOT/"production-cache-v8.sqlite")
        self.stats.setdefault("磁盘轨迹命中",0);self.stats.setdefault("轨迹续算",0);self.stats.setdefault("新增生产缓存",0);self.stats.setdefault("组合实测学习",0)
        db.executescript("""
        CREATE TABLE IF NOT EXISTS rr_groups(id INTEGER PRIMARY KEY AUTOINCREMENT, parent INTEGER NOT NULL, phase INTEGER NOT NULL, maxbudget INTEGER NOT NULL, lap INTEGER NOT NULL DEFAULT 1, pos INTEGER NOT NULL DEFAULT 0, endpos INTEGER NOT NULL, events BLOB NOT NULL, epoch INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS rr_events(gid INTEGER NOT NULL,i INTEGER NOT NULL,last BLOB,done INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(gid,i)) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS rr_event_active ON rr_events(gid,done,i);
        CREATE TABLE IF NOT EXISTS rr_sets(gid INTEGER NOT NULL,mask INTEGER NOT NULL,c INTEGER NOT NULL,n INTEGER NOT NULL,score REAL NOT NULL,purchase BLOB NOT NULL,expanded INTEGER NOT NULL DEFAULT 0,eligible INTEGER NOT NULL,PRIMARY KEY(gid,mask)) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS rr_expand ON rr_sets(gid,expanded,c,mask);
        CREATE TABLE IF NOT EXISTS learned(id INTEGER PRIMARY KEY AUTOINCREMENT,parent INTEGER NOT NULL,mask INTEGER NOT NULL,phase INTEGER NOT NULL,ratio REAL NOT NULL,context BLOB NOT NULL);
        CREATE INDEX IF NOT EXISTS learned_lookup ON learned(parent,mask,phase,id);
        CREATE UNIQUE INDEX IF NOT EXISTS learned_context ON learned(parent,mask,phase,context);
        CREATE INDEX IF NOT EXISTS rr_rank ON rr_sets(gid,score DESC,n DESC,c DESC,mask DESC) WHERE eligible=1;
        """)
        db.commit()
    def init_bound(self):
        if self.resuming and self.hist:
            print("恢复V8离线队列",self.pending,"最快",g.fmt(self.best),flush=True)
            return
        seeds=[]
        for name in ("bounded-results.json","best-route.json","best-route-v7.json" if self.hands_free else "best-route-v7-manual.json","best-route-v5.json" if self.hands_free else "best-route-v5-manual.json","best-route-v5-ranked.json" if self.hands_free else "best-route-v5-ranked-manual.json","best-route-v6.json" if self.hands_free else "best-route-v6-manual.json",self.best_name):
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
        print("V8重新验证上界",g.fmt(self.best),"已有可行路线",bool(self.hist),flush=True)
    def eligible(self,m,kind):
        return int(kind==1 or not self.hands_free or m&g.HANDS_FREE==g.HANDS_FREE)
    def make_group(self,x,kind,events,p):
        if not events:return None
        phase=(0 if x.r<2 else 1) if kind==1 else 2
        remain=sum(g.C[j] for j in range(37) if not x.m>>j&1)
        def budget(row):return min(remain,math.floor(row[0] if kind==1 else row[3]))
        mx=max(map(budget,events))
        arr=np.asarray(events,dtype="<f8")
        blob=zlib.compress(arr.tobytes(),1)
        epoch=self.db.execute("SELECT COALESCE(MAX(id),0) FROM learned").fetchone()[0]
        gid=self.db.execute("INSERT INTO rr_groups(parent,phase,maxbudget,endpos,events,epoch) VALUES(?,?,?,?,?,?)",(x.m,phase,mx,len(events),blob,epoch)).lastrowid
        self.cache_events(gid,arr)
        self.db.execute("INSERT INTO rr_sets(gid,mask,c,n,score,purchase,eligible) VALUES(?,?,0,0,0,?,?)",(gid,x.m,pack(()),self.eligible(x.m,kind)))
        self.stats["缓存组合"]+=1
        self.stats["奖励事件" if kind==1 else "挑战入口"]+=len(events)
        self.put(p,kind,x,gid)
        return gid
    def disk_trace(self,x,limit,ch=False):
        h,e,n=self.prod.hits,self.prod.extensions,self.prod.new
        trace=self.prod.get(x,limit,ch,self.jump)
        self.stats["磁盘轨迹命中"]+=self.prod.hits-h
        self.stats["轨迹续算"]+=self.prod.extensions-e
        self.stats["新增生产缓存"]+=self.prod.new-n
        return trace
    def curve(self,x,limit=None):
        limit=self.best-x.t-self.finish_floor(x.m) if limit is None else limit
        if limit<=0:return np.empty((0,8))
        k=g.normal_key(x);old=self.curves.get(k)
        if old is not None and old[0]>=limit:
            self.prod.note(x,False,self.jump)
            self.stats["轨迹复用"]+=1;self.curves.move_to_end(k)
            tr=old[1][:np.searchsorted(old[1][:,0],limit+1e-10,side="right")]
            return tr if g.full(x.m,8,14) else g.adjust_trace(tr,x.m,x.r,x.e)
        self.stats["轨迹"]+=1
        tr=self.disk_trace(x,limit)[:,:8].copy()
        if self.cache_size:
            self.curves[k]=(limit,tr);self.curves.move_to_end(k)
            if len(self.curves)>self.cache_size:self.curves.popitem(last=False)
        return tr
    def challenge(self,x,limit=None):
        limit=self.best-x.t if limit is None else limit
        if limit<=0:return None
        k=g.challenge_key(x);old=self.challenges.get(k)
        if old is not None and (math.isfinite(old[1][0]) or old[0]>=limit):
            self.prod.note(x,True,self.jump)
            self.stats["挑战复用"]+=1;self.challenges.move_to_end(k)
            return old[1] if old[1][0]<=limit else None
        self.stats["挑战模拟"]+=1
        tr=self.disk_trace(x,limit,True)
        i=np.searchsorted(tr[:,2],1e42)
        row=tr[i,:6].copy() if i<len(tr) else np.full(6,np.inf)
        self.challenges[k]=(limit,row);self.challenges.move_to_end(k)
        if len(self.challenges)>100000:self.challenges.popitem(last=False)
        return row if math.isfinite(row[0]) else None
    def learn(self,x,tr):
        parent=x.start
        if (x.m&~parent).bit_count()<2 or (parent&~x.m):return
        phase=0 if x.r<=2 else 1
        ctx=pack((x.s,x.e,x.r,x.start&g.START,x.u,self.jump))
        if self.db.execute("SELECT 1 FROM learned WHERE parent=? AND mask=? AND phase=? AND context=?",(parent,x.m,phase,ctx)).fetchone():return
        if not len(tr) or tr[-1,2]<1e12:return
        # Compare the newly purchased set with no purchase at identical
        # reserve, earned dust, collapse count and applied reset rewards.
        ref=g.State(parent,x.s,x.e,x.r,x.t,(),x.start,x.u)
        baseline=self.curve(ref,limit=float(tr[-1,0]))
        for goal in ((1e12,) if phase==0 else (1e40,1e20,1e12)):
            a=at(baseline,goal);b=at(tr,goal)
            if math.isfinite(a) and math.isfinite(b) and b>0:
                self.db.execute("INSERT OR IGNORE INTO learned(parent,mask,phase,ratio,context) VALUES(?,?,?,?,?)",(parent,x.m,phase,a/b,ctx))
                self.stats["组合实测学习"]+=1;return
    def combo_score(self,parent,m,c,phase,epoch):
        if c<=0:return 0.
        if (m&~parent).bit_count()==1:return score(parent,m,c,phase)
        hit=self.db.execute("SELECT ratio FROM learned WHERE parent=? AND mask=? AND phase=? AND id<=? ORDER BY id DESC LIMIT 1",(parent,m,phase,epoch)).fetchone()
        return math.log(max(1e-12,hit[0]))/c if hit else 0.
    def probe(self,x,p):
        self.phase="实际生产曲线评分"
        self.stats["状态"]+=1;self.stats["实测评分"]+=1
        tr=self.curve(x)
        if p<0:p=self.cheap(x)
        if not len(tr):self.stats["无坍缩剪枝"]+=1;return
        self.learn(x,tr)
        collapse=list(self.collapse_rows(x,tr))
        entry=list(self.entry_rows(x,tr))
        if not collapse and not entry:
            self.stats["无坍缩剪枝"]+=1;return
        if entry:self.make_group(x,2,entry,x.t+entry[0][0]+max(8.,.2*(p-x.t)))
        if collapse and (not self.max_rounds or x.r<self.max_rounds):
            self.make_group(x,1,collapse,x.t+collapse[0][1]+max(10.,.5*(p-x.t)))
    def cache_events(self,gid,arr):
        self.event_arrays[gid]=arr;self.event_arrays.move_to_end(gid)
        if len(self.event_arrays)>32:self.event_arrays.popitem(last=False)
    def read_events(self,gid):
        arr=self.event_arrays.get(gid)
        if arr is None:
            blob=self.db.execute("SELECT events FROM rr_groups WHERE id=?",(gid,)).fetchone()[0]
            arr=np.frombuffer(zlib.decompress(blob),dtype="<f8").reshape(-1,6)
            self.cache_events(gid,arr)
        else:self.event_arrays.move_to_end(gid)
        return arr
    def drop_group(self,gid):
        self.event_arrays.pop(gid,None)
        self.db.execute("DELETE FROM rr_sets WHERE gid=?",(gid,))
        self.db.execute("DELETE FROM rr_events WHERE gid=?",(gid,))
        self.db.execute("DELETE FROM rr_groups WHERE id=?",(gid,))
    def grow_one(self,gid,parent,phase,mx,budget,kind,epoch):
        # Cost-ordered frontier. After all unexpanded c<=budget are processed,
        # every affordable legal set is known; no higher-cost set can hide a
        # cheaper descendant because all node costs are positive.
        row=self.db.execute("SELECT mask,c,n,purchase FROM rr_sets WHERE gid=? AND expanded=0 AND c<=? ORDER BY c,mask LIMIT 1",(gid,budget)).fetchone()
        if row is None:return False
        m,c,n,raw=row
        o=unpack(raw);f=g.available(m)
        rows=[]
        while f:
            b=f&-f;f-=b;i=b.bit_length()-1
            nc=c+g.C[i]
            if nc>mx:continue
            nm=m|b
            rows.append((gid,nm,nc,n+1,self.combo_score(parent,nm,nc,phase,epoch),pack(o+(i,)),self.eligible(nm,kind)))
        before=self.db.total_changes
        self.db.executemany("INSERT OR IGNORE INTO rr_sets(gid,mask,c,n,score,purchase,eligible) VALUES(?,?,?,?,?,?,?)",rows)
        self.stats["缓存组合"]+=self.db.total_changes-before
        self.db.execute("UPDATE rr_sets SET expanded=1 WHERE gid=? AND mask=?",(gid,m))
        self.stats["展开组合"]+=1
        return True
    def next_rank(self,gid,budget,last):
        if last is None:
            return self.db.execute("SELECT score,n,c,mask,purchase FROM rr_sets WHERE gid=? AND eligible=1 AND c<=? ORDER BY score DESC,n DESC,c DESC,mask DESC LIMIT 1",(gid,budget)).fetchone()
        return self.db.execute("SELECT score,n,c,mask,purchase FROM rr_sets WHERE gid=? AND eligible=1 AND c<=? AND (score,n,c,mask)<(?,?,?,?) ORDER BY score DESC,n DESC,c DESC,mask DESC LIMIT 1",(gid,budget,*last)).fetchone()
    def consume(self,x,kind,row,m,c,o):
        self.stats["轮询组合"]+=1;self.stats["组合"]+=1;self.stats["候选"]+=1
        if kind==1:
            b,tt,d,h,e,u=row
            if x.t+tt+1+.5*len(o)+self.finish_floor(m)>=self.best:
                self.stats["时间剪枝"]+=1;return
            self.enqueue(self.child(x,m,c,o,row))
        else:
            tt,d,h,b,e,u=row
            t=x.t+tt+1+.5*len(o)
            if t+DT/3.1625>=self.best:
                self.stats["时间剪枝"]+=1;return
            st=g.State(m,b-c,e,x.r,t,x.hist,m,int(u) if m&(1<<13) else 0)
            ch=self.challenge(st)
            if ch is None:return
            total=t+ch[0]
            if total<self.best:
                self.update(total,x.hist+(dict(kind="enter",time=tt,dust=d,energy=h,before=b,after=b-c,bought=list(o),mask=m,reset_mask=m,retained_upgrades=st.u),dict(kind="challenge",time=float(ch[0]),energy=float(ch[2]),before=b-c,after=b-c,bought=[],mask=m)))
    def expand(self,x,p,kind,gid):
        rec=self.db.execute("SELECT parent,phase,maxbudget,lap,pos,endpos,epoch FROM rr_groups WHERE id=?",(gid,)).fetchone()
        if rec is None:return
        parent,phase,mx,lap,pos,end,epoch=rec
        arr=self.read_events(gid)
        self.stats["扩展批次"]+=1
        for it in range(self.args.batch):
            if it%16==0:self.progress()
            if lap==1:
                # First lap visits all reward groups in ascending order.
                i=pos;last=None
            else:
                # Later laps skip already exhausted reward groups using the index.
                event=self.db.execute("SELECT i,last FROM rr_events WHERE gid=? AND done=0 AND i>=? AND i<? ORDER BY i LIMIT 1",(gid,pos,end)).fetchone()
                i,last=event if event is not None else (end,None)
            if i>=end:
                if not self.db.execute("SELECT 1 FROM rr_events WHERE gid=? AND done=0 AND i<? LIMIT 1",(gid,end)).fetchone():
                    self.drop_group(gid);return
                lap+=1;pos=0;self.stats["完成轮询圈"]+=1
                break
            row=tuple(map(float,arr[i]))
            b=min(mx,math.floor(row[0] if kind==1 else row[3]))
            tt=row[1] if kind==1 else row[0]
            dust=row[2] if kind==1 else row[3]
            self.phase=f"{'坍缩' if kind==1 else '挑战'}第{lap}圈 | 星尘{dust:.3g} | 组{i+1}/{end}"
            if x.t+tt+self.finish_floor(x.m)+(1. if kind==1 else 0.)>=self.best:
                end=i;pos=i;self.stats["时间剪枝"]+=1
                continue
            if self.grow_one(gid,parent,phase,mx,b,kind,epoch):
                pos=i;continue
            item=self.next_rank(gid,b,None if last is None else unpack(last))
            pos=i+1
            if item is None:
                self.db.execute("INSERT INTO rr_events(gid,i,done) VALUES(?,?,1) ON CONFLICT(gid,i) DO UPDATE SET done=1",(gid,i))
                self.stats["结束奖励组"]+=1;continue
            sc,nn,c,m,raw_order=item;o=unpack(raw_order)
            self.db.execute("INSERT INTO rr_events(gid,i,last) VALUES(?,?,?) ON CONFLICT(gid,i) DO UPDATE SET last=excluded.last",(gid,i,pack((sc,nn,c,m))))
            self.stats["排名复用"]+=1
            self.consume(x,kind,row,m,c,o)
        self.db.execute("UPDATE rr_groups SET lap=?,pos=?,endpos=? WHERE id=?",(lap,pos,end,gid))
        self.put(p,kind,x,gid)
    def run_queue(self):
        while self.pending:
            self.progress();self.tick+=1;slot=self.tick%8
            kind=2 if slot==0 else (1 if slot in (2,6) else 0)
            # FIFO service per lane every cycle avoids permanent starvation.
            if slot in (0,6):
                q=self.db.execute("SELECT id,p,kind,data,cur FROM work WHERE kind=? ORDER BY id LIMIT 1",(kind,)).fetchone()
            else:
                q=self.db.execute("SELECT id,p,kind,data,cur FROM work WHERE kind=? ORDER BY p,id LIMIT 1",(kind,)).fetchone()
            if q is None:q=self.db.execute("SELECT id,p,kind,data,cur FROM work ORDER BY p,id LIMIT 1").fetchone()
            if q is None:break
            ident,p,kind,data,cur=q;x=unpack(data);self.depth=x.r
            self.db.execute("DELETE FROM work WHERE id=?",(ident,));self.pending-=1;self.stats["出队"]+=1
            if not self.current(x):
                self.stats["过期任务"]+=1
                if kind:self.drop_group(unpack(cur))
            elif x.t+self.finish_floor(x.m)>=self.best:
                self.stats["时间剪枝"]+=1
                if kind:self.drop_group(unpack(cur))
            elif kind==0:self.probe(x,p)
            else:self.expand(x,p,kind,unpack(cur))
            if self.tick%16==0:self.checkpoint()
        self.checkpoint()
        print("队列已清空：定义的离散搜索空间已遍历完毕",flush=True)

def tests():
    v6.tests()
    class A:
        seconds=0;manual_challenge=True;max_rounds=0;no_jump=False;cache_size=4;batch=3
    db=sqlite3.connect(":memory:")
    class Probe(RoundSearch):
        def consume(self,x,kind,row,m,c,o):self.record.append((int(row[0]),m,c))
    import tempfile
    temp=tempfile.TemporaryDirectory();a=A();a.cache_db=Path(temp.name)/"test.sqlite"
    s=Probe(a,db);s.record=[]
    x=g.State(0,0.,0.,0,0.,())
    budgets=[1,2,3,7,9,12,20,30,31,32]
    ev=[(float(b),float(b),float(b),1e12,float(b),0) for b in budgets]
    gid=s.make_group(x,1,ev,0.)
    expected=[]
    lists=[]
    for b in budgets:
        rows=list(g.combinations(0,b))
        rows.sort(key=lambda t:(score(0,t[0],t[1],0),len(t[2]),t[1],t[0]),reverse=True)
        lists.append(rows)
    for lap in range(max(map(len,lists))):
        for b,rows in zip(budgets,lists):
            if lap<len(rows):
                m,c,o=rows[lap];expected.append((b,m,c))
    # Stop/resume the persisted cursor after every 3 work units.
    while db.execute("SELECT 1 FROM rr_groups WHERE id=?",(gid,)).fetchone():
        db.execute("DELETE FROM work WHERE kind=1")
        s.expand(x,0.,1,gid)
        db.commit();s.event_arrays.clear()
    assert s.record==expected,(s.record[:30],expected[:30])
    assert len(set(s.record))==len(s.record)
    assert s.stats["缓存组合"]==len(lists[-1]),(s.stats,len(lists[-1]))
    assert s.stats["展开组合"]==len(lists[-1])
    s.prod.close();db.close();temp.cleanup()
    print("通过：按奖励升序逐圈取第K优组合；同集合不同余额保留；每个集合只缓存一次；与完整排序参考逐项一致",flush=True)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--seconds",type=float,default=0)
    p.add_argument("--manual-challenge",action="store_true");p.add_argument("--no-jump",action="store_true")
    p.add_argument("--max-rounds",type=int,default=0);p.add_argument("--batch",type=int,default=32)
    p.add_argument("--cache-size",type=int,default=128);p.add_argument("--db")
    p.add_argument("--cache-db");p.add_argument("--test-only",action="store_true")
    a=p.parse_args()
    if a.test_only:tests();return
    if a.batch<1:p.error("--batch must be positive")
    dbpath=Path(a.db) if a.db else ROOT/("search-v8-manual.sqlite" if a.manual_challenge else "search-v8.sqlite")
    dbpath=dbpath.resolve();dbpath.parent.mkdir(parents=True,exist_ok=True)
    import msvcrt
    with open(str(dbpath)+".lock","a+b") as lock:
        if lock.tell()==0:lock.write(b"0");lock.flush()
        lock.seek(0)
        try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise SystemExit("该队列已被另一个进程使用。")
        with (ROOT/("search-v8-manual.log" if a.manual_challenge else "search-v8.log")).open("a",encoding="utf-8") as log:
            sys.stdout=g.Tee(log,sys.stdout)
            db=sqlite3.connect(str(dbpath),timeout=10)
            db.execute("PRAGMA journal_mode=WAL");db.execute("PRAGMA synchronous=FULL")
            s=None
            try:
                s=RoundSearch(a,db);s.init_bound();s.run_queue()
            except KeyboardInterrupt:
                db.rollback()
                if s:
                    s.pending=db.execute("SELECT count(*) FROM work").fetchone()[0]
                    s.checkpoint()
                print("已暂停：恢复时继续已提交的轮询圈及奖励组，最近未提交任务重算。",flush=True)
            finally:
                if s:
                    s.save()
                    print("V8最快",g.fmt(s.best),"待处理",s.pending," | "+" ".join(f"{k}={v:,}" for k,v in s.stats.items()),flush=True)
                if s:s.prod.close()
                db.close();sys.stdout=sys.stdout.console
if __name__=="__main__":main()
