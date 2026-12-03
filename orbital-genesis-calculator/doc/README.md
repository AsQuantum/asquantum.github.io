# Orbital Genesis — 轨道、星图与重力真空研究

## 当前四份研究主文档

- [I/II 数学模型](ORBITAL-STAR-MODEL.md)
- [I/II 实验记录](ORBITAL-STAR-EXPERIMENTS.md)
- [III 数学模型](SUPERNOVA-MODEL.md)
- [III 实验记录](SUPERNOVA-EXPERIMENTS.md)

历史文档保留为原始依据；旧候选值不得覆盖上述当前模型。

更新：2026-12-02。目标是原初宇宙无继承状态下最快完成重力真空（禁用重力井达到1e42能量），不是买满星图。
- [交互攻略（当前 V2）](orbital-genesis-gravity-vacuum.html)：逐轮购买地图、候选路线、公式与校准。
- [当前数学模型](MODEL.md)：目前使用的公式与可信度。
- [星图节点表](STAR-MAP.md)：价格、效果与未知项。
- [实验记录](EXPERIMENTS.md)：录像时间、数据与尚待验证的问题。
- [图搜索算法 V3](GRAPH-SEARCH.md)：状态去重、跨星座邻接、时间剪枝。
- archive/：早期模型、实验档案与攻略 V1，不能替代当前公式。
当前候选：9 → 139 → 3242 星尘坍缩，第四轮进入挑战；模拟 628.549 秒，尚未实测，不是全局最优证明。
Windows 长时测试：D:\projects\github\asquantum.github.io\orbital-genesis-calculator\test\run-search.bat。
项目 index.html 未修改；本次仅本地文档，不提交、不 push。
- [星图验证审计与事件推进](STAR-VALIDATION.md)：新增录像证据、模型待修正项。

- [V5最新模型与节点分类](V5-SEARCH.md)：旧攻略HTML已过时；V5全量测试入口为 ../test/run-full-v5.bat。

- [37节点与五星座完成奖励实测](NODE-BENCHMARK.md)：排序新版入口 ../test/run-full-ranked-v5.bat。

- [V6 全局队列与星尘外循环](V6-SEARCH.md)：新版全量入口 ../test/run-full-v6.bat，支持磁盘队列恢复。

- [V8 分圈轮询与持久生产缓存](V8-SEARCH.md)：最新入口 ../test/run-full-v8.bat。

- [V9 多进程及挑战缓存](V9-SEARCH.md)

- [V10 完整星图优先与队列限流](V10-SEARCH.md)：最新路线11:38.694，复用V9队列。

- [V11 单写入进程与任务合并](V11-SEARCH.md)：兼容V10原队列。

- [V12 最快买满37颗星](V12-FULLMAP.md)：不含挑战，独立队列，共享生产缓存。

- [V13 聚焦37星](V13-FOCUS.md)：10:48.389；启发式非全量搜索。

- [V14 完整路线优化](V14-ROUTES.md)：10:25.623，持续进化完整路线。

- [V15 分支定界与预算松弛](V15-EXACT.md)：首轮筛掉74.2%，严格模型内搜索尚未完成。

- [V16 重置感知松弛](V16-EXACT.md)：原V15前沿继续收紧。

- [V17 联合前置成本与父状态条件下界](V17-EXACT.md)：继续收紧V16前沿。

- [V18 共享合法购星组合库](V18-EXACT.md)：避免相同父星图重复展开。
