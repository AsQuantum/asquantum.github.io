"""V3 deterministic graph-state search with persistent incumbent and progress logging."""
from solve_bounded_v4 import sim, reward_rows, names, cost, adj
import numpy as np, math, json, argparse, time, heapq, bisect, sys
from functools import lru_cache
from numba import njit
from dataclasses import dataclass
from pathlib import Path
ROOT=Path(__file__).parent
C=tuple(map(int,cost)); A=tuple(adj); ALL=(1<<len(C))-1

def frontier(m):
    if not m:return 1
    f=0; x=m
    while x:
        b=x&-x;x-=b;f|=A[b.bit_length()-1]
    return f&~m&ALL

def combinations(m,budget,max_sets=None):
    seen={m}; heap=[(0,m,())]; count=0
    while heap:
        c,mm,order=heapq.heappop(heap);count+=1
        yield mm,c,order
        if max_sets is not None and count>=max_sets:return
        f=frontier(mm)
        while f:
            b=f&-f;f-=b;i=b.bit_length()-1;v=c+C[i];nm=mm|b
            if v<=budget and nm not in seen:
                seen.add(nm);heapq.heappush(heap,(v,nm,order+(i,)))

@dataclass(slots=True)
class State:
    m:int; s:float; e:float; r:int; t:float; hist:tuple

def state_key(x):return (x.m,x.s,x.e,x.r)
W={0:24,1:10,2:6,3:1,4:7,5:9,6:12,7:3,8:0,9:0,10:0,11:8,12:15,13:30,14:35,15:30,16:18,17:32,18:15,19:35,20:18,21:25,22:30,23:5,24:55,25:8,26:8,27:10,28:35,29:15,30:5,31:15,32:25,33:30,34:45,35:0,36:0}
@lru_cache(maxsize=262144)
def strength(m):
    return sum(v for i,v in W.items() if m>>i&1)+(65 if m&sum(1<<i for i in range(8,15))==sum(1<<i for i in range(8,15)) else 0)
def rank(x):return x.t-strength(x.m)-12*math.log10(1+x.s)-5*math.log10(1+x.e)

def fmt(t):
    return f"{int(t//60):02d}:{t%60:06.3f}"

LABELS=dict(sim_calls='数值模拟',sets='节点集合',events='候选状态',time_prunes='超时淘汰',exact_duplicates='状态去重',combo_caps='组合限额',beam_dropped='未进入候选池',neutral_final='无效终局组合',retained='进入候选池',cache_hits='等效挑战复用',curve_hits='普通曲线复用',curve_builds='普通曲线构建')
def stats_text(stats):
    return ' | '.join(f'{LABELS.get(k,k)} {v:,}' for k,v in stats.items())

class TopK:
    # Maintains the exact top K distinct keys for a deterministic score ordering.
    # A discarded key can re-enter if a later occurrence has a better score.
    def __init__(self,k):
        self.k=k; self.data={}; self.heap=[]; self.serial=0
    def clean(self):
        while self.heap and self.data.get(self.heap[0][2],(None,None,None))[1]!=self.heap[0][1]:
            heapq.heappop(self.heap)
    def offer(self,key,score,make):
        old=self.data.get(key)
        if old is not None and score>=old[0]: return False
        self.clean()
        if old is None and len(self.data)>=self.k:
            if score>=-self.heap[0][0]:return False
            _,_,dead=heapq.heappop(self.heap);del self.data[dead]
        self.serial+=1
        st=make()
        self.data[key]=(score,self.serial,st)
        heapq.heappush(self.heap,(-score,self.serial,key))
        if len(self.heap)>4*self.k:
            self.heap=[(-v[0],v[1],k) for k,v in self.data.items()];heapq.heapify(self.heap)
        return True
    def values(self):return [v[2] for v in self.data.values()]

def group_full(m,a,b):
    mask=((1<<(b-a+1))-1)<<a
    return m&mask==mask

