"""Canonical connected purchase-set enumeration with exclusion frontier.
Output exactly once, O(N) recursion depth, no global visited dictionary.
The root may be an already-connected purchased mask.
"""
import graph_search_ranked_v5 as g
C=tuple(map(int,g.C));A=tuple(map(int,g.A));ALL=(1<<len(C))-1

def subsets(parent,budget,allowed=ALL):
    def walk(mask,c,front,forbidden):
        yield mask,c
        while front:
            bit=front&-front;front^=bit;i=bit.bit_length()-1
            nc=c+C[i]
            if nc<=budget:
                # All candidates preceding bit at this level were excluded.
                # Once a vertex is excluded, it cannot re-enter via an edge.
                nxt=(front|A[i])&allowed&~(mask|bit|forbidden)
                yield from walk(mask|bit,nc,nxt,forbidden)
            forbidden|=bit
    yield from walk(parent,0,g.available(parent)&allowed&~parent,0)

def count(parent,budget,allowed=ALL,cap=1000000):
    n=edges=0
    def walk(mask,c,front,forbidden):
        nonlocal n,edges
        n+=1
        while front and n<cap:
            bit=front&-front;front^=bit;i=bit.bit_length()-1
            nc=c+C[i]
            if nc<=budget:
                edges+=1
                nxt=(front|A[i])&allowed&~(mask|bit|forbidden)
                walk(mask|bit,nc,nxt,forbidden)
            forbidden|=bit
    walk(parent,0,g.available(parent)&allowed&~parent,0)
    return n,edges,n<cap
