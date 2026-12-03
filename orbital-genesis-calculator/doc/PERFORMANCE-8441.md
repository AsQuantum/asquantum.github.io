# 8441 求解器性能诊断
2026-12-03。正式搜索不停止、不改变模型、队列、证书及签名；诊断入口位于 test/run-full-8441-perf.bat（调用 test/run_8441_perf.py）。停止正在运行的旧入口再切换，使用相同 search-8441.sqlite 与生产缓存。
默认6模拟进程、1缓存写入进程、4下界线程；单写入进程只负责生产缓存，搜索队列由主进程持有。Windows GetProcessTimes/IoCounters按进程角色采样；CPU100%为一个逻辑线程；I/O是进程读写量含缓存/IPC，不是物理磁盘吞吐。主线程嵌套阶段独占计时，取前4项，其余归“其他”。默认每30秒打印三行。可设置 SOLVER_PERF_SECONDS（最小10）、SOLVER_BOUND_THREADS，以及 --workers 参数；不影响证明。
实机i7-13700K、16物理核/24逻辑线程。5秒正式进程采样：主322.5%、六模拟合64.4%、写入约7.8%（该次按内存特征推定角色）。总CPU时间约3.95逻辑线程。
隔离副本4进程试跑：稳定窗口主149%、模拟合47%、写入12%、模拟108/s、组合110/s；事件下界54%、状态下界9%、等待7%、入队5%。含实时正式任务竞争，样本和2/6对照不同。
同一队列与生产缓存副本，分别2和6模拟进程、4下界线程、26秒总运行，取第二个10秒采样窗口：
|模拟进程|主CPU|模拟合CPU|写入CPU|模拟/s|组合/s|事件下界|状态下界|等待|最终下界|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|2|212%|45%|14%|112|110|54%|8%|10%|556.215414|
|6|286%|48%|16%|132|129|53%|8%|6%|556.215414|
6相对2模拟吞吐+17.9%，组合+17.3%，两者下界均未提高；不是全局最优配置的证明。现阶段保留6，后续以相同长样本比较4/6/8模拟进程和4/8下界线程。事件计算是主要瓶颈：V16.put在首次奖励组无证书时计算event_bounds，随后V15.put又计算相同事件数组；apply_normal也已对过滤前事件计算过下界。可在一次调用内复用完全相同输入的结果，或保留原始安全下界证书；不得因重分区而假定结果必然相同。优先独立等价测试及比较耗时。实际磁盘性能尚未单独测量，不因进程I/O大就认定磁盘瓶颈。GPU仍无可用CUDA后端。
所有试跑正常退出，队列quick_check及组数一致性检查通过。临时副本已删除。诊断代码未改变正式签名源码。

## V32 CPU batch overlay — 2026-12-03
- Frozen `verified8441/*.py` and original search/cache DB unchanged. Existing signatures matched every copy and official checkpoint.
- Entry: `test/run-full-8441-v32.bat`; default 8 simulation workers, 8 native bound threads, single cache writer. Set `SOLVER_BOUND_THREADS` or pass `--workers N` to override.
- Dense event arrays carry already valid per-event lower certificates into group insertion; no duplicate bound work. Immutable in-process bounded LRU, exact singleton refinement reuse; the original exact rank and proof logic remains. A different partition may change the strength of group ordering, not admissibility.
- Batch independent V17/V24 cache misses across up to 16 states at a time, preserving partition boundaries and native arithmetic. V17, V24 native/scalar exact equality each checked on 16 independent misses; batch/scalar per-event arrays checked on actual search states. No CUDA result is used to prune.
- Cached event bound reuse and SQL queue ID streaming; optional `SOLVER_PROOF_PRIORITY=1` was tested but is off by default.
- All 45-second runs used identical SQLite copies of the queue and production cache; initial lower 562.7845839802372 s, incumbent 619.8913043478262 s, 214996 work rows. Warm median excludes first two log samples.
| Config | Median states/s | States completed | Combos | Final lower (s) | Work rows | Avoided duplicate bounds |
|---|---:|---:|---:|---:|---:|---:|
| V31 6 workers / 4 threads | 294 | 11724 | 11987 | 562.812252 | 226111 | 0 |
| V32 6 / 8 | 424.5 | 16640 | 25520 | 563.191699 | 231313 | 32702 |
| V32 4 / 12 | 403 | 15421 | 24227 | 563.191699 | 230080 | 30310 |
| V32 8 / 8 | 458 | 17037 | 26049 | 563.191699 | 231632 | 33458 |
| V32 6 / 8 proof-priority | 428.5 | 16900 | 28044 | 563.191699 | 233756 | 33312 |
- All five completed cleanly (an earlier V32 first trial exposed a NumPy statistics serialization issue, corrected before above final runs). Short run comparisons do not prove long-term configuration optimum. Actual physical disk sample reported 5–21% busy; process I/O counters include OS cache, not physical transfers. V32 main thread remains chiefly bound/state/trace processing.
- Project-local `test/.venv` created with Python 3.12, numpy 2.3.5, numba 0.64.0, numba-cuda 0.30.4, CUDA 12.9 wheels, cupy-cuda12x 14.2.0. Both CUDA and CuPy executed a million-element FP64 kernel on RTX 4080 SUPER with exact array equality. Local venv solver smoke test 25s, 8/8, native/scalar checks passed and resumed/saved successfully. GPU computational proof kernel remains a separate validated future experiment.
- Reproducible GPU deps: `test/requirements-gpu.txt`. Bench logs and scratch copies are under `test/bench-v32`.

