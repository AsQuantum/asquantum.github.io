"""V48 experiment: two-anchor conditional Steiner partition (no official DB writes)."""
import heapq
from functools import lru_cache
from conditional_fused_v30_trial import C,parent_paths,INDEX,signature
from anchor_partition_8441_v40 import partition_anchor
import graph_search_ranked_v5 as g
INF=10**9
PREF=(19,17,32,28,29,30,20,21,15,24,12,14,22,23,25,26,1,2,4,5,6,13,31,33,34)
@lru_cache(maxsize=30000)
def joint_costs(parent,yes,no):
    """Vertex-weighted Steiner tree from the contracted existing mask,
    containing all yes anchors and an additional queried vertex."""
    w=tuple(0 if parent>>i&1 else int(C[i]) for i in range(37))
    denied=sum(1<<i for i in no)
    adj=tuple(tuple(j for j in range(37) if g.A[i]>>j&1 and not denied>>j&1) for i in range(37))
    valid=tuple(i for i in range(37) if not denied>>i&1)
    if denied&parent or (not parent and denied&1):return (INF,)*37
    def close(d):
        q=[(d[i],i) for i in valid if d[i]<INF];heapq.heapify(q)
        while q:
            v,i=heapq.heappop(q)
            if v!=d[i]:continue
            for j in adj[i]:
                nv=v+w[j]
                if nv<d[j]:d[j]=nv;heapq.heappush(q,(nv,j))
        return d
    root=[INF]*37
    if parent:
        for i in valid:
            if parent>>i&1:root[i]=0
    else:root[0]=w[0]
    dp=[None]*(1<<(1+len(yes)))
    for s in range(1,len(dp)):
        if s==1:d=root.copy()
        elif not s&(s-1):
            v=yes[s.bit_length()-2];d=[INF]*37;d[v]=w[v]
        else:
            d=[INF]*37;a=(s-1)&s
            while a:
                b=s^a
                if a<b:
                    for v in valid:
                        d[v]=min(d[v],dp[a][v]+dp[b][v]-w[v])
                a=(a-1)&s
        dp[s]=close(d)
    return tuple(dp[-1])
@lru_cache(maxsize=30000)
def partition_pair(parent,paid,B,parts):
    cap=max(0,int(B-paid));paths=parent_paths(parent)
    cand=[i for i in PREF if not parent>>i&1 and paths[i]<=cap]
    if len(cand)<2:return partition_anchor(parent,paid,B,parts)
    cand.sort(key=lambda i:paths[i]/max(1,cap)-PREF.index(i)*.025,reverse=True)
    chosen=tuple(sorted(cand[:2]))
    cuts=sorted(set([0,cap+1]+[(cap+1)*i//parts for i in range(1,parts)]))
    out=[]
    for flags in range(4):
        yes=tuple(i for k,i in enumerate(chosen) if flags>>k&1)
        no=tuple(i for k,i in enumerate(chosen) if not flags>>k&1)
        d=joint_costs(parent,yes,no)
        least=min(d)
        for low,end in zip(cuts,cuts[1:]):
            hi=end-1
            if least>hi:continue
            m=sum(1<<i for i,v in enumerate(d) if v<=hi)
            out.append((m,float(paid+max(low,least)),INDEX[signature(m)]))
    return tuple(dict.fromkeys(out))
