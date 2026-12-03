import sqlite3,time,random,pickle
import graph_search_ranked_v5 as g
from shared_catalog_v18 import Catalog
# Match production score: at epoch 0 all multi-node sets score zero.
from graph_search_v8 import score
def scorer(p,m,c,phase,epoch):
    return score(p,m,c,phase) if c and (m&~p).bit_count()==1 else 0.
def rank(p,m,c,o,ph):return (scorer(p,m,c,ph,0),len(o),c,m)
def complete(cat,cid,p,ph,b):
    while cat.grow(cid,p,ph,0,b,64):pass
def main():
    rng=random.Random(18);db=sqlite3.connect(':memory:');cat=Catalog(db,scorer)
    checks=0
    for p in (0,1,32769,541097985,541163523):
        for ph in (0,1):
            cid=cat.get(p,ph,0)
            for b in (9,30,15,60,25,100,80):
                complete(cat,cid,p,ph,b)
                ref=sorted((rank(p,m,c,o,ph) for m,c,o in g.combinations(p,b)),reverse=True)
                got=[];last=None
                while True:
                    row=cat.rank(cid,b,last)
                    if row is None:break
                    last=tuple(row[:4]);got.append(last)
                    m,c=g.valid_order(p,pickle.loads(row[4]))
                    assert (m,c)==(row[3],row[2])
                assert got==ref,(p,b,ph,len(got),len(ref))
                # Original rank cursors must produce the exact same suffix.
                if got:
                    j=rng.randrange(len(got));r=cat.rank(cid,b,got[j])
                    assert (tuple(r[:4]) if r else None)==(got[j+1] if j+1<len(got) else None)
                checks+=len(got)
    print('PASS',checks,'ranked results incl old cursors and changing budgets',flush=True)
    # Repeat same parent using budget sequence as many reward groups do.
    p=541097985;ph=1;bs=[rng.randint(20,100) for _ in range(40)]
    t=time.perf_counter();oldrows=0
    for b in bs:
        ref=list(g.combinations(p,b));oldrows+=len(ref)
    old=time.perf_counter()-t
    db=sqlite3.connect(':memory:');cat=Catalog(db,scorer);t=time.perf_counter()
    for b in bs:
        cid=cat.get(p,ph,0);complete(cat,cid,p,ph,b)
    new=time.perf_counter()-t
    n=db.execute('select count(*) from v18_sets').fetchone()[0]
    print('catalog rows',oldrows,'->',n,'reduction',1-n/oldrows,'reference enum seconds',old,'shared sqlite seconds',new,'reuse',cat.reuse,flush=True)
if __name__=='__main__':main()
