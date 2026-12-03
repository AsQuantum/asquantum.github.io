import time,numpy as np
import graph_search_v24_exact as v
import round_relaxation_v24_trial as r
from dp_transitions_v28_trial import transitions_fast
base=v.v23.v22.shared_relaxation()
ref=r.load_round(base)
r.transitions=transitions_fast
t=time.perf_counter()
got=r.RoundRelaxation(base)
assert np.array_equal(got.b,ref.b)
assert np.array_equal(got.lb,ref.lb)
print("FULL DP IDENTICAL",got.lb.shape,"seconds",time.perf_counter()-t,flush=True)
