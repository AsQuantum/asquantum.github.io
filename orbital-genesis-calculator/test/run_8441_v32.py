"""8441 V32 performance overlay; frozen V31 model and checkpoint format."""
import os, sys, math, zlib, collections
from pathlib import Path
from run_8441_perf import ROOT, run
import numpy as np
from numba import njit, prange
from graph_search_v31_exact import Search as Base, native_events, g, pack, spent, EPS
from bounds_v25 import Bounds
from parallel_bounds_v31_trial import batch as batch24
from conditional_fused_v30_trial import fused_scan, parent_paths, C, INDEX, signature
from conditional_v17 import upper_curve, scan
import scheduler_8441_v32 as scheduler

@njit(parallel=True,cache=True)
def batch17(ms,bs0,st,p,rf,idx,bs,tab,horizon):
    out=np.empty(len(ms),np.float64)
    for i in prange(len(ms)):
        tr=upper_curve(ms[i],bs0[i],horizon,st[i],p[i],rf[i])
        out[i]=scan(tr,bs,tab,idx[i],bs0[i],horizon)
    return out

_verified_native=set()

def many(cond,jobs,parts,roundaware,T):
    # Each input retains its original partition boundaries. Only independent
    # cache misses are combined across states; no cross-state approximation.
    outs=[j[4].copy() for j in jobs]
    bs=cond.relax.b; pending={}; placements=[]
    for n,(parent,rounds,e,base,existing) in enumerate(jobs):
        out=outs[n]
        if not len(e) or not np.any(out<T):continue
        paid=spent(parent);r=min(40,rounds);st=signature(parent)
        for ids in np.array_split(np.arange(len(e)),min(parts,len(e))):
            if not np.any(out[ids]<T):continue
            j=min(len(bs)-1,int(np.searchsorted(bs,max(paid,float(np.max(e[ids])))+1e-7)))
            key=(parent,r,j,st,False) if roundaware else (parent,r,j)
            if j==len(bs)-1:v=0.
            elif key in cond.cache:cond.hits+=1;v=cond.cache[key]
            else:
                if key not in pending:
                    m=sum(1<<i for i,c in enumerate(parent_paths(parent)) if c<=bs[j]-paid)
                    # V17 upper_curve accepts the real parent, not its signature.
                    pending[key]=(m,float(bs[j]),st if roundaware else parent,float(paid),min(5.,1+r/10.),min(40,r+1),INDEX[signature(m)])
                    cond.calls+=1
                else:cond.hits+=1
                placements.append((n,ids,key));continue
            out[ids]=np.maximum(out[ids],base[ids]+v)
    if pending:
        vals=list(pending.values())
        cols=[np.array(c,dtype=np.int64 if i in (0,2,5,6) else np.float64) for i,c in enumerate(zip(*vals))]
        m,b,st,p,f,rr,idx=cols
        if roundaware:
            if len(vals)>1 and cond.horizon==650:res=batch24(*cols,bs,cond.relax.lb)
            else:res=[fused_scan(a,b0,cond.horizon,s,p0,f0,bs,cond.relax.lb[:,:,r],i) for a,b0,s,p0,f0,r,i in vals]
        else:
            if len(vals)>1:res=batch17(m,b,st,p,f,idx,bs,cond.relax.lb,cond.horizon)
            else:
                a,b0,s,p0,f0,r,i=vals[0]
                res=[scan(upper_curve(a,b0,cond.horizon,s,p0,f0),bs,cond.relax.lb,i,b0,cond.horizon)]
        if os.getenv("SOLVER_VERIFY_BATCH","0")=="1" and len(vals)>1 and roundaware not in _verified_native:
            scalar=[]
            for a,b0,s,p0,f0,r,i in vals[:16]:
                if roundaware:scalar.append(fused_scan(a,b0,cond.horizon,s,p0,f0,bs,cond.relax.lb[:,:,r],i))
                else:scalar.append(scan(upper_curve(a,b0,cond.horizon,s,p0,f0),bs,cond.relax.lb,i,b0,cond.horizon))
            np.testing.assert_array_equal(np.asarray(res)[:len(scalar)],scalar)
            _verified_native.add(roundaware)
            print("V32 native/scalar exact equality:", "V24" if roundaware else "V17",len(scalar),"independent keys",flush=True)
        values=dict(zip(pending,res))
        for k,v in values.items():
            if len(cond.cache)>=150000:cond.cache.clear()
            cond.cache[k]=v
        for n,ids,key in placements:
            outs[n][ids]=np.maximum(outs[n][ids],jobs[n][3][ids]+values[key])
    return outs

