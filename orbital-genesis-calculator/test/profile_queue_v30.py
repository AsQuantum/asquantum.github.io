"""Profile a real-queue fixture without altering the live database."""
import sys,tempfile,subprocess,os
from pathlib import Path
from audit_scheduler_v30 import fixture
if __name__=="__main__":
    if len(sys.argv)>1 and sys.argv[1]=="child":
        import cProfile,pstats
        from graph_search_v30_exact import Search
        from runtime_v29 import main
        sys.argv.pop(1)
        pr=cProfile.Profile()
        pr.enable()
        try:main(Search,version=30,previous=29)
        finally:
            pr.disable()
            pstats.Stats(pr).strip_dirs().sort_stats("tottime").print_stats(22)
    else:
        with tempfile.TemporaryDirectory(prefix="profile-v30-") as t:
            q=Path(t)/"profile.sqlite";fixture(q)
            args=[sys.executable,"-u",__file__,"child","--db",str(q),"--cache-db",str(Path(t)/"cache.sqlite"),"--workers","4","--batch","32","--seconds","18","--log-seconds","10"]
            p=subprocess.run(args,capture_output=True,text=True,encoding="utf-8",errors="replace",env={**os.environ,"PYTHONUTF8":"1"})
            print(p.stdout[p.stdout.find("function calls"):],flush=True)
            if p.returncode:print(p.stderr,flush=True);raise SystemExit(p.returncode)
        for suffix in ("json","txt"):
            p=Path("best-route-v30-profile."+suffix)
            if p.exists():p.unlink()
