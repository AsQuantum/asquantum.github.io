"""Conditional anchor ownership partition. Exact node-weighted two-terminal Steiner bounds."""
import heapq
from functools import lru_cache
from conditional_fused_v30_trial import C,parent_paths,INDEX,signature
import graph_search_ranked_v5 as g
INF=10**9
@lru_cache(maxsize=60000)
def costs(parent,anchor):
    w=tuple(0 if parent>>i&1 else int(C[i]) for i in range(37))
    def closure(d,forbidden=-1):
        d=list(d);q=[(v,i) for i,v in enumerate(d) if v<INF and i!=forbidden]
        heapq.heapify(q)
        if forbidden>=0:d[forbidden]=INF
        while q:
            c,i=heapq.heappop(q)
            if c!=d[i]:continue
            f=g.A[i]
            while f:
                b=f&-f;f-=b;j=b.bit_length()-1
                if j==forbidden:continue
                nc=c+w[j]
                if nc<d[j]:d[j]=nc;heapq.heappush(q,(nc,j))
        return tuple(d)
    root=[INF]*37
    if parent:
        for i in range(37):
            if parent>>i&1:root[i]=0
    else:root[0]=w[0]
    no=closure(root,anchor)
    a=[INF]*37;a[anchor]=w[anchor]
    da=closure(a);dr=closure(root)
    yes=closure([max(0,dr[i]+da[i]-w[i]) if dr[i]<INF and da[i]<INF else INF for i in range(37)])
    return no,yes,dr[anchor]
@lru_cache(maxsize=100000)
def partition_anchor(parent,paid,B,parts):
    from spend_partition_8441_v39 import partition
    cap=max(0,int(B-paid));paths=parent_paths(parent)
    # Prefer whichever strong multiplier is reachable but not already owned.
    # The choice only affects tightness, not admissibility.
    anchors=[i for i in (19,17,32,28,29,30,20,21,15,24,0,12,14,22,23,25,26) if not parent>>i&1 and paths[i]<=cap]
    if not anchors:return partition(parent,paid,B,parts)
    # Split on a reachable, relatively expensive anchor to avoid granting
    # both it and competing expensive paths for free in the same envelope.
    anchor=max(anchors,key=lambda i:(paths[i]/max(1,cap),-anchors.index(i)*.025))
    if anchor==0:return partition(parent,paid,B,parts)
    no,yes,minimum=costs(parent,anchor)
    cuts=sorted(set([0,cap+1]+[(cap+1)*i//parts for i in range(1,parts)]))
    out=[]
    for low,end in zip(cuts,cuts[1:]):
        hi=end-1
        for d,least in ((no,0),(yes,minimum)):
            if least>hi:continue
            m=sum(1<<i for i,v in enumerate(d) if v<=hi)
            out.append((m,float(paid+max(low,least)),INDEX[signature(m)]))
    return tuple(dict.fromkeys(out))
