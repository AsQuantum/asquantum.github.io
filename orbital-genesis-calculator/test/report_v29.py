"""Compact Chinese operational logging; raw counters remain in SQLite."""
import time,os
from pathlib import Path
from graph_search_v24_exact import g

class Report:
    def __init__(self,s,interval=10.):
        self.s=s;self.interval=max(1.,interval);self.last_time=time.monotonic();self.last_emit=self.last_time
        self.last_stats=dict(s.stats);self.last_lb=getattr(s,"cert_lb",0.)
        self.last_best=s.best;self.last_pending=s.pending;self.last_disk=0.
        self.snap=None;self.disk_text=""
    def snapshot(self):
        s=self.s
        self.snap=(time.monotonic(),getattr(s,"cert_lb",0.),s.best,s.pending,dict(s.counts),dict(s.stats))
    def phase(self):
        p=str(self.s.phase)
        if "best event" in p:return "奖励组合"
        if "migration" in p or "warmup" in p:return "渐进更新"
        if "生产" in p or "普通" in p:return "生产模拟"
        if "挑战" in p:return "挑战模拟"
        if "根" in p:return "根状态验证"
        return "搜索"
    def emit(self,force=False):
        now=time.monotonic();s=self.s
        if not force and now-self.last_emit<self.interval:return
        if self.snap is None:return
        stamp,lb,best,pending,counts,stats=self.snap
        dt=max(.001,stamp-self.last_time)
        if stamp<=self.last_time and not force:return
        def delta(k):return max(0,stats.get(k,0)-self.last_stats.get(k,0))
        states=sum(delta(k) for k in ("松弛状态剪枝","时间剪枝","V25 pruned","V29 已证排除"))
        events=sum(delta(k) for k in ("松弛奖励剪枝","V26 event pruned","V27 tail pruned"))
        dedup=delta("精确去重");sim=delta("并发完成");comb=delta("轮询组合")
        elapsed=max(0,int(now-s.started));hours,rem=divmod(elapsed,3600);mins,secs=divmod(rem,60)
        print(f"[{hours:02d}:{mins:02d}:{secs:02d}] 下界 {g.fmt(max(0.,lb))} (+{max(0.,lb-self.last_lb):.3f}s) | 最快 {g.fmt(best)} | 差距 {max(0.,best-lb):.3f}s | {self.phase()}",flush=True)
        print(f"  队列 {pending:,} ({pending-self.last_pending:+,}) | 模拟 {sim/dt:.0f}/s | 组合 {comb/dt:.0f}/s | 本期剪枝 状态 {states:,} / 事件 {events:,} | 去重 {dedup:,}",flush=True)
        if force or now-self.last_disk>=60:
            try:
                dbpath=Path(s.db.execute("PRAGMA database_list").fetchone()[2])
                cache=Path(s.cache_path)
                def size(p):return sum(z.stat().st_size for z in (p,Path(str(p)+"-wal")) if z.exists())/2**30
                self.disk_text=f"  磁盘：队列 {size(dbpath):.2f} GiB | 生产缓存 {size(cache):.2f} GiB"
                print(self.disk_text,flush=True)
            except (OSError,TypeError,ValueError):pass
            self.last_disk=now
        self.last_time=stamp;self.last_emit=now;self.last_stats=stats;self.last_lb=lb
        self.last_best=best;self.last_pending=pending
