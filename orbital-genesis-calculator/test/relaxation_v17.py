"""Budget partition + node-weighted Steiner envelopes.
Every actual connected mask belongs to one anchor-ownership/spending class.
Union only nodes whose joint prerequisite cost with required anchors fits
the class spending cap. Keep previous bound as an independent maximum.
"""
import math,time,heapq,itertools,hashlib
from pathlib import Path
import numpy as np
import graph_search_ranked_v5 as g
from relaxation_v16 import upper_curve,signature,SIGS,INDEX,PATH,TOTAL
ANCHORS=(17,19,32)
C=list(map(int,g.C))
INF=10**9
def steiner(required,forbidden):
    """Minimum connected node-cost containing root, required terminals and v.
    Dreyfus-Wagner subset DP with vertex-weighted shortest-path closure."""
    term=(0,)+tuple(required);N=37;K=1<<len(term)
    adj=[tuple(j for j in range(N) if g.A[i]>>j&1 and j not in forbidden) for i in range(N)]
    dp=[[INF]*N for _ in range(K)]
    for s in range(1,K):
        if s&(s-1)==0:
            v=term[s.bit_length()-1]
            if v not in forbidden:dp[s][v]=C[v]
        else:
            a=(s-1)&s
            while a:
                b=s^a
                if b and a<b:
                    for v in range(N):
                        if v not in forbidden:
                            dp[s][v]=min(dp[s][v],dp[a][v]+dp[b][v]-C[v])
                a=(a-1)&s
        q=[(d,v) for v,d in enumerate(dp[s]) if d<INF];heapq.heapify(q)
        while q:
            d,v=heapq.heappop(q)
            if d!=dp[s][v]:continue
            for j in adj[v]:
                nd=d+C[j]
                if nd<dp[s][j]:dp[s][j]=nd;heapq.heappush(q,(nd,j))
    return tuple(dp[-1])
def partitions():
    out=[]
    for bits in range(1<<len(ANCHORS)):
        yes=tuple(v for i,v in enumerate(ANCHORS) if bits>>i&1)
        no=frozenset(v for i,v in enumerate(ANCHORS) if not bits>>i&1)
        d=steiner(yes,no);out.append((d[0],d))
    return out
PARTS=partitions()
def classes(B):
    # Distinct integer spend ranges. Include the empty mask, all connected
    # masks containing the root, and retain lower bound on actual spend.
    B=int(B);out={(0,0)}
    cuts=sorted(set([0,B]+[int(B*x) for x in (.25,.5,.75)]))
    for low,high in zip(cuts,cuts[1:]):
        for minimum,d in PARTS:
            if minimum>high:continue
            m=sum(1<<v for v,x in enumerate(d) if x<=high)
            out.add((m,max(low,minimum)))
    # B=0 handled by the empty class; B>=1 includes all paid masks.
    return tuple(sorted(out))
class Relaxation:
    def __init__(self,horizon=650,cache=True):
        self.b=np.array(sorted(set(range(0,81))|set(PATH)|{TOTAL}|set(int(math.ceil(v)) for v in np.geomspace(81,TOTAL,160))),dtype=float)
        self.b=self.b[self.b<=TOTAL];self.lb=np.zeros((len(self.b),len(SIGS)))
        self.mask=[sum(1<<j for j,c in enumerate(PATH) if c<=B) for B in self.b]
        self.groups=[classes(B) for B in self.b]
        sig=hashlib.sha256(Path(__file__).read_bytes()+Path(__file__).with_name("relaxation_v16.py").read_bytes()+Path(__file__).with_name("solve_trace_v8.py").read_bytes()).hexdigest()
        path=Path(__file__).with_name("bound-v17-"+str(horizon)+".npz")
        if cache and path.exists():
            with np.load(path,allow_pickle=False) as d:
                if str(d["signature"])==sig and np.array_equal(d["budget"],self.b) and d["lb"].shape==self.lb.shape:
                    self.lb=d["lb"];return
        # Only evaluate signatures that can occur in this budget (or are
        # the deliberately optimistic union signature used by the DP).
        self.lb[:-1]=np.inf
        for i in range(len(self.b)-2,-1,-1):
            B=self.b[i];m=self.mask[i];smax=signature(m);jmax=INDEX[smax]
            for s in [smax]+[s for s in SIGS if s!=smax and not s&~m]:
                tr=np.zeros((horizon+1,2))
                for mask,paid in self.groups[i]:
                    # Do not omit impossible start signatures: overgranting
                    # them in this abstract state is harmless and simpler.
                    np.maximum(tr,upper_curve(mask,B,horizon,s,paid,5.),out=tr)
                best=float(horizon)
                j=int(np.searchsorted(tr[:,1],TOTAL))
                if j<len(tr):best=min(best,max(0,j-1))
                js=np.searchsorted(tr[:,0],self.b[i:-1],side="right")
                for j,k in zip(range(i+1,len(self.b)),js):
                    if k<len(tr):best=min(best,1+max(0,int(k)-1)+self.lb[j,jmax])
                if s!=smax and js[0]<len(tr):best=min(best,1+max(0,int(js[0])-1)+self.lb[i,jmax])
                self.lb[i,INDEX[s]]=best
        self.lb=np.minimum.accumulate(self.lb,axis=0)
        self.lb[~np.isfinite(self.lb)]=0.
        if cache:
            tmp=path.with_suffix(".tmp.npz")
            np.savez_compressed(tmp,signature=sig,budget=self.b,lb=self.lb)
            tmp.replace(path)
    def value(self,e,start):
        i=min(len(self.b)-1,int(np.searchsorted(self.b,max(0.,e)+1e-7)))
        return float(self.lb[i,INDEX[signature(start)]])
    def values(self,e,start):
        i=np.minimum(len(self.b)-1,np.searchsorted(self.b,np.maximum(0.,e)+1e-7))
        return self.lb[i,INDEX[signature(start)]]
if __name__=="__main__":
    t=time.perf_counter();r=Relaxation(650)
    for b in (0,2,3,9,20,50,100,200,300,500,1000,3000,5000,8000):print(b,r.value(b,0),len(classes(b)))
    print("seconds",time.perf_counter()-t)