class BatchBounds(Bounds):
    def events_many(self,requests):
        s=self.s;T=s.best; jobs=[]
        for x,rows in requests:
            a=np.asarray(rows,dtype=float);paid=spent(x.m)
            e=np.maximum(a[:,4],a[:,0]+paid)
            base=x.t+s.finish_floor(x.m)+1+a[:,1]-EPS
            i=np.minimum(len(self.b)-1,np.searchsorted(self.b,np.maximum(0.,e)+1e-7))
            v=self.table[i,INDEX[signature(x.m)],min(40,x.r+1)]
            if not self.aligned:v=np.maximum(v,np.maximum(s.relax.values(e),s.relax2.values(e,x.m)))
            jobs.append((x.m,x.r+1,e,base,base+v))
        self.calls+=len(jobs)
        self.old_skips+=int(sum(not np.any(j[4]<T) for j in jobs))
        first=many(s.conditional23,jobs,4,True,T)
        self.old_skips+=int(sum(np.any(j[4]<T) and not np.any(o<T) for j,o in zip(jobs,first)))
        before=s.conditional.calls;hits=s.conditional.hits
        second=many(s.conditional,[(*j[:4],o) for j,o in zip(jobs,first)],4,False,T)
        s.stats["V17条件包络"]+=s.conditional.calls-before
        s.stats["V17包络复用"]+=s.conditional.hits-hits
        ids=[n for n,o in enumerate(second) if len(o) and T-10.<=float(np.min(o))<T]
        self.refinements+=len(ids)
        tighter=many(s.conditional23,[(*jobs[n][:4],second[n]) for n in ids],8,True,T)
        for n,o in zip(ids,tighter):
            self.extra_pruned+=int(np.count_nonzero((second[n]<T)&(o>=T)))
            second[n]=o
        return second