## V33–V37: global proof-priority optimization (2026-12-03)

All versions are external overlays under `test/`; the signed `verified8441` model and official checkpoint were not edited. The objective remains earliest completion of all 37 stars, with exact admissible bounds and feasible incumbent 619.8913043478262 s.

Same-checkpoint 60-second trials (8 simulation workers, 8 bound threads; concurrent live solver means these are indicative, not controlled CPU-only benchmarks):

| Version | Proof lower bound (s) | Advance (s) | Pending work |
|---|---:|---:|---:|
| Initial | 562.784584 | 0 | 214996 |
| V32 | 563.191699 | 0.407115 | 233473 |
| V33 multi-event | 563.191699 | 0.407115 | 234089 |
| V34 global proof priority | 565.677865 | 2.893281 | 373567 |
| V35 batched child bounds | 566.796442 | 4.011858 | 421126 |
| V36 larger tail certificate trial | 566.108695 | 3.324111 | 380100 |
| V37 transaction-local seen batching | 567.658102 | 4.873518 | 467039 |

The V32 normal-queue cap caused higher-bound states to be simulated before much lower-bound reward combination tasks. V34 selects the lowest pending priority globally, with a configurable soft normal queue cap. V35 precomputes ranked candidate bounds in native batches; V37 uses transaction-local exact seen prefetch and updates accepted inserts in order, invalidating the map at transaction end. V37 checkpoints every 1.5 s / 768 steps rather than 0.5 s / 128; interruption rolls back uncommitted work for replay. The V36 experiment is not the production default. V37 proof advancement in this window is 11.97x V32, not a prediction of total solve speed.

V37 resume trial, final configuration: normal cap 1,000,000; 8 workers / 8 bound threads; verification enabled. Another 60 seconds advanced 567.658102 -> 570.895256 s, saved 619106 work rows (404960 normal, 214146 group), all work priorities equaled their bounds, SQLite quick_check returned ok, process exit code 0. Gap 48.996048 s. During resume, combination throughput reached 20,680/s; sample disk busy 9%, main thread combination expansion 80%, checkpoint 11%, exact dedup 3%. Low simulation rate is expected when earlier proof work is dominated by reward combinations; disk-backed pending queue grows.

GPU FP64 experimental kernel: all 4096 sampled conditional keys exactly matched CPU. CPU 8-thread vs GPU including transfers (ms): 32 keys 2.05/45.29; 128 7.47/73.49; 512 26.92/71.24; 2048 99.97/76.94; 4096 199.27/77.81. Current solver batches usually much smaller; GPU is not enabled in the production proof path, and sample agreement alone is not proof of universally safe pruning. Scripts: `gpu_bounds_8441_trial.py`, `bench_gpu_8441.py`. Independent 90 s incumbent heuristic (60586 route mutations) verified the existing feasible route but found no faster one.

Run `test/run-full-8441-v37.bat` after gracefully stopping the earlier official process and confirming the checkpoint was saved. It uses the same official database; do not run two official solvers simultaneously. Defaults: 8 workers, SOLVER_BOUND_THREADS=8, SOLVER_PROOF_NORMAL_CAP=1000000, SOLVER_CHECKPOINT_SECONDS=1.5. Benchmark copies and logs remain under `test/bench-v33`. 

## V38–V42: stronger mathematical relaxations (2026-12-03)
Experiments live outside the frozen verified8441 model; all benchmarks use copies only. The objective, 37-star prices, physical transition model, admissible proof semantics, and existing durable cursors remain unchanged.