CHALLENGE_MASK=sum(1<<i for i in (0,1,2,4,5,6,11,12,13,15,16,17,18,19,20,21,22,24,28,31,33,34))
def challenge_key(x):
    m=x.m
    return (m&CHALLENGE_MASK, m.bit_count() if m&(1<<21) else 0,
            group_full(m,1,7),group_full(m,15,21),group_full(m,22,28),
            x.s,x.e if m&(1<<19) else 0.,bool(x.r))
NORMAL_MASK=CHALLENGE_MASK|sum(1<<i for i in (14,23,25,26,27))
def normal_key(x):
    m=x.m
    if group_full(m,8,14):return None
    return (m&NORMAL_MASK,m.bit_count() if m&(1<<21) else 0,
            group_full(m,1,7),group_full(m,15,21),group_full(m,22,28),
            x.s,x.e if m&(1<<19) else 0.,bool(x.r))
@njit(cache=True)
def batch_scores(ev, costs, lengths, strengths, elapsed, limit):
    # All keys within a batch are distinct: one parent, distinct masks,
    # strictly increasing collapse reward/total balance per mask.
    n=len(costs);out=np.empty((n*10,4),np.float64);j=0;prunes=0
    balances=ev[:,0].copy()
    for i in range(n):
        c=costs[i]
        offsets=(0,1,2,5,10,20,math.ceil(.1*c),math.ceil(.25*c),math.ceil(.5*c),c)
        inds=np.empty(10,np.int64)
        for k in range(10):inds[k]=np.searchsorted(balances,c+offsets[k])
        inds.sort();prev=-1
        for k in inds:
            if k==prev:continue
            prev=k
            if k>=len(ev):continue
            t=elapsed+ev[k,1]+1+.5*lengths[i]
            if t>=limit:prunes+=1;continue
            score=t-strengths[i]-12*math.log10(1+(balances[k]-c))-5*math.log10(1+ev[k,4])
            out[j,0]=i;out[j,1]=k;out[j,2]=t;out[j,3]=score;j+=1
    return out[:j],prunes