class Search(Base):
    def __init__(self,a,db):
        self.memo_single=collections.OrderedDict()
        self.prefetched={};self.verified_batches=0
        super().__init__(a,db)
        # Preserve initialized DP table, counters and checkpoint semantics.
        self.engine25.__class__=BatchBounds
        for k in ("V32 batched states","V32 reused group arrays","V32 singleton hits","V32 removed duplicate bounds","V32 prefetched fallback"):
            self.stats.setdefault(k,0)
    def _remember_bounds(self,gid,arr):
        key=(gid,len(arr))
        old=self.bounds_hot.pop(key,None)
        if old is not None:self.bounds_bytes-=old.nbytes
        self.bounds_hot[key]=arr;self.bounds_bytes+=arr.nbytes
        while self.bounds_bytes>64*1024*1024 or len(self.bounds_hot)>16000:
            _,a=self.bounds_hot.popitem(last=False);self.bounds_bytes-=a.nbytes
    def put(self,p,kind,x,cur=None):
        if getattr(self,"ready_lb",False) and kind==1:
            if not self.db.execute("SELECT 1 FROM v15_group_bounds WHERE gid=?",(cur,)).fetchone():
                b=self.event_bounds(x,self.read_events(cur))
                self.db.execute("INSERT INTO v15_group_bounds VALUES(?,?)",(cur,float(np.min(b))))
                self._remember_bounds(cur,b)
                self.stats["V32 removed duplicate bounds"]=self.stats.get("V32 removed duplicate bounds",0)+1
        return super().put(p,kind,x,cur)
    def event_bounds(self,x,rows):
        if len(rows)!=1 or not getattr(self,"ready_lb",False):return super().event_bounds(x,rows)
        key=(x.m,x.r,x.t,tuple(map(float,rows[0])),self.best,self.inherited27)
        v=self.memo_single.get(key)
        if v is not None:
            self.memo_single.move_to_end(key);self.stats["V32 singleton hits"]+=1
            return np.array([v],dtype=float)
        v=super().event_bounds(x,rows)
        self.memo_single[key]=float(v[0])
        if len(self.memo_single)>65536:self.memo_single.popitem(last=False)
        return v
    def _events(self,x,tr):
        return native_events(tr,x.t,self.best,g.full(x.m,8,14),bool(x.m&(1<<13)),-1.,self.finish_floor(x.m))
    def prepare_normal_batch(self,items):
        self.prefetched.clear()
        if os.getenv("SOLVER_BATCH_BOUNDS","1")=="0":return
        requests=[];xs=[]
        for x,tr in items:
            if self.max_rounds and x.r>=self.max_rounds:continue
            a=self._events(x,tr)
            if len(a):requests.append((x,a));xs.append(x)
        if not requests:return
        # At most 16 states per call to bound memory/latency.
        for lo in range(0,len(requests),16):
            part=requests[lo:lo+16]
            bounds=self.engine25.events_many(part)
            if os.getenv("SOLVER_VERIFY_BATCH","0")=="1" and self.verified_batches<5:
                for (x,a),b in zip(part,bounds):
                    reference=self.engine25.events(x,a,spent(x.m),self.finish_floor(x.m),EPS)
                    np.testing.assert_array_equal(b,reference)
                    self.verified_batches+=1
                print("V32 exact batch equality:",self.verified_batches,"states",flush=True)
            for (x,a),b in zip(part,bounds):
                self.prefetched[id(x)]=(self.best,a,b)
            self.stats["V32 batched states"]+=len(part)
    def apply_normal(self,x,p,tr):
        self.stats["状态"]+=1;self.stats["实测评分"]+=1
        self.terminal_options(x,tr)
        if self.max_rounds and x.r>=self.max_rounds:return
        pref=self.prefetched.pop(id(x),None)
        if pref is not None and pref[0]==self.best:
            _,collapse,bounds=pref
            if self.inherited27:bounds=np.maximum(bounds,self.inherited27)
        else:
            if pref is not None:self.stats["V32 prefetched fallback"]+=1
            collapse=self._events(x,tr)
            if not len(collapse):self.stats["无坍缩剪枝"]+=1;return
            bounds=self.event_bounds(x,collapse)
        good=bounds<self.best;kept=collapse[good];cert=bounds[good]
        self.stats["松弛奖励剪枝"]+=len(collapse)-len(kept)
        if not len(kept):self.stats["无后续路径"]+=1;return
        # Every retained event already has an admissible certificate. Keep
        # it rather than computing again after filtering. Individual events
        # still undergo the original exact-budget refinement on expansion.
        self._make_certified_group(x,kept,cert)
    def _make_certified_group(self,x,arr,bounds):
        phase=0 if x.r<2 else 1
        remain=sum(g.C[j] for j in range(37) if not x.m>>j&1)
        mx=min(remain,math.floor(float(np.max(arr[:,0]))))
        arr=np.asarray(arr,dtype="<f8")
        blob=zlib.compress(arr.tobytes(),1)
        epoch=self.db.execute("SELECT COALESCE(MAX(id),0) FROM learned").fetchone()[0]
        gid=self.db.execute("INSERT INTO rr_groups(parent,phase,maxbudget,endpos,events,epoch) VALUES(?,?,?,?,?,?)",(x.m,phase,mx,len(arr),blob,epoch)).lastrowid
        self.cache_events(gid,arr)
        self.db.execute("INSERT INTO rr_sets(gid,mask,c,n,score,purchase,eligible) VALUES(?,?,0,0,0,?,?)",(gid,x.m,pack(()),self.eligible(x.m,1)))
        self.db.execute("INSERT INTO v15_group_bounds VALUES(?,?)",(gid,float(np.min(bounds))))
        self._remember_bounds(gid,bounds)
        self.stats["缓存组合"]+=1;self.stats["奖励事件"]+=len(arr)
        self.stats["V32 reused group arrays"]+=1;self.stats["V32 removed duplicate bounds"]+=2
        self.put(float(np.min(bounds)),1,x,gid)
    def select_work(self,kind,oldest,blocked):
        if not self.frontier25.finished:return super().select_work(kind,oldest,blocked)
        order="id" if oldest else "p,id"
        # Stream only IDs until the first unblocked candidate; avoid building
        # len(blocked)+1 Python tuples on every dispatch.
        cursor=self.db.execute(f"SELECT id FROM work WHERE kind=? ORDER BY {order}",(kind,))
        try:ident=next((r[0] for r in cursor if r[0] not in blocked),None)
        finally:cursor.close()
        if ident is None:return None
        return self.db.execute("SELECT id,p,kind,data,cur FROM work WHERE id=?",(ident,)).fetchone()
    def run_queue(self):
        self.migrate();self.root_prepass();scheduler.run(self)

if __name__=="__main__":
    run(base=Search,scheduler_module=scheduler,version=32)
