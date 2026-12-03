"""Experimental subset-tree bound, independent of live solver databases."""
import heapq,math,time
from functools import lru_cache
import numpy as np
from relaxation_v17 import Relaxation,INDEX,signature,TOTAL
from relaxation_v16 import upper_curve
from conditional_v17 import scan
import graph_search_ranked_v5 as g
C=tuple(map(int,g.C))
ALL=g.ALL
@lru_cache(maxsize=250000)
def cost(m):return sum(C[i] for i in range(37) if m>>i&1)
@lru_cache(maxsize=200000)
def reachable(m,excluded,budget):
    d=[10**9]*37;q=[]
    for i in range(37):
        if m>>i&1:d[i]=0;q.append((0,i))
    if not q and not excluded&1:d[0]=C[0];q=[(C[0],0)]
    heapq.heapify(q);out=m
    while q:
        c,i=heapq.heappop(q)
        if c!=d[i] or c>budget:continue
        out|=1<<i
        f=g.A[i]&~excluded
        while f:
            bit=f&-f;f-=bit;j=bit.bit_length()-1
            nd=c+(0 if m>>j&1 else C[j])
            if nd<d[j] and nd<=budget:d[j]=nd;heapq.heappush(q,(nd,j))
    return out
class Bound:
    def __init__(self):
        self.r=Relaxation(650);self.cache={};self.calls=0;self.hits=0
    def value(self,m,excluded,parent,rounds,B,available):
        # B is rounded upward only for total earned, not the exact cash
        # available to buy additional nodes. Spend lower bound is committed.
        j=min(len(self.r.b)-1,int(np.searchsorted(self.r.b,B+1e-7)))
        b=float(self.r.b[j])
        if b>=TOTAL:return 0.
        union=reachable(m,excluded,available)
        paid=cost(m);start=signature(parent);r=min(rounds,40)
        key=(union,paid,start,r,j)
        if key in self.cache:self.hits+=1;return self.cache[key]
        self.calls+=1
        tr=upper_curve(union,b,650,start,paid,min(5.,1+r/10.))
        ans=scan(tr,self.r.b,self.r.lb,INDEX[signature(union)],b,650)
        if len(self.cache)>=200000:self.cache.clear()
        self.cache[key]=ans
        return ans
    def enumerate(self,parent,budget,B,rounds,limit,maxdepth=5):
        cuts=0;visited=0;results=[];calls0=self.calls
        def walk(m,f,excluded,c,o,depth):
            nonlocal cuts,visited
            visited+=1
            # Test every shallow split, including exclusions. Deep nodes
            # use the same exact enumeration with no additional bound.
            if depth<=maxdepth and self.value(m,excluded,parent,rounds,B,budget-c)>=limit+1e-6:
                cuts+=1;return
            results.append((m,c,o))
            while f:
                bit=f&-f;f-=bit;i=bit.bit_length()-1
                nc=c+C[i]
                if nc<=budget:
                    nm=m|bit
                    walk(nm,(f|g.A[i])&~(nm|excluded)&ALL,excluded,nc,o+(i,),depth+1)
                excluded|=bit
                # Remaining siblings exclude this node, and form a disjoint
                # subtree; current m was already emitted.
                if f and depth<=maxdepth and self.value(m,excluded,parent,rounds,B,budget-c)>=limit+1e-6:
                    cuts+=1;break
        walk(parent,g.available(parent),0,0,(),0)
        return results,cuts,visited,self.calls-calls0