V38: for a fixed purchased mask, include mandatory cheapest-first expenditure of every available orbit type and the known well growth factor. The optimistic purchase threshold is still inflated for rounding; retention overgrants all upgrades when allowed. For the first two syzygy cooldown gaps, use first-start and later-start intervals derived from charge in [0.75C,C], fixed activation duration D, and a deliberately wide 4*DT margin per cycle. Only rule out activation where every possible schedule is inactive. Wind uses the known clock scale. Fixed-state certificates are cached separately and existing normal rows are rekeyed lazily; no old certificate is lowered. Audit: 4627 unique real states, 3015 stronger, 1612 equal, zero weaker, mean gain 2.136s max 6s. 531206 actual trajectory rows from 300 states covered by the new upper envelope. Sample tests support, but do not replace, the admissibility argument.

V39: partition the set of legal child purchases by integer spend c in contiguous inclusive ranges. For class [L,H], every child mask is contained in the union of nodes whose cheapest prerequisite path from the current parent costs <=H; at least L new dust is spent. Maximize physics within each union and minimize the resulting lower bound across all classes. Take max with existing bound. Measured 4096 unique event keys: 2 classes improved 3656, mean 1.685s max7; 4 classes improved 3844, mean 2.974s max14; 8 improved 3901, mean3.792s max17. All samples nonweaker; increasing class count has real CPU cost.

V40: split additionally on a reachable, not-owned key star. For absent class remove that vertex from the prerequisite graph. For present class compute joint minimum node cost for connecting parent, anchor and candidate using multi-source shortest-path closure and node-weighted two-terminal Steiner merge. This gives an upper mask containing all actual children in that class and a mandatory paid-cost floor. All feasible classes are retained; impossible extra classes only weaken the bound. 4096 keys: 2 spend classes + anchor improved 3878, mean 5.342s max20; 4 + anchor improved 3924, mean6.262s max24. Class coverage checked for 298 parents, 30998 exhaustively enumerated small-budget extensions and 59751 random connected large-budget intermediate states; zero uncovered.

V41: retain strengthened bounds and yield an expansion once the remaining group proof bound exceeds the next available queued task by 0.15s (with current selected p as floor). Reinsert the same group and durable event cursor, not a deletion; prevents unnecessary higher-priority work.

Same-start 75s comparisons, 8 workers/8 bound threads, live independent solver concurrent, initial lb=570.895255916996, pending 619106:

| Version | Lower bound (s) | Advance (s) | Combinations | Pending |
|---|---:|---:|---:|---:|
| V37 | 572.721343 | 1.826087 | 786277 | 833005 |
| V38 | 572.721343 | 1.826087 | 778361 | 831375 |
| V39 | 572.721343 | 1.826087 | 740032 | 828076 |
| V40 | 572.654149 | 1.758893 | 662913 | 822957 |
| V41 | 572.721343 | 1.826087 | 671582 | 822173 |

V41 processed 14.6% fewer combinations and 10832 fewer pending rows for the same committed lower advance; V40 was slightly slower in this short window. V41 yielded 250 groups. No claim of faster total completion on this evidence alone. V42 applies the anchor classes in batched normal result handling and group event bounds before insertion, rather than only refining the currently selected event.

Later 50s same-start trial using V37's 75s checkpoint (lb=572.7213428735179, pending=833005):
| Version | Lower bound (s) | Advance (s) | Simulated states | Combinations | Pending |
|---|---:|---:|---:|---:|---:|
| V37 | 573.887351 | 1.166008 | 3237 | 514974 | 895786 |
| V42 | 573.950592 | 1.229249 | 2200 | 474719 | 897903 |
V42: +5.42% committed proof advance, -32.0% simulated states, -7.82% combinations; 79078 event-certificate improvements, 5883 extra event exclusions (counted per call). Queue not smaller in this window. V42 resumed for another 30s, saved lb=574.2984179723321, pending=938793 (720846 normal, 217947 combination), p=lb for every pending row, frozen model signature matched, SQLite quick_check ok, exit code 0. Independent live solver was not stopped or changed. Experimental launchers run-full-8441-v41.bat and run-full-8441-v42.bat use the official checkpoint only when explicitly launched after stopping the preceding process. Prefer V42 for next trial; small timing gains under concurrent load are not a proof of total solve speed.

## V43–V47: exact reset signatures and stronger global round DP (2026-12-03)
No frozen source or official queue was changed. All builds are external overlays and all timings use independent scratch checkpoints; concurrent official search and OS I/O make them indicative rather than controlled CPU tests.

