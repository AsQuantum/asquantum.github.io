"""Single-writer scheduler extracted from V11; V25 frontier hooks."""
from graph_search_v11 import *
import worker_v11 as w
from collections import deque
import os
def run(self):
    self.prepass();self.fullmap_collapse_prepass()
    ctx=mp.get_context("spawn")
    writer=cf.ProcessPoolExecutor(max_workers=1,mp_context=ctx,initializer=w.init_writer,initargs=(self.cache_path,))
    pool=cf.ProcessPoolExecutor(max_workers=self.args.workers,mp_context=ctx,initializer=w.init_reader,initargs=(self.cache_path,))
    groups={};blocked=set();ready=deque();writing=None
    last_commit=time.monotonic();since_commit=0
    maxgroups=max(16,self.args.workers*8)
    maxattached=max(128,self.args.workers*64)
    batch=self.args.write_batch
    commit_seconds=max(.5,min(3.,float(os.getenv("SOLVER_CHECKPOINT_SECONDS","1.5"))))
    commit_steps=max(128,min(2048,int(os.getenv("SOLVER_CHECKPOINT_STEPS","768"))))
    cap=max(self.args.watermark,int(os.getenv("SOLVER_PROOF_NORMAL_CAP","1000000")))
    proof_priority=os.getenv("SOLVER_PROOF_PRIORITY","0")=="1"
    def take(kind,oldest=False):
        return self.select_work(kind,oldest,blocked)
    def prepare(grp,packet):
        tr=w.decode(packet);results=[];aliases=[];requests=[]
        for item in grp["items"]:
            ident,p,kind,x,cur,lim=item
            result,alias,req=w.consumer(packet,tr,x,lim,kind==3,self.jump)
            results.append((item,result));aliases.append(alias)
            if req is not None:requests.append(req)
        grp["packet"]=packet;grp["trace"]=tr
        grp["results"]=results;grp["delta"]=packet[8]
        grp["write"]=w.writer_item(packet,aliases,requests)
        grp["stage"]="ready";grp["ready_at"]=time.monotonic()
        ready.append(grp)
    def harvest():
        for grp in list(groups.values()):
            if grp["stage"]=="compute" and grp["future"].done():
                prepare(grp,grp["future"].result())
        self.stats["最大写入积压"]=max(self.stats["最大写入积压"],len(ready))
    def flush(force=False):
        nonlocal writing
        if writing is not None or not ready:return
        if not force and len(ready)<batch and time.monotonic()-ready[0]["ready_at"]<.04:return
        grps=[ready.popleft() for _ in range(min(batch,len(ready)))]
        for grp in grps:
            grp["stage"]="write";grp.pop("packet",None);grp.pop("trace",None)
        writing=(writer.submit(w.commit_batch,[grp["write"] for grp in grps]),grps)
        self.stats["写入批次"]+=1
    def release(grp):
        for item in grp["items"]:blocked.discard(item[0])
        for ident in grp["deferred"]:blocked.discard(ident)
        groups.pop(grp["key"],None)
    def collect():
        nonlocal writing,since_commit
        if writing is None or not writing[0].done():return
        f,grps=writing;acks=f.result();writing=None
        # Batch precompute only acknowledged/current work; work rows remain
        # durable until original per-item processing commits.
        candidates=[]
        for grp,ack in zip(grps,acks):
            if not ack:continue
            for (ident,p,kind,x,cur,lim),result in grp["results"]:
                if kind==0 and self.current(x) and x.t+self.finish_floor(x.m)<self.best:
                    cutoff=self.best-x.t-self.finish_floor(x.m)
                    candidates.append((x,result[:np.searchsorted(result[:,0],cutoff+1e-10,side="right")]))
        self.prepare_normal_batch(candidates)
        for grp,ack in zip(grps,acks):
            if not ack:
                self.stats["写入冲突重试"]+=1;release(grp);continue
            self.stats["写入确认"]+=1
            for k,v in zip(("磁盘轨迹命中","轨迹续算","新增生产缓存","竞争续算"),grp["delta"]):self.stats[k]+=v
            for (ident,p,kind,x,cur,lim),result in grp["results"]:
                row_lb=self.db.execute("SELECT lb FROM work WHERE id=?",(ident,)).fetchone()
                self.remove(ident);self.stats["并发完成"]+=1;since_commit+=1
                if kind==0:
                    if self.current(x) and x.t+self.finish_floor(x.m)<self.best:
                        cutoff=self.best-x.t-self.finish_floor(x.m)
                        self.inherited27=float(row_lb[0]) if row_lb else 0.
                        try:self.apply_normal(x,p,result[:np.searchsorted(result[:,0],cutoff+1e-10,side="right")])
                        finally:self.inherited27=0.
                    else:self.stats["过期任务"]+=1
                elif self.terminal_current(x):self.accept(x,cur,result)
                else:self.stats["过期任务"]+=1
            release(grp)
        self.prefetched.clear()
    print(f"搜索启动：{self.args.workers} 个模拟进程，1 个写入进程",flush=True)
    print(f"全局证明优先：普通队列软上限 {cap:,}；提交间隔 {commit_seconds:g}s；组合优先时模拟进程可以空闲",flush=True)
    # Advisory in-memory memo only: the durable queue still holds all
    # unexplored tasks, and an unstrengthened certificate remains safe.
    rekey_checked={}
    rekey_batch=max(1,min(512,int(os.getenv("SOLVER_REKEY_BATCH","128"))))
    next_refine=time.monotonic()+.5
    try:
        while self.pending:
            self.progress()
            collect();harvest();flush()
            # The queue owner is the only writer. Never migrate in-flight
            # jobs or the group temporarily removed by an expansion.
            if time.monotonic()>=next_refine:
                self.refine_frontier(blocked,limit=128,seconds=.075)
                next_refine=time.monotonic()+.5
                if not self.pending:break
            self.tick+=1;since_commit+=1
            # The durable queue, not the normal-job watermark, defines the
            # proof frontier. Do not simulate a state 10+ seconds above it.
            ncalc=sum(grp["stage"]=="compute" for grp in groups.values())
            self._cover61_poll(pool,ncalc)
            full=(len(groups)>=maxgroups or ncalc>=self.args.workers*3 or len(blocked)>=maxattached)
            q=None
            cursor=self.db.execute("SELECT id,p,kind FROM work ORDER BY p,id")
            try:head=next((row for row in cursor if row[0] not in blocked),None)
            finally:cursor.close()
            if head:
                ident,p0,k0=head
                # Safety cap limits disk growth, not in-memory dispatch.
                # Default cap is deliberately much higher than old 2,048.
                if k0==1 and self.counts[0]>=cap and not full:
                    q=take(0)
                if q is None and (not full or k0==1):
                    q=self.db.execute("SELECT id,p,kind,data,cur FROM work WHERE id=?",(ident,)).fetchone()
                if q is None and full:
                    # Work on a nearby group while the lowest normal jobs
                    # finish. Never expand a far-away high-bound branch.
                    alt=take(1)
                    if alt and alt[1]<=p0+.25:q=alt
            if q is None:
                flush(force=True)
                if since_commit and time.monotonic()-last_commit>=commit_seconds:
                    self.checkpoint();last_commit=time.monotonic();since_commit=0
                futures=[grp["future"] for grp in groups.values() if grp["stage"]=="compute"]
                if writing:futures.append(writing[0])
                if futures:
                    cf.wait(futures,timeout=.02,return_when=cf.FIRST_COMPLETED);continue
                if self.pending:raise RuntimeError("pending queue inconsistent")
                break
            ident,p,kind,data,raw=q;x=unpack(data);cur=unpack(raw) if raw else None;self.depth=x.r
            valid=self.terminal_current(x) if kind==3 else self.current(x)
            lim=self.best-x.t-(self.finish_floor(x.m) if kind!=3 else 0.)
            cert=self.db.execute("SELECT lb FROM work WHERE id=?",(ident,)).fetchone()
            if kind==0 and valid and cert and cert[0]<self.best and lim>0 and rekey_checked.get(ident)!=cert[0]:
                records=[(ident,x,float(cert[0]))]
                other=self.db.execute("SELECT id,data,lb FROM work WHERE kind=0 AND p>=? AND p<=? ORDER BY p,id LIMIT ?",(p-1.e-8,p+.5,rekey_batch*4)).fetchall()
                for k,blob,old in other:
                    if k==ident or k in blocked or old>=self.best or rekey_checked.get(k)==old:continue
                    records.append((k,unpack(blob),float(old)))
                    if len(records)>=rekey_batch:break
                refs=self.lower_many([z[1] for z in records])
                updates=[];pruned=[];first_raised=False
                for (k,st,old),bound in zip(records,refs):
                    new=max(old,float(bound))
                    if new>=self.best:
                        pruned.append(k)
                        if k==ident:first_raised=True
                    elif new>old+1.e-8:
                        updates.append((new,new,k))
                        self.stats["V38 lazy rekeys"]+=1
                        self.stats["V47 rekey raised"]+=1
                        if k==ident:first_raised=True
                        rekey_checked[k]=new
                    else:rekey_checked[k]=old
                if updates:self.db.executemany("UPDATE work SET p=?,lb=? WHERE id=?",updates)
                for k in pruned:
                    self.remove(k);self.stats["V29 已证排除"]+=1
                    self.stats["V47 rekey certified exclusions"]+=1
                self.stats["V47 rekey batches"]+=1
                self.stats["V47 rekey candidates"]+=len(records)
                since_commit+=len(records)-1
                if len(rekey_checked)>100000:rekey_checked.clear()
                if first_raised:
                    if since_commit>=commit_steps or time.monotonic()-last_commit>=commit_seconds:
                        self.checkpoint();last_commit=time.monotonic();since_commit=0
                    continue
            excluded=bool(cert and cert[0]>=self.best)
            if excluded or not valid or lim<=0:
                self.remove(ident);self.stats["V29 已证排除" if excluded else ("过期任务" if not valid else "时间剪枝")]+=1
                if kind in (1,2):self.drop_group(cur)
            elif kind in (0,3):
                ch=kind==3;k=pk(x,ch,self.jump)
                grp=groups.get(k)
                if grp is not None:
                    blocked.add(ident)
                    # A shorter or equal request uses a prefix. Later longer
                    # requests wait and extend from the committed checkpoint.
                    if grp["stage"] in ("compute","ready") and lim<=grp["limit"]+1e-10:
                        item=(ident,p,kind,x,cur,lim)
                        grp["items"].append(item);self.stats["任务合并"]+=1
                        if grp["stage"]=="ready":
                            result,alias,req=w.consumer(grp["packet"],grp["trace"],x,lim,ch,self.jump)
                            grp["results"].append((item,result));grp["write"][1].append(alias)
                            if req is not None:grp["write"][2].append(req)
                    else:
                        grp["deferred"].append(ident);self.stats["等待较长轨迹"]+=1
                else:
                    known=self.known(x,lim) if ch else None
                    if known is not None:
                        self.remove(ident);self.stats["磁盘轨迹命中"]+=1
                        if known is False:self.stats["缓存证明剪枝"]+=1
                        else:self.accept(x,cur,known)
                    else:
                        self.phase="挑战计算/提交" if ch else "普通生产计算/提交"
                        f=pool.submit(w.calculate,(ch,x,lim,self.jump))
                        groups[k]={"key":k,"limit":lim,"future":f,"stage":"compute","items":[(ident,p,kind,x,cur,lim)],"deferred":[]}
                        blocked.add(ident);self.stats["物理任务"]+=1
                        self.stats["挑战模拟" if ch else "轨迹"]+=1;self.stats["并发提交"]+=1
            else:
                self.remove(ident)
                c=self.db.execute("SELECT id,p FROM work ORDER BY p,id")
                try:other=next((float(z[1]) for z in c if z[0] not in blocked),float("inf"))
                finally:c.close()
                self.expansion_ceiling=max(float(p),other+.15)
                try:self.expand(x,p,kind,cur)
                finally:self.expansion_ceiling=float("inf")
            if since_commit>=commit_steps or time.monotonic()-last_commit>=commit_seconds:
                self.checkpoint();last_commit=time.monotonic();since_commit=0
        self.checkpoint();print("队列已清空",flush=True)
    finally:
        # Preserve completed/in-flight calculation results even on Ctrl+C.
        # Search work rows not acknowledged by the scheduler remain durable.
        pool.shutdown(wait=True,cancel_futures=True)
        try:
            if writing is not None:writing[0].result()
            for grp in list(groups.values()):
                if grp["stage"]=="compute" and not grp["future"].cancelled():
                    if grp["future"].exception() is None:prepare(grp,grp["future"].result())
            while ready:
                grps=[ready.popleft() for _ in range(min(batch,len(ready)))]
                writer.submit(w.commit_batch,[grp["write"] for grp in grps]).result()
        finally:writer.shutdown(wait=True,cancel_futures=True)
