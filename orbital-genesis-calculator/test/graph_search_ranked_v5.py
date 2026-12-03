
"""V5: corrected model, phase-specific equivalence, bounded fast and exhaustive-grid DFS.
The exhaustive mode is exhaustive only for the defined reset/entry action model,
0.1 game-second grid, fixed conditional buy-all policy and reconstructed graph.
"""
from solve_event_v5 import sim,adjust_trace,names,cost,adj,DT,MAX_ENERGY
from graph_search_v4 import TopK,batch_scores,batch_pick,atomic_json,Tee
import numpy as np, math, json, argparse, time, sys, heapq, bisect
from dataclasses import dataclass
from pathlib import Path
from collections import OrderedDict
from functools import lru_cache
ROOT=Path(__file__).parent
C=tuple(map(int,cost));A=tuple(adj);ALL=(1<<37)-1
def bits(ids):return sum(1<<i for i in ids)
def full(m,a,b):
    q=((1<<(b-a+1))-1)<<a;return (m&q)==q
def frontier(m):
    if not m:return 1
    f=0
    while m:
        b=m&-m;m-=b;f|=A[b.bit_length()-1]
    return f
def available(m):return frontier(m)&~m&ALL

def combinations(m,budget):
    # Include/exclude frontier traversal: every connected extension exactly once.
    # Exclusions persist within the subtree, including cross-constellation edges.
    def walk(mask,avail,excluded,spent,order):
        yield mask,spent,order
        while avail:
            b=avail&-avail;avail-=b;i=b.bit_length()-1
            c=spent+C[i]
            if c<=budget:
                nm=mask|b
                yield from walk(nm,(avail|A[i])&~(nm|excluded)&ALL,excluded,c,order+(i,))
            excluded|=b
    yield from walk(m,available(m),0,0,())

AUTO=bits((8,9,10,11))
HANDS_FREE=bits((2,8,9,11))
PROD=bits((0,1,2,4,5,6,15,16,17,18,19,20,21,22,24,28))
START=bits((12,31,33,34))
WELL=bits((14,23,25,26,27))
DUST=bits((29,30,32))
NEUTRAL=bits((3,7,8,9,10,11,35,36))
# 3 and 7 affect manual core/overdrive, which this buy-all-only model does not use.
# 35 is new-star core only; 36 is x1 at this target. All may unlock/complete groups/count for furnace.
def production_key(m,S,earned,r,challenge,start_m,initial_u):
    mask=m&(PROD if challenge else PROD|WELL)
    # We keep redundant flags conservatively. Never discard actual masks in graph state.
    return (mask,m.bit_count() if m&(1<<21) else 0,
            full(m,1,7),full(m,15,21),full(m,22,28),
            S,earned if m&(1<<19) else 0.,start_m&START,initial_u)
def dust_key(m,r):
    return (m&DUST,min(40,r) if m&(1<<30) else 0,full(m,29,36))
def normal_key(x):
    k=production_key(x.m,x.s,x.e,x.r,False,x.start,x.u)
    if full(x.m,8,14):return (k,True,dust_key(x.m,x.r),x.e)
    return (k,False)
def challenge_key(x):return production_key(x.m,x.s,x.e,x.r,True,x.start,x.u)
@dataclass(slots=True)
class State:
    m:int;s:float;e:float;r:int;t:float;hist:tuple;start:int=0;u:int=0
