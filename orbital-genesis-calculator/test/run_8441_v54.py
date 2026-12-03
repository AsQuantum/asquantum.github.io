"""V54 exact production-kernel opt-in; V52 proof/search logic unchanged."""
import sys
from pathlib import Path
# Patch the original module before any frozen worker imports it.
# Windows spawn re-executes these lines in every worker.
sys.path.insert(0,str(Path(__file__).resolve().parent/'verified8441'))
import solve_trace_v8 as reference
from solve_trace_analytic_v54 import trace_segment as analytic
reference.trace_segment=analytic
from run_8441_v52 import Search,run,scheduler
import production_cache_v8
import worker_v11
def kernel_check():
    return (reference.trace_segment is analytic,
            production_cache_v8.trace_segment is analytic,
            worker_v11.trace_segment is analytic)
if __name__=='__main__':
    if '--kernel-check' in sys.argv:
        import concurrent.futures as cf
        import multiprocessing as mp
        with cf.ProcessPoolExecutor(max_workers=1,mp_context=mp.get_context("spawn")) as pool:
            main=kernel_check();child=pool.submit(kernel_check).result()
        assert all(main) and all(child),(main,child)
        print("V54 kernel installed in owner and spawned worker; all aliases verified")
    else:
        print("V54 cached exact production kernel; V52 proof logic; analytic bounds shadow only",flush=True)
        run(base=Search,scheduler_module=scheduler,version=52)
