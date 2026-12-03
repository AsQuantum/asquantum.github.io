"""Automatic-buy purchase staircase from the frozen game rule.
Q is initial wallet plus cumulative generated energy; paid purchases subtract
their prices, free wells only impose their price threshold.
Exact in real arithmetic for the cheapest-first policy; the floating-point
integrator's affordability tolerance must be handled separately near boundaries.
"""
from run_8441_perf import ROOT
from solve_trace_v8 import trace_segment,DT,base,growth,uc,MAX_ENERGY
import graph_search_ranked_v5 as g
import heapq,numpy as np,math,json
from dataclasses import dataclass
@dataclass
class PurchaseFunction:
    thresholds:np.ndarray
    spent:np.ndarray
    counts:np.ndarray
    upgrades:np.ndarray
    wells:np.ndarray
    def index(self,Q):
        return np.searchsorted(self.thresholds,Q,side='right')
    def evaluate(self,Q):
        i=self.index(Q)
        return self.counts[i],self.upgrades[i],self.wells[i],self.spent[i]
def build(mask,start,u,challenge=False,max_energy=MAX_ENERGY):
    maxorb=8 if mask>>17&1 else 7 if mask&1 else 6
    gift=10 if start>>12&1 else 0
    n=np.zeros(8,dtype=np.int64);n[:4]=gift
    price=base.copy()
    for i in range(4):price[i]*=growth[i]**gift
    heap=[]
    for i in range(maxorb):heapq.heappush(heap,(float(price[i]),i,i))
    for i in range(10):
        if not u>>i&1:heapq.heappush(heap,(float(uc[i]),8+i,9+i))
    if not challenge:heapq.heappush(heap,(1000.,18,8))
    gr=7. if mask>>27&1 else 10.
    free=bool(mask>>14&1);L=0;U=u;paid=0.
    thresholds=[];sp=[0.];counts=[n.copy()];ups=[U];wells=[L]
    while heap:
        p,rank,k=heapq.heappop(heap);th=paid+p
        if th>max_energy or not math.isfinite(th):break
        thresholds.append(th)
        if k<8:
            n[k]+=1;paid+=p
            heapq.heappush(heap,(p*growth[k],rank,k))
        elif k==8:
            L+=1
            if not free:paid+=p
            heapq.heappush(heap,(p*gr,rank,k))
        else:U|=1<<(k-9);paid+=p
        sp.append(paid);counts.append(n.copy());ups.append(U);wells.append(L)
    return PurchaseFunction(np.asarray(thresholds),np.asarray(sp),np.asarray(counts),np.asarray(ups),np.asarray(wells))
def audit():
    T,hist=json.loads((ROOT/'best-route-8441-v47.json').read_text(encoding='utf8'))['best']
    st=(0,0.,0.,0,0,0);cases=[]
    for k,h in enumerate(hist):
        cases.append((f'round{k+1}',*st,h['time']))
        m,S,E,r,start,u=st
        st=(h['mask'],h['after'],E+h['dust'],r+1,h['reset_mask'],h['retained_upgrades'])
    cases.append(('all37',g.ALL,83.,8524.,4,g.ALL,1023,120.))
    ncheck=bad=0
    for name,m,S,e,r,start,u,seconds in cases:
        flow=2.53*(1.25 if m>>28&1 else 1.)
        steps=int(seconds*flow/DT+1e-10)
        tr,_=trace_segment(m,S,e,r,False,steps,np.empty(0),False,start,u)
        pf=build(m,start,u,max_energy=MAX_ENERGY)
        n0=pf.counts[0]
        actual=(tr[:,9:17].astype(np.int64)-n0).sum(axis=1)+tr[:,8].astype(np.int64)
        ua=tr[:,7].astype(np.int64)
        actual+=np.asarray([(int(v)&~u).bit_count() for v in ua])
        assert actual.max()<len(pf.spent)
        assert np.array_equal(pf.counts[actual],tr[:,9:17].astype(np.int64))
        assert np.array_equal(pf.upgrades[actual],ua)
        assert np.array_equal(pf.wells[actual],tr[:,8].astype(np.int64))
        init=1e9 if start>>34&1 else 1e6 if start>>33&1 else 1e3 if start>>31&1 else 10.
        prev=np.r_[0,actual[:-1]]
        Q=np.r_[init,tr[:-1,5]]+pf.spent[prev]
        pred=np.minimum(pf.index(Q),prev+2000)
        b=int((actual!=pred).sum());ncheck+=len(tr);bad+=b
        print(name,'ticks',len(tr),'price steps',len(pf.thresholds),'staircase mismatches',b,flush=True)
    print('total',ncheck,'mismatches',bad,flush=True)
if __name__=='__main__':audit()