def state_key(x):return (x.m,x.s,x.e,x.r,x.start&START,x.u)
# Empirical ranking signals. They affect ordering only in full mode.
BENCH=json.loads((ROOT/'node-benchmark-v5.json').read_text(encoding='utf-8'))
GROUPS=((1,7),(8,14),(15,21),(22,28),(29,36))
def lg(v):return math.log(max(1e-12,v)) if v is not None else 0.
def make_weights(phase):
    weights=[]
    for n in BENCH['nodes']:
        i=n['id'];early=n['early_ratio'];late=n['late_ratio'];reset=n['late_reset_ratio']
        if phase==2:
            w=lg(late['challenge'])
            if i in (3,7,8,9,10,11,14,23,25,26,27,29,30,32,35,36):w=0.
            if i in (12,13,31,33,34):
                w=max(0.,lg(reset['challenge']))
        elif phase==0:
            w=.55*lg(early['e12'])+.45*lg(early['d9'])
            if i in (12,13,31,33,34):
                w+=.3*lg(BENCH['baseline']['e12']/n['reset']['e12'])
            if i==30:w+=.035 # reward multiplier requires prior collapses
            if i in (3,7,8,9,10,11,35,36):w=0.
        else:
            w=.5*lg(late['e40'])+.5*lg(late['d139'])
            if i in (12,13,31,33,34):
                w+=.35*max(0.,lg(reset['e40'])-lg(late['e40']))
            if i in (3,7,8,9,10,11,35,36):w=0.
        weights.append(max(0.,w))
    bonuses=[]
    for g in BENCH['groups']:
        v=g['completion_only_ratio']
        if phase==2:w=lg(v['challenge'])
        elif phase==0:w=.5*lg(v['e40'])+.5*lg(v['d139'])
        else:w=.4*lg(v['e40'])+.6*lg(v['d3242'])
        bonuses.append(max(0.,w))
    return tuple(weights),tuple(bonuses)
WEIGHTS=tuple(make_weights(i) for i in range(3))
@lru_cache(maxsize=262144)
def strength(m,phase=0):
    w,bonus=WEIGHTS[phase];v=sum(x for i,x in enumerate(w) if m>>i&1)
    for j,(a,b) in enumerate(GROUPS):
        group=((1<<(b-a+1))-1)<<a
        fraction=(m&group).bit_count()/(b-a+1)
        # Partial credit is an ordering estimate of future completion, not production.
        v+=bonus[j]*(1. if fraction==1. else .15*fraction**3)
    return 100.*v
def rank(x,phase=0):return x.t-strength(x.m,phase)-12*math.log10(1+x.s)-5*math.log10(1+x.e)
def ordered_combinations(m,budget,phase=0):
    # Exact connected-set enumeration; rank only the currently legal frontier.
    # The exclude set is local to each subtree, so no permutation duplicates.
    def walk(mask,avail,excluded,spent,order):
        if order:yield mask,spent,order
        while avail:
            w,bonus=WEIGHTS[phase]
            candidates=[i for i in range(37) if avail>>i&1]
            def priority(i):
                bit=1<<i;nm=mask|bit
                marginal=strength(nm,phase)-strength(mask,phase)
                # A neutral prerequisite can lead to valuable adjacent nodes.
                potential=max((w[k] for k in range(37) if A[i]>>k&1 and not (nm|excluded)>>k&1),default=0.)
                return (marginal+12.*potential)/(1.+math.log1p(C[i]))
            i=max(candidates,key=lambda i:(priority(i),-i));b=1<<i;avail^=b
            c=spent+C[i]
            if c<=budget:
                nm=mask|b
                yield from walk(nm,(avail|A[i])&~(nm|excluded)&ALL,excluded,c,order+(i,))
            excluded|=b
        if not order:yield mask,spent,order
    yield from walk(m,available(m),0,0,())
def fmt(t):return f'{int(t//60):02d}:{t%60:06.3f}' if math.isfinite(t) else '未找到'
def valid_order(m,order):
    c=0
    for i in order:
        if not available(m)&(1<<i):raise ValueError(('invalid star order',i,m))
        m|=1<<i;c+=C[i]
    return m,c
