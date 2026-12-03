"""V55 fused exact round certificate + V54 production; V52 proof logic unchanged."""
import sys
import run_8441_v54 as v54
import run_8441_v51 as v51
from exact_round_8441_v55 import exact_round,batch_exact_round
v51.exact_round=exact_round
v51.batch_exact_round=batch_exact_round
def kernel_check():
    return (*v54.kernel_check(),v51.exact_round is exact_round,v51.batch_exact_round is batch_exact_round)
if __name__=='__main__':
    if '--kernel-check' in sys.argv:
        import concurrent.futures as cf
        import multiprocessing as mp
        with cf.ProcessPoolExecutor(max_workers=1,mp_context=mp.get_context('spawn')) as pool:
            main=kernel_check();child=pool.submit(kernel_check).result()
        assert all(main) and all(child),(main,child)
        print('V55 exact production and fused certificate installed in main and spawned worker')
    else:
        print('V55 fused exact round certificates; V54 exact production kernel; V52 proof logic',flush=True)
        v54.run(base=v54.Search,scheduler_module=v54.scheduler,version=52)
