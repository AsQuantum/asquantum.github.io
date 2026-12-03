"""Optimistic bound for a canonical purchase subtree.
All descendant maps include required and are subsets of allowed.
Each unbought node in union is individually affordable by a shortest path
inside allowed; required already consumes a known minimum cost.
This is a trial, not a production pruning rule.
"""
import heapq,math
from functools import lru_cache
import numpy as np
from connected_enum_v28 import A,C,ALL
from relaxation_v17 import INDEX,signature,TOTAL
from relaxation_v22_trial import upper_curve
from conditional_v24 import scan

@lru_cache(maxsize=32768)
def reachable(required,allowed,residual):
    if not required:
        if not allowed&1 or residual<C[0]:return required
        q=[(C[0],0)];dist={0:C[0]}
    else:
        q=[(0,i) for i in range(len(C)) if required>>i&1]
        dist={i:0 for _,i in q};heapq.heapify(q)
    union=required
    while q:
        d,i=heapq.heappop(q)
        if d!=dist[i]:continue
        if d>residual:break
        union|=1<<i
        f=A[i]&allowed&~required
        while f:
            bit=f&-f;f^=bit;j=bit.bit_length()-1
            nd=d+C[j]
            if nd<=residual and nd<dist.get(j,10**9):
                dist[j]=nd;heapq.heappush(q,(nd,j))
    return union

class SubtreeBound:
    def __init__(self,relax,horizon=650):
        self.relax=relax;self.horizon=horizon;self.calls=0;self.hits=0;self.cache={}
    def value(self,union,paid,B,start,r):
        rr=self.relax
        i=min(len(rr.b)-1,int(np.searchsorted(rr.b,max(B,paid)+1e-7)))
        if i==len(rr.b)-1:return 0.
        start=signature(start);r=min(40,r);b=float(rr.b[i])
        key=(union,paid,i,start,r)
        if key in self.cache:self.hits+=1;return self.cache[key]
        self.calls+=1
        tr=upper_curve(union,b,self.horizon,start,float(paid),min(5.,1+r/10.))
        ans=scan(tr,rr.b,rr.lb[:,:,min(40,r+1)],INDEX[signature(union)],b,self.horizon)
        if len(self.cache)>=32768:self.cache.clear()
        self.cache[key]=ans
        return ans

def traverse(parent,budget,bound,threshold,score,mode='prune'):
    """Pure enumeration benchmark. Returns surviving masks, node/probe counts."""
    out=[];stats=[0,0,0]
    import graph_search_ranked_v5 as g
    def visit(m,c,front,forbid):
        stats[0]+=1
        if mode=='prune' and front and budget-c>=min((C[i] for i in range(len(C)) if front>>i&1),default=10**9):
            union=reachable(m,ALL&~forbid,budget-c)
            if union!=m and (union^m).bit_count()>=3:
                stats[1]+=1
                if bound(union,m,c)>=threshold:
                    stats[2]+=1;return
        if score(m,c)<threshold:out.append(m)
        while front:
            bit=front&-front;front^=bit;i=bit.bit_length()-1;nc=c+C[i]
            if nc<=budget:
                nxt=(front|A[i])&~(m|bit|forbid)
                visit(m|bit,nc,nxt,forbid)
            forbid|=bit
    visit(parent,0,int(g.available(parent)),0)
    return out,stats
