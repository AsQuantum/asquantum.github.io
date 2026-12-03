"""Read-only inspection of locally generated V8 production cache."""
import argparse,sqlite3,pickle,json,csv,sys
from pathlib import Path
import numpy as np
from production_cache_v8 import arr
from graph_search_ranked_v5 import names,dust_key,full
from solve_event_v5 import adjust_trace
p=argparse.ArgumentParser()
p.add_argument("--db",default="production-cache-v8.sqlite")
p.add_argument("--id",help="prefix of alias ID from the list")
p.add_argument("--limit",type=int,default=15)
p.add_argument("--export",help="optional CSV of stored trajectory")
a=p.parse_args()
db=sqlite3.connect(Path(a.db).resolve().as_uri()+"?mode=ro",uri=True)
for table in ("curves","segments","landmarks","aliases"):
 print(table,db.execute("SELECT count(*) FROM "+table).fetchone()[0])
if not a.id:
 for aid,desc in db.execute("SELECT hex(a),descriptor FROM aliases LIMIT ?",(a.limit,)):
  _,ch,jump,m,s,e,r,start,u=pickle.loads(desc)
  print(aid[:16],"挑战" if ch else "普通","余额",s,"累计",e,"坍缩",r,"节点",",".join(n for i,n in enumerate(names) if m>>i&1))
else:
 rows=db.execute("SELECT k,descriptor FROM aliases WHERE hex(a) LIKE ?",(a.id.upper()+"%",)).fetchall()
 if len(rows)!=1:raise SystemExit("需要唯一的ID前缀")
 k,d=rows[0];_,ch,jump,m,s,e,r,start,u=pickle.loads(d)
 old=db.execute("SELECT descriptor,steps,terminal FROM curves WHERE k=?",(k,)).fetchone()
 canonical=pickle.loads(old[0])
 pieces=[arr(v[0],18) for v in db.execute("SELECT data FROM segments WHERE k=? ORDER BY begin",(k,))]
 t=np.concatenate(pieces) if pieces else np.empty((0,18))
 if len(t) and (ch or not full(m,8,14)) and (dust_key(m,r)!=dust_key(canonical[3],canonical[6]) or e!=canonical[5]):t=adjust_trace(t,m,r,e)
 print("星尘余额",s,"累计",e,"坍缩",r,"轨迹步数",old[1],"终止",bool(old[2]))
 for exp,sec,H in db.execute("SELECT exponent,seconds,energy FROM landmarks WHERE k=? ORDER BY exponent",(k,)):
  print("1e"+str(exp),f"{sec:.6f}s",f"峰值{H:.6g}")
 if a.export:
  cols=["time_real_s","collapse_dust","peak_energy","dust_balance","earned_dust","energy","precursor","upgrade_mask","well_level"]+["orbit_"+str(i)+"_purchases" for i in range(8)]+["purchase_step_start_real_s"]
  with open(a.export,"w",newline="",encoding="utf-8-sig") as f:
   w=csv.writer(f);w.writerow(cols);w.writerows(t)
  print("已导出",a.export)
db.close()
