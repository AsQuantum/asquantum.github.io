"""Regression for read-only workers, batched writer and exact per-route results."""
import sqlite3,pickle,tempfile,time,concurrent.futures as cf,multiprocessing as mp,json,zlib
from pathlib import Path
from contextlib import closing
import numpy as np
import graph_search_ranked_v5 as g
from production_cache_v8 import Production,key,arr
import worker_v10_fast as old
import worker_v11 as new
def main():
    root=Path(__file__).parent
    with closing(sqlite3.connect((root/"search-v9.sqlite").resolve().as_uri()+"?mode=ro",uri=True,timeout=10)) as db:
        best=pickle.loads(db.execute("SELECT v FROM meta WHERE k='record'").fetchone()[0])[0]
        tasks=[]
        for kind in (0,3):
            for (data,) in db.execute("select data from work where kind=? order by p,id limit 100",(kind,)):
                x=pickle.loads(data);lim=best-x.t-(0 if kind==3 else 3.)
                if lim>0:tasks.append((kind==3,x,lim,True))
    # Explicit equivalent normal state with different dust modifier, and extension.
    tasks.extend([(False,g.State(0,0.,0.,0,0.,()),300.,True),(False,g.State(1<<29,0.,0.,0,0.,()),290.,True)])
    print("samples",len(tasks),flush=True)
    ctx=mp.get_context("spawn")
    with tempfile.TemporaryDirectory(dir=root) as td:
        ref=str(Path(td)/"ref.sqlite");target=str(Path(td)/"queued.sqlite")
        with cf.ProcessPoolExecutor(max_workers=6,mp_context=ctx,initializer=old.init,initargs=(ref,)) as pool:
            t=time.perf_counter();reference=list(pool.map(old.run,tasks,chunksize=4));print("reference seconds",time.perf_counter()-t,flush=True)
        prod=Production(target);prod.close()
        groups={}
        for i,(ch,x,lim,jump) in enumerate(tasks):
            k=key(x,ch,jump);groups.setdefault(k,[]).append(i)
        work=[max(ids,key=lambda i:tasks[i][2]) for ids in groups.values()]
        outputs={}
        with cf.ProcessPoolExecutor(max_workers=1,mp_context=ctx,initializer=new.init_writer,initargs=(target,)) as writer,cf.ProcessPoolExecutor(max_workers=6,mp_context=ctx,initializer=new.init_reader,initargs=(target,)) as readers:
            t=time.perf_counter();items=[];writes=[]
            futs={readers.submit(new.calculate,tasks[i]):i for i in work}
            for f in cf.as_completed(futs):
                packet=f.result();tr=new.decode(packet);aliases=[];requests=[]
                for i in groups[packet[0]]:
                    ch,x,lim,jump=tasks[i];result,a,r=new.consumer(packet,tr,x,lim,ch,jump)
                    outputs[i]=result;aliases.append(a)
                    if r:requests.append(r)
                items.append(new.writer_item(packet,aliases,requests))
                if len(items)>=32:writes.append(writer.submit(new.commit_batch,items));items=[]
            if items:writes.append(writer.submit(new.commit_batch,items))
            assert all(a for f in writes for a in f.result())
            print("queued seconds",time.perf_counter()-t,"physics",len(work),"merge",len(tasks)-len(work),"batches",len(writes),flush=True)
            for i,((ch,x,lim,jump),(expected,delta)) in enumerate(zip(tasks,reference)):
                actual=outputs[i]
                if ch:assert actual==expected,(i,actual,expected)
                else:assert np.array_equal(actual,np.frombuffer(zlib.decompress(expected),dtype=np.float64).reshape(-1,8)),i
            x=tasks[-2][1]
            p=readers.submit(new.calculate,(False,x,400.,True)).result()
            a,b,c=new.consumer(p,new.decode(p),x,400.,False,True)
            assert writer.submit(new.commit_batch,[new.writer_item(p,[b],[])]).result()==[True]
            p2=readers.submit(new.calculate,(False,x,300.,True)).result()
            assert np.array_equal(new.decode(p2),outputs[len(tasks)-2])
            # Duplicate result commit is idempotent.
            assert writer.submit(new.commit_batch,[new.writer_item(p,[b],[])]).result()==[True]
        with closing(sqlite3.connect(target)) as d:
            assert d.execute("pragma quick_check").fetchone()[0]=="ok"
            print("PASS exact outputs, coalescing, continuation, idempotent writer, integrity",flush=True)
if __name__=="__main__":main()
