# Graph-state route search (v3)

Run `python graph_search.py --test-only` or `python graph_search.py --caps 40,180,4000 --beam 10 --max-sets 10000 --finish-sets 100` (numpy and numba required).

- State: bought-node bit mask, unspent stardust, lifetime/cycle earned stardust, collapse count, elapsed time. Reset states are merged only for exact matching state keys, keeping the earliest elapsed time.
- For each parent, generate the union of all adjacent unbought nodes; links are undirected and cross-constellation. Enumerate unique affordable supersets in spend order. Never revisit purchased nodes. Equal price does not mean equal mask.
- Generate a timeline of discrete reward events with one simulation per parent. Earliest affordability maps every purchase set to a collapse event. Extra reserve levels are also sampled because leftover dust increases production. `--all-reserves` instead explores all recorded events per set; duplicate reward thresholds crossed in one simulation tick are merged.
- The incumbent time (628.549407 s) is passed as a remaining time limit into each simulation. Time-bound pruning is safe relative to this model; beam selection and the optional set/reward caps are heuristic, not proof-preserving.
- The entry phase samples ordinary energy checkpoints from 1e40 to 1e46 at quarter-decade spacing, then evaluates legal affordable additions and challenge completion. This still does not search arbitrary mid-run star purchases, and prior numerical-model uncertainties remain.
- `--beam 0`, `--max-sets 0`, `--finish-sets 0` disable the respective heuristic caps; combinatorial growth can make those configurations expensive. The reward caps and the finite number of rounds set by `--caps` still restrict the search. No global optimum is proven.

Latest run: 208576 unique purchase-set enumerations across parent states, 1279879 candidate reset events, 3447 exact duplicate reset states, 15880 explicit event time-bound rejections, 2090 simulation calls. Incumbent unchanged. The count of sets is summed per parent, not a global distinct mask count.

## V4 — 公式依赖与性能优化
普通阶段未完成罗盘座时，星尘倍率只改变 D(H)，不会反馈到本轮能量曲线（必须保持生产相关节点、星尘余额、炉心计数及星座完成效果相同）。因此缓存固定dt的 H(t)、E(t)、坍缩前兆状态，再按实际奖励倍率重新计算首次达成各星尘阈值的时间；罗盘完成后禁用该复用。重力真空中不考虑星尘奖励输出，缓存仅按真实影响能量的属性建立键。已对照原模拟器逐项验证。
快速搜索采用2048节点集合一批的Numba评分，再流式保留前K与最快候选，避免为所有候选构造Python状态。严格网格模式不执行束宽、组合限额、余量采样或无效节点启发式；仍受星尘上限、挑战入口网格、固定购买策略和模型精度限制，不是全局穷举。
同参数小规模对比 V3 6.141s / V4 1.406s，候选规模554719 / 654488，模拟调用1351 / 768，两者最优均628.549s。由于启发式状态顺序/集合可能不同，仅为小规模性能参考。原dt保持不变；事件驱动尚未部署。转生×1及纯新星核节点不能直接全局删除，可能影响前置开放、凤凰完成、炉心计数。终局无效节点跳过为可选启发式，默认关闭。
启动：../test/run-search.bat，严格有限网格：../test/run-strict-grid.bat，旧版：../test/run-search-v3.bat。
