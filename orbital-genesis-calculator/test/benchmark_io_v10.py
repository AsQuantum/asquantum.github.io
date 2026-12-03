import sqlite3,pickle,tempfile,time,concurrent.futures as cf,multiprocessing as mp,math,json
from pathlib import Path
import worker_v9 as old,worker_v10_fast as new
import numpy as np
from contextlib import closing
from production_cache_v8 import arr,key
import graph_search_ranked_v5 as g
def batch(task,mod):
    return mod.run(task)
def main():
    root=Path(__file__).parent
    db=sqlite3.connect((root/"search-v9.sqlite").resolve().as_uri()+"?mode=ro",uri=True,timeout=10)
    best=json.loads((root/"best-route-v10.json").read_text(encoding="utf-8"))["best"][0]
    tasks=[]
    for kind in (0,3):
        for (b,) in db.execute("select data from work where kind=? order by p,id limit 100",(kind,)):
            x=pickle.loads(b);lim=best-x.t-(0 if kind==3 else 3.)
            if lim>0:tasks.append((int(kind==3),x,lim,True))
    db.close()
    print("SAMPLE",len(tasks),flush=True)
    with tempfile.TemporaryDirectory(dir=root) as td:
        results=[]
        for i,mod in enumerate((old,new)):
            p=str(Path(td)/f"{i}.sqlite")
            with cf.ProcessPoolExecutor(max_workers=6,mp_context=mp.get_context("spawn"),initializer=mod.init,initargs=(p,)) as pool:
                t=time.perf_counter();a=list(pool.map(mod.run,tasks,chunksize=4));elapsed=time.perf_counter()-t
                t=time.perf_counter();b=list(pool.map(mod.run,tasks,chunksize=4));hot=time.perf_counter()-t
                print(mod.__name__,"cold incl startup",elapsed,"warm cache",hot,flush=True)
                results.append((a,b))
            with closing(sqlite3.connect(p)) as d:
                print("integrity",d.execute("pragma quick_check").fetchone(),[(k,d.execute("select count(*) from "+k).fetchone()[0]) for k in ("curves","segments","landmarks","aliases","challenge_requests")],flush=True)
        for a,b in zip(results[0],results[1]):
            for x,y in zip(a,b):assert x[0]==y[0],(x[0],y[0])
        with closing(sqlite3.connect(str(Path(td)/"0.sqlite"))) as d:
            d.execute("attach database ? as other",(str(Path(td)/"1.sqlite"),))
            for table,cols in (("curves","k,steps,terminal"),("landmarks","*"),("aliases","*"),("challenge_requests","*")):
                for a,b in (("main","other"),("other","main")):
                    assert not d.execute(f"select {cols} from {a}.{table} except select {cols} from {b}.{table} limit 1").fetchone(),table
            for k,l,r,ld,rd in d.execute("select a.k,a.state,b.state,a.descriptor,b.descriptor from main.curves a join other.curves b on a.k=b.k"):
                la,ra=arr(l,44).ravel(),arr(r,44).ravel()
                sig,ch,j,m,S,e,n,start,u=pickle.loads(ld)
                sig2,ch2,j2,m2,S2,e2,n2,start2,u2=pickle.loads(rd)
                assert key(g.State(m,S,e,n,0.,(),start,u),ch,j)==key(g.State(m2,S2,e2,n2,0.,(),start2,u2),ch2,j2)==k
                if ch or not g.full(m,8,14):
                    la=la.copy();ra=ra.copy();la[4]=ra[4]=0.
                assert np.array_equal(la,ra),k
            for (k,) in d.execute("select k from main.curves"):
                la,ra=(np.concatenate([arr(row[0],18) for row in d.execute(f"select data from {schema}.segments where k=? order by begin",(k,))]) for schema in ("main","other"))
                dsc=pickle.loads(d.execute("select descriptor from main.curves where k=?",(k,)).fetchone()[0])
                if dsc[1] or not g.full(dsc[3],8,14):
                    la[:,[1,4]]=0.;ra[:,[1,4]]=0.
                assert np.array_equal(la,ra),(k,la.shape,ra.shape)
        print("PASS identical worker results, normalized trajectory/cache state, landmarks, aliases and challenge requests",flush=True)
if __name__=="__main__":main()
