"""Deterministic old/new comparison on a real, isolated search frontier."""
import sqlite3,pickle,types,time
from pathlib import Path
from contextlib import closing
import graph_search_v18_exact as old
import graph_search_v19_exact as new
def main():
    files=['v19-reg-old.sqlite','v19-reg-new.sqlite']
    summaries=[]
    for path,mod in zip(files,(old,new)):
        assert not Path(path).exists()
        with closing(sqlite3.connect('v19-integration.sqlite')) as a,closing(sqlite3.connect(path)) as b:a.backup(b)
        a=types.SimpleNamespace(seconds=0,workers=4,entry_mode='current',manual_challenge=False,no_jump=False,max_rounds=0,batch=32,cache_size=128,db=path,cache_db='v19-reg-cache.sqlite',watermark=2048,write_batch=32)
        with closing(sqlite3.connect(path)) as d:
            s=mod.Search(a,d);s.ready_lb=True
            initial=d.execute("SELECT cur FROM work WHERE kind=1 ORDER BY lb,id LIMIT 12").fetchall()
            gids=[pickle.loads(v[0]) for v in initial]
            t=time.perf_counter()
            for _ in range(4):
                for gid in gids:
                    row=d.execute("SELECT id,p,kind,data,cur FROM work WHERE kind=1 AND cur=?",(pickle.dumps(gid,protocol=5),)).fetchone()
                    if row is None:continue
                    ident,p,kind,data,raw=row
                    x=pickle.loads(data)
                    s.remove(ident);s.expand(x,p,kind,gid)
            s.checkpoint();elapsed=time.perf_counter()-t
            s.prod.close()
            assert d.execute('pragma quick_check').fetchone()[0]=='ok'
            vals=[]
            for table,cols,order in (
                ('seen','k,t','k'),
                ('work','p,kind,data,cur,lb','kind,data,cur'),
                ('rr_events','gid,i,last,done','gid,i'),
                ('rr_groups','id,parent,phase,maxbudget,lap,pos,endpos,epoch','id'),
                ('v18_sets','cid,mask,c,n,score,purchase,nextcost','cid,mask'),
                ('v18_links','gid,cid','gid'),
                ('v15_group_bounds','gid,lb','gid')):
                vals.append(d.execute(f'SELECT {cols} FROM {table} ORDER BY {order}').fetchall())
            summaries.append(vals)
            print(mod.__name__,elapsed,'work',len(vals[1]),'seen',len(vals[0]),'shared sets',len(vals[4]),'hot dedup',s.stats.get("V19内存去重",0),'cached bounds',s.stats.get("V19下界数组复用",0),flush=True)
    for i,(a,b) in enumerate(zip(*summaries)):
        assert a==b,(i,len(a),len(b),next(((x,y) for x,y in zip(a,b) if x!=y),None))
    print("PASS exact same frontier, cursor, catalog, state and bounds",flush=True)
if __name__=='__main__':main()