def batch_pick(rows,beam):
    # Stable ties preserve enumeration order; retain union of both rankings.
    order=np.arange(len(rows))
    a=np.lexsort((order,rows[:,3]))[:beam]
    b=np.lexsort((order,rows[:,2]))[:max(1,beam//3)]
    return np.union1d(a,b)

def connected(m):
    if not m:return True
    if not m&1:return False
    seen=1
    while True:
        more=frontier(seen)&m
        if not more:return seen==m
        seen|=more

def neutral_final(m,old):
    # Challenge has no stardust gain, no supernova; Phoenix completion only affects these.
    # Furnace core counts every purchased star, so do NOT remove nodes when core is present.
    # Removing a node must not disconnect any purchased node. Never remove inherited nodes.
    if m&(1<<21):return False
    for i in (35,36):
        b=1<<i
        if m&b and not old&b and connected(m^b):return True
    return False

def atomic_json(path,obj):
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf-8')
    tmp.replace(path)

class Tee:
    def __init__(self,file,console):self.file=file;self.console=console
    def write(self,s):self.console.write(s);self.file.write(s);self.file.flush();return len(s)
    def flush(self):self.console.flush();self.file.flush()

class Search:
    def __init__(self,incumbent,seconds=0):
        self.best,self.hist=incumbent['best'];self.best=float(self.best)
        self.seed_hist=list(self.hist)
        self.stats=dict(sim_calls=0,sets=0,events=0,time_prunes=0,exact_duplicates=0,combo_caps=0,beam_dropped=0,neutral_final=0,retained=0,cache_hits=0,curve_hits=0,curve_builds=0)
        self.started=time.monotonic();self.last=self.started;self.seconds=seconds
        self.config={};self.depth=0;self.phase='init';self.parent=0;self.challenge_cache={};self.curve_cache={};self.curve_seen=set()
    def snapshot(self):
        return dict(best=[self.best,self.hist],stats=self.stats,config=self.config,wall_seconds=time.monotonic()-self.started,limitations='V4: fixed dt model; strict-grid removes beam and combination caps but reward caps, challenge-entry grid and fixed purchasing policy remain. Neutral final-node pruning is heuristic and disabled in strict-grid mode.')
    def save(self):
        atomic_json(ROOT/'best-route.json',self.snapshot())
    def progress(self,force=False):
        now=time.monotonic()
        if force or now-self.last>=10:
            print(f'运行 {now-self.started:.1f} 秒 | 已坍缩 {self.depth} 次 | {self.phase} | 状态 {self.parent} | 最快 {fmt(self.best)} | '+stats_text(self.stats),flush=True)
            self.last=now
        if self.seconds and now-self.started>=self.seconds:raise KeyboardInterrupt
    def calc(self,x,targets,mode=0,extra=0):
        if self.stats['sim_calls']%32==0:self.progress()
        limit=self.best-x.t-extra
        if limit<=0:return np.empty((0,6))
        curve_key=normal_key(x) if mode!=2 else None
        if curve_key is not None:
            hit=self.curve_cache.get(curve_key)
            if hit is not None and hit[0]>=limit:
                self.stats['curve_hits']+=1
                return reward_rows(hit[1],x.m,x.r,x.e,np.asarray(targets,float),mode!=0,limit)
            if curve_key in self.curve_seen:
                self.stats['curve_builds']+=1;self.stats['sim_calls']+=1
                trace=sim(x.m,x.s,x.e,x.r,np.empty(0),retain=x.r>0,limit=limit,trace_mode=True)
                if len(self.curve_cache)>=64:self.curve_cache.pop(next(iter(self.curve_cache)))
                self.curve_cache[curve_key]=(limit,trace)
                return reward_rows(trace,x.m,x.r,x.e,np.asarray(targets,float),mode!=0,limit)
            if len(self.curve_seen)>=100000:self.curve_seen.clear()
            self.curve_seen.add(curve_key)
        key=challenge_key(x) if mode==2 and len(targets)==1 and targets[0]==1e42 else None
        if key is not None:
            hit=self.challenge_cache.get(key)
            if hit is not None:
                searched,row=hit
                if np.isfinite(row[0,0]) or searched>=limit:
                    self.stats['cache_hits']+=1
                    if row[0,0]<=limit:return row
                    return np.full((1,6),np.inf)
        self.stats['sim_calls']+=1
        row=sim(x.m,x.s,x.e,x.r,np.asarray(targets,float),challenge=mode==2,retain=x.r>0,energy_mode=mode!=0,limit=limit)
        if key is not None:
            if len(self.challenge_cache)>=100000:self.challenge_cache.clear()
            self.challenge_cache[key]=(limit,row)
        return row
    def collapse_events(self,x,cap):
        rows=self.calc(x,np.arange(1,cap+1,dtype=float)); events=[];last=None
        for tt,d,h,s,e,en in rows:
            if not np.isfinite(tt) or x.t+tt+1>=self.best:continue
            if tt==last:continue
            last=tt;events.append((float(s+d),float(tt),float(d),float(h),float(e+d)))
        return events
    def candidates(self,x,cap,max_sets):
        ev=self.collapse_events(x,cap)
        if not ev:return
        balances=[z[0] for z in ev]
        assert all(a<=b for a,b in zip(balances,balances[1:]))
        n=0
        for m,c,order in combinations(x.m,math.floor(balances[-1]),max_sets):
            n+=1;self.stats['sets']+=1
            if n%128==0:self.progress()
            j=bisect.bisect_left(balances,c)
            if j>=len(ev):continue
            if self.all_reserves: inds=range(j,len(ev))
            else:
                extra=(0,1,2,5,10,20,math.ceil(.1*c),math.ceil(.25*c),math.ceil(.5*c),c)
                inds=sorted({bisect.bisect_left(balances,c+k,j) for k in extra})
            for k in inds:
                if k>=len(ev):continue
                if self.stats['events']%8192==0:self.progress()
                b,tt,d,h,e=ev[k];t=x.t+tt+1+.5*len(order)
                if t>=self.best:self.stats['time_prunes']+=1;continue
                self.stats['events']+=1
                yield (m,b-c,e,x.r+1,t,tt,d,h,b,order,x.hist)
        if max_sets and n>=max_sets:self.stats['combo_caps']+=1
    def fast_candidates(self,x,cap,max_sets,beam):
        ev=self.collapse_events(x,cap)
        if not ev:return
        arr=np.asarray(ev,dtype=np.float64)
        # The same set must never have duplicate state keys within one batch.
        # If this assumption fails use the original enumerator.
        if np.any(np.diff(arr[:,0])<=0):
            yield from self.candidates(x,cap,max_sets);return
        batch=[];n=0
        def flush(batch):
            costs=np.array([c for m,c,o in batch],np.int64)
            lengths=np.array([len(o) for m,c,o in batch],np.int64)
            strengths=np.array([strength(m) for m,c,o in batch],np.float64)
            rows,prunes=batch_scores(arr,costs,lengths,strengths,x.t,self.best)
            self.stats['events']+=len(rows);self.stats['time_prunes']+=int(prunes)
            keep=batch_pick(rows,beam);self.stats['beam_dropped']+=len(rows)-len(keep)
            for ri in keep:
                i,k,ttotal,score=rows[ri];i=int(i);k=int(k)
                m,c,order=batch[i];b,tt,d,h,e=ev[k]
                yield (m,b-c,e,x.r+1,float(ttotal),tt,d,h,b,order,x.hist)
        for m,c,order in combinations(x.m,math.floor(ev[-1][0]),max_sets):
            n+=1;self.stats['sets']+=1;batch.append((m,c,order))
            if len(batch)>=2048:
                self.progress();yield from flush(batch);batch=[]
        if batch:yield from flush(batch)
        if max_sets and n>=max_sets:self.stats['combo_caps']+=1
    def finish(self,x,max_sets):
        rows=self.calc(x,10.**np.arange(40,46.01,.25),mode=1)
        for tt,d,h,s,e,en in rows:
            if not np.isfinite(tt) or x.t+tt+1>=self.best:continue
            for m,c,order in combinations(x.m,math.floor(s),max_sets):
                t=x.t+tt+1+.5*len(order)
                if t>=self.best:continue
                if self.prune_neutral and neutral_final(m,x.m):self.stats['neutral_final']+=1;continue
                st=State(m,s-c,e,x.r,t,x.hist)
                ch=self.calc(st,[1e42],mode=2)
                if len(ch)==0 or not np.isfinite(ch[0,0]):continue
                total=t+ch[0,0]
                if total<self.best:
                    self.best=float(total)
                    self.hist=list(x.hist)+[dict(kind='enter',time=float(tt),dust=float(d),energy=float(h),before=float(s),after=float(s-c),bought=list(order),mask=m),dict(kind='challenge',time=float(ch[0,0]),energy=float(ch[0,2]),before=float(s-c),after=float(s-c),bought=[],mask=m)]
                    self.save()
                    print('刷新纪录',fmt(self.best),'坍缩星尘',[q.get('dust') for q in self.hist if q['kind']=='collapse'],flush=True)
    def seed_states(self):
        st=State(0,0.,0.,0,0.,());out={0:st}
        for h in self.seed_hist:
            if h['kind']!='collapse':break
            v=self.calc(st,[h['dust']])[0];tt,d,H,S,Earned,E=map(float,v)
            if not math.isfinite(tt):break
            m=h['mask'];c=sum(C[i] for i in h['bought']);b=S+d
            if c>b:break
            rec=dict(kind='collapse',time=tt,dust=d,energy=H,before=b,after=b-c,bought=h['bought'],mask=m)
            st=State(m,b-c,Earned+d,st.r+1,st.t+tt+1+.5*len(h['bought']),st.hist+(rec,));out[st.r]=st
        return out
    def run(self,caps,beam,max_sets,finish_sets,all_reserves=False):
        self.config=dict(caps=caps,beam=beam,max_sets=max_sets,finish_sets=finish_sets,all_reserves=all_reserves,seconds=self.seconds,version=4)
        self.prune_neutral=bool(beam) and getattr(self,"skip_neutral",False);self.all_reserves=all_reserves;seeds=self.seed_states();pool=[seeds[0]]
        for depth in range(len(caps)+1):
            self.depth=depth
            if depth in seeds and all(state_key(x)!=state_key(seeds[depth]) for x in pool):pool.append(seeds[depth])
            print(f'第 {depth+1} 轮（已坍缩 {depth} 次），待处理 {len(pool)} 个状态，当前最快 {fmt(self.best)}',flush=True)
            if depth or not beam:
                self.phase='尝试挑战'
                for self.parent,x in enumerate(pool,1):self.progress();self.finish(x,finish_sets)
            if depth==len(caps):break
            new={};self.phase='枚举坍缩组合'
            top=TopK(beam) if beam else None
            fastest=TopK(max(1,beam//3)) if beam else None
            for self.parent,x in enumerate(pool,1):
                self.progress()
                source=self.fast_candidates(x,caps[depth],max_sets,beam) if beam and not all_reserves else self.candidates(x,caps[depth],max_sets)
                for m,S,e,r,t,tt,d,h,b,order,hist in source:
                    key=(m,S,e,r)
                    def make():
                        rec=dict(kind='collapse',time=tt,dust=d,energy=h,before=b,after=S,bought=list(order),mask=m)
                        return State(m,S,e,r,t,hist+(rec,))
                    if beam:
                        score=t-strength(m)-12*math.log10(1+S)-5*math.log10(1+e)
                        accepted=top.offer(key,score,make)
                        fast=fastest.offer(key,t,make)
                        if accepted or fast:self.stats['retained']+=1
                        else:self.stats['beam_dropped']+=1
                    else:
                        old=new.get(key)
                        if old is not None:self.stats['exact_duplicates']+=1
                        if old is None or t<old.t:new[key]=make()
            if beam:
                pool=list({state_key(y):y for y in sorted(top.values()+fastest.values(),key=lambda z:-z.t)}.values())
            else:pool=list(new.values())
            if not pool:break
            print(f'本层保留 {len(pool)} 个状态 | '+stats_text(self.stats),flush=True)
            self.save()
        return self.snapshot()

def tests():
    for b,expect in [(0,1),(9,37),(20,210),(40,858),(100,4504)]:
        rows=list(combinations(0,b));assert len(rows)==expect;assert len({x[0] for x in rows})==len(rows)
        for m,c,o in rows:
            a=0
            for i in o:assert frontier(a)&1<<i;a|=1<<i
            assert a==m and c==sum(C[i] for i in o)<=b
    m=(1<<0)|(1<<29)|(1<<30);assert frontier(m)&(1<<22)
    assert neutral_final((1<<0)|(1<<29)|(1<<30)|(1<<36),(1<<0)|(1<<29)|(1<<30))
    assert not neutral_final((1<<0)|(1<<29)|(1<<30)|(1<<36)|(1<<21),(1<<0)|(1<<29)|(1<<30)|(1<<21))
    base_mask=sum(1<<i for i in range(35) if i not in (19,21,29,30,32))
    x=State(base_mask,1000.,2000.,3,0.,())
    y=State(base_mask|(1<<29)|(1<<30)|(1<<32)|(1<<36),1000.,3000.,4,0.,())
    assert challenge_key(x)==challenge_key(y)
    z1=sim(x.m,x.s,x.e,x.r,np.array([1e42]),challenge=True,retain=True,limit=300.)
    z2=sim(y.m,y.s,y.e,y.r,np.array([1e42]),challenge=True,retain=True,limit=300.)
    assert np.isfinite(z1[0,0])
    assert np.array_equal(z1[:,[0,2,3,5]],z2[:,[0,2,3,5]])
    from solve_bounded import sim as original_sim
    a=State((1<<0)|(1<<15)|(1<<16)|(1<<22),20.,30.,1,0.,())
    b=State(a.m|(1<<29)|(1<<30)|(1<<32),20.,50.,2,0.,())
    assert normal_key(a)==normal_key(b)
    trace=sim(a.m,a.s,a.e,a.r,np.empty(0),retain=True,limit=250.,trace_mode=True)
    targets=np.arange(1.,101.)
    for x in (a,b):
        direct=original_sim(x.m,x.s,x.e,x.r,targets,retain=True,limit=250.)
        cached=reward_rows(trace,x.m,x.r,x.e,targets,False,250.)
        assert np.isfinite(direct[0,0]) and np.array_equal(direct,cached),(direct[:3],cached[:3])
    assert normal_key(State(a.m|sum(1<<i for i in range(8,15)),20.,30.,1,0.,())) is None
    ev=np.array([[10.,1.,10.,1e14,10.],[20.,2.,20.,1e16,20.],[30.,3.,30.,1e18,30.]])
    costs=np.array([1,5,20],np.int64);lengths=np.array([1,2,3],np.int64);strengths=np.array([1.,2.,3.])
    rows,prunes=batch_scores(ev,costs,lengths,strengths,1.,100.)
    expected=[]
    for i,c in enumerate(costs):
        inds=sorted({bisect.bisect_left(ev[:,0],c+k) for k in (0,1,2,5,10,20,math.ceil(.1*c),math.ceil(.25*c),math.ceil(.5*c),c)})
        for j in inds:
            if j>=len(ev):continue
            t=1.+ev[j,1]+1.+.5*lengths[i]
            expected.append([i,j,t,t-strengths[i]-12*math.log10(1+ev[j,0]-c)-5*math.log10(1+ev[j,4])])
    assert prunes==0 and np.allclose(rows,expected,rtol=0,atol=1e-12)
    assert set(batch_pick(rows,2))==set(sorted(range(len(rows)),key=lambda i:rows[i,3])[:2]+sorted(range(len(rows)),key=lambda i:rows[i,2])[:1])
    import random
    rng=random.Random(17)
    for k in (1,5,20):
        a=TopK(k); ref={}
        for _ in range(3000):
            key=rng.randrange(100);score=rng.random()
            ref[key]=min(ref.get(key,float('inf')),score)
            a.offer(key,score,lambda:score)
        assert sorted((v[0],key) for key,v in a.data.items())==sorted((score,key) for key,score in ref.items())[:k]
    print('通过：星图邻接、去重、普通星尘曲线、挑战等效曲线、批量评分和流式前K',flush=True)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--caps',default='60,350,8000,20000')
    p.add_argument('--beam',type=int,default=64)
    p.add_argument('--max-sets',type=int,default=30000)
    p.add_argument('--finish-sets',type=int,default=300)
    p.add_argument('--all-reserves',action='store_true')
    p.add_argument('--seconds',type=float,default=0,help='wall-clock limit, 0 = no wall limit')
    p.add_argument('--strict-grid',action='store_true',help='no beam/combination caps or reserve sampling; configured target grid still finite')
    p.add_argument('--skip-neutral',action='store_true',help='optional heuristic: remove some inert final purchases; disabled for strict grid')
    p.add_argument('--test-only',action='store_true')
    a=p.parse_args();tests()
    if a.strict_grid:a.beam=a.max_sets=a.finish_sets=0;a.all_reserves=True
    if not a.test_only:
        with (ROOT/'search.log').open('a',encoding='utf-8') as log:
            sys.stdout=Tee(log,sys.stdout)
            seed=json.loads((ROOT/'bounded-results.json').read_text(encoding='utf-8'))
            if (ROOT/'best-route.json').exists():
                prev=json.loads((ROOT/'best-route.json').read_text(encoding='utf-8'))
                if prev['best'][0]<seed['best'][0]:seed=prev
            s=Search(seed,a.seconds);s.skip_neutral=a.skip_neutral
            print('开始搜索',time.strftime('%Y-%m-%d %H:%M:%S'),'当前最快',fmt(s.best),'模式',('严格网格（无束宽）' if a.strict_grid else '快速束搜索（可能漏解）'),flush=True)
            try:s.run(list(map(int,a.caps.split(','))),a.beam or None,a.max_sets or None,a.finish_sets or None,a.all_reserves)
            except KeyboardInterrupt:print('收到停止指令，保存最佳路线',flush=True)
            finally:
                s.save()
                atomic_json(ROOT/'graph-results.json',s.snapshot())
                print('搜索结束，最快',fmt(s.best),stats_text(s.stats),flush=True)
                sys.stdout=sys.stdout.console