V43: decompose legal connected masks by the exact normalized reset signature (bits 12,13 and highest gift of 31,33,34). For each signature use required/forbidden Steiner paths and integer spend classes. In the DP a real previous signature can only transition to a signature with all previously retained flags and equal/higher gift; actual current masks must contain each known raw prior signature bit. Successors at the same rounded budget are processed in descending signature/round order; capped identical self-loops cannot improve a positive-cost path. Independently project to the minimum over all feasible weaker true signatures for a conditional union mask. Intersecting these classes with existing 3-anchor classes improved 400/400 real states by mean 1.4825s. Signature-only build 9.3s, intersection build 16.4s.

V44: use joint Steiner costs for the 16 reset signatures x 8 anchor ownership patterns instead of intersecting independent distance tables; 763 budget grid points, half-second time buckets. Lower endpoint of time bucket plus 1s reset is the transition cost. Upper endpoint uses ceil physical step count. The exact DP is used for actual reset signatures and fixed masks; the optimistic minimum projection is used for union masks. Old admissible values retained as independent max. Separate caches invalidated at install; normal queue lazily rekeys, existing group cursors preserved. Build 61.5s. Real state audit 400/400 stronger than V24, mean 2.70375s. Legal class coverage 41,504; sampled actual transitions 19,252 with zero Bellman violations; incumbent suffix witnesses consistent. V44 resume 30s reached 577.725... with 982546 pending; exit 0.

V45: track previous ownership pattern of anchors 17,19,32 in DP, allowing only supersets as successors. Computation 101.9s; 41,504 class coverage, 19,103 actual transitions consistent. But 400 sampled current states showed no additional direct DP gain over V44; extra 8x table dimension not selected for production.

V46: the joint class guarantees whether root and anchor 17 are owned, so the exact number of available orbit types is known (6 empty, 7 root, 8 anchor 17). Every lower-priced mandatory available orbit must be accounted for, rather than granting each orbit independently with only six base production costs. Retain optimistic free-well, slow-well spending and fast-well count treatment. Also exclude only guaranteed syzygy cooldown gaps across the union mask using earliest possible charge, max duration, and a broad grid margin. Rebuild 66.6s. 325 real V44 states each improved relative to V44, mean 0.8754s; 682,648 actual trajectory rows covered. Against old V24 on 400 real states mean gain 3.52s. Root abstract LB 271 -> 282s, not the actual live proof LB. 19,252 transition checks and seed-route suffixes passed. No measured optimistic budget monotonicity violations.

75s same-start comparison using completed V42 scratch db, initial lb=574.2984179723321 and pending=938793, 8 workers/8 bound threads:
| Version | proof LB (s) | advance (s) | simulations | combinations | pending |
|---|---:|---:|---:|---:|---:|
| V42 | 575.235177 | 0.936759 | 1949 | 522345 | 985941 |
| V44 | 577.602766 | 3.304348 | 178 | 262793 | 971716 |
| V46 | 578.272726 | 3.974308 | 152 | 186585 | 957136 |
V46 advance 4.24x V42 and 20.3% higher than V44; combination work -64.3% vs V42. These are short-window proof advancement ratios, not full solve speedups. V46 lazily rekeyed 23426 states and yielded 3445 high-bound groups. Initial JIT cold startup and temporarily high physical disk busy rate affect timing.
V47 batches near-frontier normal certificates with lower_many and updates/removes only on admissible bounds. Checked-ID memo is advisory and not persisted; interrupted work uses original DB transaction semantics. No model change.

V47 same-start 75s: lb=578.401184770751, advance=4.102766798419, 169 simulations, 271176 combinations, 963634 pending. 4.38x proof advance vs V42; 3.23% vs V46 (V46 generated fewer combinations in its shorter proof interval). V47 resumed for 30s, saved 975365 pending at lb=578.5592875375495, 757243 normal + 218122 group; every p=lb. Cumulative batch rekey 218 batches, 27904 candidates, 27870 raised, 14 certified exclusions. Frozen model signature matched and SQLite quick_check ok, exit 0. Recommended launcher test/run-full-8441-v47.bat (128-state rekey batch, 8 workers, 8 bound threads), after gracefully stopping V42 and saving. Prebuilt bound caches bound-v43-intersect-650.npz, bound-v44-0.5-450.npz, bound-v46-known-orbits-0.5.npz are required by their respective overlay checks; do not delete. Official solver unaffected; observed official V42 live lb 584.749 (gap 35.142s) during tests.