class Search:
    def __init__(self,seconds=0,hands_free=True,max_rounds=0,jump=True,cache_size=128,visited_size=500000):
        self.best=1800.;self.hist=[];self.seed_states=[]
        self.started=time.monotonic();self.last=self.started;self.seconds=seconds
        self.hands_free=hands_free;self.max_rounds=max_rounds;self.jump=jump
        self.cache_size=cache_size;self.visited_size=visited_size
        self.curves=OrderedDict();self.challenges=OrderedDict();self.visited=OrderedDict()
        self.stats=dict(轨迹=0,轨迹复用=0,挑战模拟=0,挑战复用=0,组合=0,候选=0,精确去重=0,时间剪枝=0,启发淘汰=0,状态=0)
        self.mode='初始化';self.depth=0;self.phase='初始化';self.config={};self.best_name="best-route-v5-ranked.json" if hands_free else "best-route-v5-ranked-manual.json"
    def progress(self,force=False):
        now=time.monotonic()
        if force or now-self.last>=10:
            print(f'运行{now-self.started:.1f}s | {self.mode} | 已坍缩{self.depth}次 | {self.phase} | 最快{fmt(self.best)} | '+' '.join(f'{k}={v:,}' for k,v in self.stats.items()),flush=True);self.last=now
        if self.seconds and now-self.started>=self.seconds:raise KeyboardInterrupt
    def save(self):
        if self.hist:
            atomic_json(ROOT/self.best_name,dict(model='V5-reset-corrected-dt0.1',numeric_energy_ceiling=MAX_ENERGY,best=[self.best,self.hist],hands_free=self.hands_free,stats=self.stats,config=self.config,wall_seconds=time.monotonic()-self.started))
            lines=[f'V5 最快模拟路线：{fmt(self.best)} ({self.best:.6f}秒)',f'挑战无人值守：{self.hands_free}', '游戏秒步长0.1；未实测；仅在已重建图、购买策略和重置后/挑战前购星规则下成立。']
            for i,h in enumerate(self.hist,1):
                lines.append(f"第{i}阶段 {h['kind']} | 生产耗时 {h['time']:.3f}s | 坍缩奖励 {h.get('dust','—')} | 星尘余额 {h['after']:.3f}")
                if h['bought']:lines.append('购买：'+' → '.join(names[j] for j in h['bought']))
            dest=ROOT/self.best_name.replace('.json','.txt')
            tmp=dest.with_suffix('.tmp');tmp.write_text('\n'.join(lines),encoding='utf-8');tmp.replace(dest)
    def update(self,t,hist):
        if t<self.best:
            self.best=t;self.hist=list(hist);self.save();print('刷新最快',fmt(t),'坍缩奖励',[r['dust'] for r in hist if r['kind']=='collapse'],flush=True)
    def finish_floor(self,m):
        return 1.+DT/3.1625+(.5*(HANDS_FREE&~m).bit_count() if self.hands_free else 0.)
    def curve(self,x,limit=None):
        limit=self.best-x.t-self.finish_floor(x.m) if limit is None else limit
        if limit<=0:return np.empty((0,8))
        k=normal_key(x)
        old=self.curves.get(k)
        if old is not None and old[0]>=limit:
            self.stats['轨迹复用']+=1;self.curves.move_to_end(k);trace=old[1]
            trace=trace[:np.searchsorted(trace[:,0],limit+1e-10,side='right')]
            return trace if full(x.m,8,14) else adjust_trace(trace,x.m,x.r,x.e)
        self.stats['轨迹']+=1
        trace=sim(x.m,x.s,x.e,x.r,np.empty(0),retain=x.r>0,limit=limit,trace_mode=True,jump=self.jump,start_m=x.start,initial_u=x.u)
        if self.cache_size:
            self.curves[k]=(limit,trace);self.curves.move_to_end(k)
            if len(self.curves)>self.cache_size:self.curves.popitem(last=False)
        return trace
    def challenge(self,x,limit=None):
        limit=self.best-x.t if limit is None else limit
        if limit<=0:return None
        k=challenge_key(x);old=self.challenges.get(k)
        if old is not None and (math.isfinite(old[1][0]) or old[0]>=limit):
            self.stats['挑战复用']+=1;self.challenges.move_to_end(k)
            return old[1] if old[1][0]<=limit else None
        self.stats['挑战模拟']+=1
        row=sim(x.m,x.s,x.e,x.r,np.array([1e42]),challenge=True,retain=x.r>0,limit=limit,jump=self.jump,start_m=x.start,initial_u=x.u)[0]
        self.challenges[k]=(limit,row);self.challenges.move_to_end(k)
        if len(self.challenges)>100000:self.challenges.popitem(last=False)
        return row if math.isfinite(row[0]) else None
    def collapse_rows(self,x,trace,cap=None):
        last=-1
        passive=full(x.m,8,14)
        for tt,d,h,s,e,E,pre,u in trace:
            if d<=0:continue
            if cap is not None and (last[0] if isinstance(last,tuple) else last)>=cap:break
            key=(d,int(u) if x.m&(1<<13) else 0)
            if not passive and key==last:continue
            if passive and cap is not None and key==last:continue # fast mode samples reward increases only
            last=key
            if x.t+tt+1>=self.best:break
            yield (float(s+d),float(tt),float(d),float(h),float(e+d),int(u))
    def child(self,x,m,c,order,ev):
        b,tt,d,h,e,u=ev;t=x.t+tt+1+.5*len(order)
        rec=dict(kind='collapse',time=tt,dust=d,energy=h,before=b,after=b-c,bought=list(order),mask=m,reset_mask=x.m,retained_upgrades=int(u) if x.m&(1<<13) else 0)
        return State(m,b-c,e,x.r+1,t,x.hist+(rec,),x.m,int(u) if x.m&(1<<13) else 0)
    def entry(self,x,trace,strict,finish_sets=None):
        passive=full(x.m,8,14);last_s=None;last_exp=-1.
        for tt,d,h,s,e,E,pre,u in trace:
            if h<1e40:continue
            if x.t+tt+1>=self.best:break
            if not passive and last_s is not None and int(u)==1023 and last_s==(s,e,int(u)):break
            if passive and not strict:
                exp=math.floor((math.log10(h)-40)*4+1e-8)
                if exp==last_exp:continue
                last_exp=exp
            if last_s==(s,e,int(u)):continue
            last_s=(s,e,int(u));self.phase='挑战入口组合'
            for z,(m,c,order) in enumerate(ordered_combinations(x.m,math.floor(s),2)):
                if finish_sets is not None and z>=finish_sets:break
                self.stats['组合']+=1
                if z%256==0:self.progress()
                if self.hands_free and m&HANDS_FREE!=HANDS_FREE:continue
                t=x.t+tt+1+.5*len(order)
                if t+DT/3.1625>=self.best:self.stats['时间剪枝']+=1;continue
                st=State(m,s-c,e,x.r,t,x.hist,m,int(u) if m&(1<<13) else 0)
                ch=self.challenge(st)
                if ch is None:continue
                total=t+ch[0]
                if total<self.best:
                    self.update(total,x.hist+(dict(kind='enter',time=float(tt),dust=float(d),energy=float(h),before=float(s),after=float(s-c),bought=list(order),mask=m,reset_mask=m,retained_upgrades=st.u),dict(kind='challenge',time=float(ch[0]),energy=float(ch[2]),before=float(s-c),after=float(s-c),bought=[],mask=m)))
    def replay(self,hist):
        # Recompute every event under V5. Old times are NEVER copied as bounds.
        x=State(0,0.,0.,0,0.,());seeds=[x]
        for rec in hist:
            if rec['kind']=='challenge':break
            m,c=valid_order(x.m,rec['bought'])
            trace=self.curve(x,limit=1800.)
            if rec['kind']=='collapse':
                rows=trace[(trace[:,1]>=rec['dust'])&(trace[:,3]+trace[:,1]>=c)]
                if not len(rows):return
                tt,d,h,s,e,E,pre,u=map(float,rows[0])
                x=self.child(x,m,c,tuple(rec['bought']),(s+d,tt,d,h,e+d,int(u)));seeds.append(x)
            else:
                if self.hands_free and m&HANDS_FREE!=HANDS_FREE:return
                rows=trace[(trace[:,2]>=1e40)&(trace[:,3]>=c)]
                if not len(rows):return
                # Evaluate affordable entry times, including early ones and prior threshold.
                inds=set(range(0,len(rows),max(1,len(rows)//200)))
                for col,key in ((0,'time'),(2,'energy'),(3,'before')):
                    if key in rec:inds.add(int(np.argmin(np.abs(rows[:,col]-rec[key]))))
                for j in sorted(inds):
                    tt,d,h,s,e,E,pre,u=rows[j]
                    t=x.t+tt+1+.5*len(rec['bought'])
                    st=State(m,s-c,e,x.r,t,x.hist,m,int(u) if m&(1<<13) else 0);ch=self.challenge(st)
                    if ch is not None:
                        self.update(t+ch[0],x.hist+(dict(kind='enter',time=float(tt),dust=float(d),energy=float(h),before=float(s),after=float(s-c),bought=rec['bought'],mask=m,reset_mask=m,retained_upgrades=st.u),dict(kind='challenge',time=float(ch[0]),energy=float(ch[2]),before=float(s-c),after=float(s-c),bought=[],mask=m)))
                self.seed_states=seeds
                return
    def init_bound(self):
        # Read all seed files before any replay can update the V5 output.
        seeds=[]
        for name in ('bounded-results.json','best-route.json','best-route-v5.json' if self.hands_free else 'best-route-v5-manual.json',self.best_name):
            p=ROOT/name
            if p.exists():
                try:seeds.append((name,json.loads(p.read_text(encoding='utf-8'))['best'][1]))
                except (KeyError,ValueError,IndexError) as e:print('旧路线读取失败',name,e,flush=True)
        for name,hist in seeds:
            try:self.replay(hist)
            except (KeyError,ValueError,IndexError) as e:print('旧路线无法重放',name,e,flush=True)
        print('V5重新验证的上界',fmt(self.best),'（' + ('已有可行路线' if self.hist else '仅用户配置的搜索时间范围，非已验证路线')+'）',flush=True)
    def fast(self,caps,beam,max_sets,finish_sets):
        self.mode='快速搜索（启发式）';pool=[State(0,0.,0.,0,0.,())]
        self.config=dict(mode='fast',caps=caps,beam=beam,max_sets=max_sets,finish_sets=finish_sets,jump=self.jump)
        for depth in range(len(caps)+1):
            self.depth=depth
            if depth<len(self.seed_states):
                seed=self.seed_states[depth]
                if all(state_key(seed)!=state_key(x) for x in pool):pool.append(seed)
            top=TopK(beam);fastest=TopK(max(1,beam//3))
            print(f'第{depth+1}轮 状态{len(pool)} 最快{fmt(self.best)}',flush=True)
            for x in pool:
                self.stats['状态']+=1;self.progress()
                trace=self.curve(x);self.entry(x,trace,False,finish_sets)
                if depth==len(caps):continue
                self.phase='坍缩组合';ev=list(self.collapse_rows(x,trace,caps[depth]))
                if not ev:continue
                arr=np.asarray(ev,float)[:,:5];batch=[]
                def flush(batch):
                    costs=np.array([c for m,c,o in batch],np.int64);lengths=np.array([len(o) for m,c,o in batch],np.int64)
                    strengths=np.array([strength(m,0 if depth<2 else 1) for m,c,o in batch],float)
                    rows,prunes=batch_scores(arr,costs,lengths,strengths,x.t,self.best)
                    self.stats['候选']+=len(rows);self.stats['时间剪枝']+=int(prunes)
                    keep=batch_pick(rows,beam);self.stats['启发淘汰']+=len(rows)-len(keep)
                    for ri in keep:
                        i,j,t,score=rows[ri];m,c,o=batch[int(i)];e=ev[int(j)]
                        st=self.child(x,m,c,o,e);k=state_key(st)
                        top.offer(k,rank(st,0 if depth<2 else 1),lambda:st);fastest.offer(k,st.t,lambda:st)
                # Fast mode retains cheapest-first truncation; never use it for full mode.
                from graph_search_v4 import combinations as cheap_combinations
                for m,c,o in cheap_combinations(x.m,math.floor(ev[-1][0]),max_sets):
                    self.stats['组合']+=1;batch.append((m,c,o))
                    if len(batch)>=2048:self.progress();flush(batch);batch=[]
                if batch:flush(batch)
            if depth==len(caps):break
            pool=list({state_key(x):x for x in sorted(top.values()+fastest.values(),key=lambda z:-z.t)}.values())
            if not pool:break
            self.save()
    def dfs(self,x):
        self.depth=x.r;self.phase='状态检查';self.stats['状态']+=1;self.progress()
        if x.t+self.finish_floor(x.m)>=self.best:self.stats['时间剪枝']+=1;return
        k=state_key(x);prior=self.visited.get(k)
        if prior is not None and prior<=x.t:self.stats['精确去重']+=1;return
        if self.visited_size:
            self.visited[k]=x.t;self.visited.move_to_end(k)
            if len(self.visited)>self.visited_size:self.visited.popitem(last=False)
        trace=self.curve(x)
        self.entry(x,trace,True)
        if self.max_rounds and x.r>=self.max_rounds:return
        ev=list(self.collapse_rows(x,trace))
        if not ev:return
        balances=[e[0] for e in ev]
        times=np.asarray([e[1] for e in ev])
        balance_arr=np.asarray(balances)
        phase=0 if x.r<2 else 1
        # Batch order is only a priority queue over candidates, not a cap.
        # Use a cheap time estimate for ordering the first reward per set; every
        # affordable reward is subsequently traversed until a strict time prune.
        def prepare(m,c,order):
            lower=x.t+1+.5*len(order)+self.finish_floor(m)
            j=bisect.bisect_left(balances,c)
            k=bisect.bisect_left(times,self.best-lower,j)
            if j>=k:return None
            # Ordering proxy; never used as a lower bound or pruning condition.
            predicted=(230.513834 if phase==0 else 120.)*math.exp(-strength(m,phase)/100.)
            scores=times[j:k]+.5*len(order)+predicted/np.power(1.+balance_arr[j:k]-c,.17)
            first=j+int(np.argmin(scores))
            return float(scores[first-j]),m,c,order,j,first
        def explore(batch):
            ranked=[]
            for m,c,o in batch:
                q=prepare(m,c,o)
                if q is not None:ranked.append(q)
                else:self.stats['时间剪枝']+=1
            ranked.sort(key=lambda q:q[0])
            for _,m,c,o,j,first in ranked:
                lower=x.t+1+.5*len(o)+self.finish_floor(m)
                def visit(k):
                    b,tt,d,h,e,u=ev[k]
                    if lower+tt>=self.best:return
                    self.stats['候选']+=1
                    self.dfs(self.child(x,m,c,o,(b,tt,d,h,e,u)))
                visit(first)
                for k in range(j,len(ev)):
                    if lower+ev[k][1]>=self.best:self.stats['时间剪枝']+=1;break
                    if k!=first:visit(k)
        batch=[]
        for m,c,order in ordered_combinations(x.m,math.floor(balances[-1]),phase):
            self.depth=x.r;self.phase='坍缩组合';self.stats['组合']+=1
            batch.append((m,c,order))
            if len(batch)>=64:
                self.progress();explore(batch);batch=[]
        if batch:explore(batch)
    def exhaustive(self):
        self.mode='实测收益排序全量搜索';self.config=dict(mode='full',max_rounds=self.max_rounds,jump=self.jump,cache_size=self.cache_size,visited_size=self.visited_size)
        # Each collapse costs at least one modeled second; no recursion can exceed this bound.
        sys.setrecursionlimit(max(5000,int(self.best)+100))
        self.dfs(State(0,0.,0.,0,0.,()))

def tests():
    from graph_search_v4 import combinations as ref
    for b in (0,9,20,40,100,350):
        a=list(combinations(0,b));q=list(ref(0,b))
        assert len(a)==len({m for m,c,o in a})==len(q)
        assert {(m,c) for m,c,o in a}=={(m,c) for m,c,o in q}
        for m,c,o in a:assert valid_order(0,o)==(m,c)
    for m in (1,1|1<<29|1<<30,1|1<<8|1<<9):
        assert {(n,c) for n,c,o in combinations(m,100)}=={(n,c) for n,c,o in ref(m,100)}
    rng=np.random.default_rng(17);cases=[(0,0.,0.,0),(1|1<<15|1<<16|1<<22|1<<29,2.,9.,1),((1<<35)-1,1000.,4000.,3)]
    for _ in range(30):
        m=int(rng.integers(0,1<<37));cases.append((m,float(rng.integers(0,3000)),float(rng.integers(3000,9000)),3))
    for m,s,e,r in cases:
        for challenge in (False,True):
            targets=np.array([1e12,1e20,1e40,1e42]) if challenge else np.array([1.,9.,139.,3242.])
            a=sim(m,s,e,r,targets,challenge=challenge,retain=r>0,limit=900.,jump=False)
            b=sim(m,s,e,r,targets,challenge=challenge,retain=r>0,limit=900.,jump=True)
            assert np.array_equal(a[:,:2],b[:,:2]),(m,challenge,a,b)
            assert np.allclose(a,b,rtol=1e-6,atol=1e-9,equal_nan=True),(m,challenge,a,b)
    a=State(bits((0,15,16,22)),20.,30.,1,0.,());b=State(a.m|AUTO|bits((29,30,32,36)),20.,50.,2,0.,())
    assert normal_key(a)==normal_key(b)
    tr=sim(a.m,a.s,a.e,a.r,np.empty(0),retain=True,limit=250.,trace_mode=True)
    direct=sim(b.m,b.s,b.e,b.r,np.empty(0),retain=True,limit=250.,trace_mode=True)
    assert np.allclose(adjust_trace(tr,b.m,b.r,b.e),direct,rtol=1e-10,atol=1e-10)
    assert normal_key(State(a.m|bits(range(8,15)),20.,30.,1,0.,()))!=normal_key(a)
    m=bits((12,13,31,33,34))
    t=sim(m,0.,0.,1,np.empty(0),limit=.05,trace_mode=True,jump=False,start_m=0,initial_u=0)
    q=sim(m,0.,0.,1,np.empty(0),limit=.05,trace_mode=True,jump=False,start_m=m,initial_u=1023)
    assert t[0,2]<100. and q[0,2]>=1e9 and int(q[0,7])==1023
    assert normal_key(State(m,0.,0.,1,0.,(),0,0))!=normal_key(State(m,0.,0.,1,0.,(),m,1023))
    for m,budget in ((0,9),(0,20),(0,100),(0,350),(1|1<<29|1<<30,100),(1|1<<8|1<<9,100)):
        expected={(n,c) for n,c,o in combinations(m,budget)}
        for phase in range(3):
            rows=list(ordered_combinations(m,budget,phase))
            assert len(rows)==len(expected)==len({(n,c) for n,c,o in rows})
            assert {(n,c) for n,c,o in rows}==expected
            for n,c,o in rows:assert valid_order(m,o)==(n,c)
    print('通过：实测排序三阶段合法集合完全一致；排序不删分支',flush=True)
    print('通过：集合无重复枚举、跨星座、66组解析/逐步回归、普通阶段等效轨迹',flush=True)

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--full',action='store_true');p.add_argument('--manual-challenge',action='store_true')
    p.add_argument('--seconds',type=float,default=0);p.add_argument('--max-rounds',type=int,default=0)
    p.add_argument('--caps',default='60,350,8000,20000');p.add_argument('--beam',type=int,default=64)
    p.add_argument('--max-sets',type=int,default=30000);p.add_argument('--finish-sets',type=int,default=300)
    p.add_argument('--cache-size',type=int,default=128);p.add_argument('--visited-size',type=int,default=500000)
    p.add_argument('--no-jump',action='store_true');p.add_argument('--test-only',action='store_true')
    a=p.parse_args()
    if a.test_only:tests();return
    with (ROOT/('search-v5-ranked-manual.log' if a.manual_challenge else 'search-v5-ranked.log')).open('a',encoding='utf-8') as log:
        sys.stdout=Tee(log,sys.stdout)
        s=Search(a.seconds,not a.manual_challenge,a.max_rounds,not a.no_jump,a.cache_size,a.visited_size)
        try:
            s.init_bound()
            if a.full:s.exhaustive()
            else:s.fast(list(map(int,a.caps.split(','))),a.beam,a.max_sets,a.finish_sets)
        except KeyboardInterrupt:print('停止：保留已验证最佳路线。重新运行会继承路线，尚无完整队列断点。',flush=True)
        finally:
            s.save();s.progress(force=True) if not a.seconds else None
            print('V5结束，最快',fmt(s.best),'已验证路线',bool(s.hist),' | '+' '.join(f'{k}={v:,}' for k,v in s.stats.items()),flush=True)
            sys.stdout=sys.stdout.console
if __name__=='__main__':main()
