"""CLI, checkpoint copy and lifecycle, independent of bound implementation."""
import argparse,os,sys,time,sqlite3,msvcrt,collections
from pathlib import Path
from contextlib import closing,contextmanager
from graph_search_v24_exact import g,unpack
ROOT=Path(__file__).resolve().parent

@contextmanager
def queue_lock(path):
    with open(str(path)+".lock","a+b") as f:
        if f.tell()==0:f.write(b"0");f.flush()
        f.seek(0)
        try:msvcrt.locking(f.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise SystemExit("Queue is running; stop first: "+path.name)
        yield

def prepare(target,source,previous):
    if target.exists():return
    if not source.exists():raise SystemExit("Missing predecessor checkpoint; refusing to restart")
    tmp=target.with_suffix(".copying")
    with queue_lock(source):
        try:
            if tmp.exists():tmp.unlink()
            with closing(sqlite3.connect(source.resolve().as_uri()+"?mode=ro",uri=True,timeout=10)) as src:
                done=src.execute("SELECT v FROM meta WHERE k=?",(f"v{previous}_signature",)).fetchone()
                if not done:raise SystemExit("Missing predecessor signature")
                with closing(sqlite3.connect(tmp)) as dst:src.backup(dst)
            tmp.replace(target)
        finally:
            if tmp.exists():tmp.unlink()

def main(Search,version=25,previous=24):
    p=argparse.ArgumentParser()
    p.add_argument("--watermark",type=int,default=2048)
    p.add_argument("--write-batch",type=int,default=32)
    p.add_argument("--seconds",type=float,default=0)
    p.add_argument("--workers",type=int,default=min(6,max(1,(os.cpu_count() or 2)//2)))
    p.add_argument("--entry-mode",choices=("current","ever","any"),default="current")
    p.add_argument("--manual-challenge",action="store_true")
    p.add_argument("--no-jump",action="store_true")
    p.add_argument("--max-rounds",type=int,default=0)
    p.add_argument("--batch",type=int,default=32)
    p.add_argument("--cache-size",type=int,default=128)
    p.add_argument("--db");p.add_argument("--cache-db");p.add_argument("--test-only",action="store_true")
    p.add_argument("--warm-migration",type=int,default=4096)
    p.add_argument("--warm-seconds",type=float,default=5.)
    p.add_argument("--migration-batch",type=int,default=128)
    p.add_argument("--log-seconds",type=float,default=10.)
    a=p.parse_args()
    if a.log_seconds<1:p.error("日志间隔至少1秒")
    if a.warm_migration<0 or a.warm_seconds<0 or a.migration_batch<1:p.error("invalid migration budget")
    if a.test_only:
        import graph_search_v8 as v8
        v8.tests();return
    if not 1<=a.workers<=61 or a.batch<1 or a.watermark<32 or not 1<=a.write_batch<=256:p.error("invalid scheduler settings")
    suffix=("-manual" if a.manual_challenge else "")+("-"+a.entry_mode if a.entry_mode!="current" else "")
    target=Path(a.db or ROOT/("search-exact"+suffix+".sqlite")).resolve()
    source=ROOT/(f"search-v{previous}-exact"+suffix+".sqlite")
    target.parent.mkdir(parents=True,exist_ok=True)
    # Hold destination lock from before copying to final close.
    with queue_lock(target):
        t=time.monotonic()
        if not target.exists():raise SystemExit("找不到长期搜索数据库，拒绝重新开始")
        logpath=target.with_suffix(".log")
        if logpath.exists() and logpath.stat().st_size>8*2**20:
            logpath.replace(logpath.with_suffix(".log.1"))
        with target.with_suffix(".log").open("a",encoding="utf-8") as log,closing(sqlite3.connect(target,timeout=60)) as db:
            stdout=sys.stdout;sys.stdout=g.Tee(log,stdout)
            s=None;failed=False
            try:
                db.execute("PRAGMA journal_mode=WAL");db.execute("PRAGMA synchronous=FULL")
                print(f"V{version}：接续长期数据库，不复制、不全量迁移",flush=True)
                s=Search(a,db);s.init_bound();s.run_queue()
            except KeyboardInterrupt:
                db.rollback()
                if s:
                    s.pending=db.execute("SELECT count(*) FROM work").fetchone()[0]
                    s.counts=collections.Counter(dict(db.execute("SELECT kind,count(*) FROM work GROUP BY kind")))
                    committed=s.meta("stats")
                    if committed:s.stats.update(committed)
                    if s.engine25 is not None:s.engine25.calls=s.engine25.old_skips=s.engine25.refinements=s.engine25.extra_pruned=0
                    s.checkpoint()
                print("已暂停：未提交任务将在恢复时重新处理。",flush=True)
            except Exception:
                failed=True;db.rollback();raise
            finally:
                try:
                    if s:
                        try:
                            if not failed:
                                s.save()
                                lb=getattr(s,"cert_lb",0.)
                                print(f"已保存 | 下界 {g.fmt(max(0.,lb))} | 最快 {g.fmt(s.best)} | 差距 {max(0.,s.best-lb):.3f}s | 待处理 {s.pending:,}",flush=True)
                        finally:s.prod.close()
                finally:sys.stdout=stdout
