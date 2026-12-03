"""V3 deterministic graph-state search with persistent incumbent and progress logging."""
from solve_bounded import sim, names, cost, adj
import numpy as np, math, json, argparse, time, heapq, bisect, sys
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
def strength(m):
    return sum(v for i,v in W.items() if m>>i&1)+(65 if m&sum(1<<i for i in range(8,15))==sum(1<<i for i in range(8,15)) else 0)
def rank(x):return x.t-strength(x.m)-12*math.log10(1+x.s)-5*math.log10(1+x.e)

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
        self.stats=dict(sim_calls=0,sets=0,events=0,time_prunes=0,exact_duplicates=0,combo_caps=0,beam_dropped=0)
        self.started=time.monotonic();self.last=self.started;self.seconds=seconds
        self.config={};self.depth=0;self.phase='init';self.parent=0
    def snapshot(self):
        return dict(best=[self.best,self.hist],stats=self.stats,config=self.config,wall_seconds=time.monotonic()-self.started,limitations='Heuristic graph search; caps, sampled reserves/entry times and model approximations remain. Not a global optimality proof.')
    def save(self):
        atomic_json(ROOT/'best-route.json',self.snapshot())
    def progress(self,force=False):
        now=time.monotonic()
        if force or now-self.last>=10:
            print('PROGRESS',round(now-self.started,1),'s depth',self.depth,self.phase,'parent',self.parent,'best',round(self.best,6),'stats',self.stats,flush=True)
            self.last=now
        if self.seconds and now-self.started>=self.seconds:raise KeyboardInterrupt
    def calc(self,x,targets,mode=0,extra=0):
        if self.stats['sim_calls']%32==0:self.progress()
        limit=self.best-x.t-extra
        if limit<=0:return np.empty((0,6))
        self.stats['sim_calls']+=1
        return sim(x.m,x.s,x.e,x.r,np.asarray(targets,float),challenge=mode==2,retain=x.r>0,energy_mode=mode!=0,limit=limit)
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
                rec=dict(kind='collapse',time=tt,dust=d,energy=h,before=b,after=b-c,bought=list(order),mask=m)
                self.stats['events']+=1
                yield State(m,b-c,e,x.r+1,t,x.hist+(rec,))
        if max_sets and n>=max_sets:self.stats['combo_caps']+=1
    def finish(self,x,max_sets):
        rows=self.calc(x,10.**np.arange(40,46.01,.25),mode=1)
        for tt,d,h,s,e,en in rows:
            if not np.isfinite(tt) or x.t+tt+1>=self.best:continue
            for m,c,order in combinations(x.m,math.floor(s),max_sets):
                t=x.t+tt+1+.5*len(order)
                if t>=self.best:continue
                st=State(m,s-c,e,x.r,t,x.hist)
                ch=self.calc(st,[1e42],mode=2)
                if len(ch)==0 or not np.isfinite(ch[0,0]):continue
                total=t+ch[0,0]
                if total<self.best:
                    self.best=float(total)
                    self.hist=list(x.hist)+[dict(kind='enter',time=float(tt),dust=float(d),energy=float(h),before=float(s),after=float(s-c),bought=list(order),mask=m),dict(kind='challenge',time=float(ch[0,0]),energy=float(ch[0,2]),before=float(s-c),after=float(s-c),bought=[],mask=m)]
                    self.save()
                    print('BEST',self.best,[q.get('dust') for q in self.hist],flush=True)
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
        self.config=dict(caps=caps,beam=beam,max_sets=max_sets,finish_sets=finish_sets,all_reserves=all_reserves,seconds=self.seconds)
        self.all_reserves=all_reserves;seeds=self.seed_states();pool=[seeds[0]]
        for depth in range(len(caps)+1):
            self.depth=depth
            if depth in seeds and all(state_key(x)!=state_key(seeds[depth]) for x in pool):pool.append(seeds[depth])
            print('DEPTH',depth,'parents',len(pool),'incumbent',self.best,flush=True)
            if depth:
                self.phase='finish'
                for self.parent,x in enumerate(pool,1):self.progress();self.finish(x,finish_sets)
            if depth==len(caps):break
            new={};self.phase='collapse'
            for self.parent,x in enumerate(pool,1):
                self.progress()
                for y in self.candidates(x,caps[depth],max_sets):
                    k=state_key(y);old=new.get(k)
                    if old is not None:self.stats['exact_duplicates']+=1
                    if old is None or y.t<old.t:new[k]=y
                    if beam and len(new)>beam*1000:
                        keep=heapq.nsmallest(beam*100,new.values(),key=rank)
                        self.stats['beam_dropped']+=len(new)-len(keep);new={state_key(z):z for z in keep}
            if not new:break
            if beam:
                top=heapq.nsmallest(beam,new.values(),key=rank)
                fastest=heapq.nsmallest(max(1,beam//3),new.values(),key=lambda x:x.t)
                pool=list({state_key(y):y for y in top+fastest}.values());self.stats['beam_dropped']+=len(new)-len(pool)
            else:pool=list(new.values())
            print('STATES',len(new),'kept',len(pool),'stats',self.stats,flush=True)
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
    print('graph tests passed',flush=True)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--caps',default='60,350,8000,20000')
    p.add_argument('--beam',type=int,default=64)
    p.add_argument('--max-sets',type=int,default=30000)
    p.add_argument('--finish-sets',type=int,default=300)
    p.add_argument('--all-reserves',action='store_true')
    p.add_argument('--seconds',type=float,default=0,help='wall-clock limit, 0 = no wall limit')
    p.add_argument('--test-only',action='store_true')
    a=p.parse_args();tests()
    if not a.test_only:
        with (ROOT/'search.log').open('a',encoding='utf-8') as log:
            sys.stdout=Tee(log,sys.stdout)
            seed=json.loads((ROOT/'bounded-results.json').read_text(encoding='utf-8'))
            if (ROOT/'best-route.json').exists():
                prev=json.loads((ROOT/'best-route.json').read_text(encoding='utf-8'))
                if prev['best'][0]<seed['best'][0]:seed=prev
            s=Search(seed,a.seconds)
            print('START',time.strftime('%Y-%m-%d %H:%M:%S'),'incumbent',s.best,flush=True)
            try:s.run(list(map(int,a.caps.split(','))),a.beam or None,a.max_sets or None,a.finish_sets or None,a.all_reserves)
            except KeyboardInterrupt:print('STOP requested; saving incumbent',flush=True)
            finally:
                s.save()
                atomic_json(ROOT/'graph-results.json',s.snapshot())
                print('DONE',s.best,s.stats,flush=True)
                sys.stdout=sys.stdout.console
