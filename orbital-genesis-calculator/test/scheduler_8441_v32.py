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
            self.tick+=1;since_commit+=1;slot=self.tick%8
            if self.tick%32==1:self.rerank()
            block1=self.counts[0]>=self.args.watermark;block2=self.counts[3]>=self.args.watermark
            self.stats["普通水位暂停"]+=int(block1);self.stats["挑战水位暂停"]+=int(block2)
            lanes=(3,0,0,3,1,2,3,0)
            order=[lanes[slot],3,0,1,2]
            ncalc=sum(grp["stage"]=="compute" for grp in groups.values())
            if len(groups)>=maxgroups or ncalc>=self.args.workers*3 or len(blocked)>=maxattached:order=[1,2]
            q=None
            # Prefer the smallest proof certificate once the physics pipeline
            # has enough work; relax the ordinary watermark up to 2x. The
            # oldest lanes remain untouched to guarantee periodic service.
            if proof_priority and slot not in (5,7) and self.counts[0]<2*self.args.watermark:
                if len(groups)>=self.args.workers or slot==4:
                    gq=take(1);nq=take(0)
                    if gq and (not nq or gq[1]<=nq[1]):
                        q=gq
                if len(groups)>=maxgroups or ncalc>=self.args.workers*3 or len(blocked)>=maxattached:
                    if q is None:q=take(1)
            for kind in (() if q else dict.fromkeys(order)):
                if (kind==1 and block1) or (kind==2 and block2):continue
                q=take(kind,slot in (5,7))
                if q:break
            if q is None:
                flush(force=True)
                if since_commit and time.monotonic()-last_commit>=.5:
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
                self.remove(ident);self.expand(x,p,kind,cur)
            if since_commit>=128 or time.monotonic()-last_commit>=.5:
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
