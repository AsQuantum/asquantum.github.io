# 共享模拟内核与公式架构

以当前实现与 [自动化规则](../SIMULATION-RULES.md) 为准。历史逐次 UI/公式重构记录保留在本地 [工程历史](../research/doc/engineering/archive/SIMULATION-ARCHITECTURE-through-dec07.md)。当前连续模拟覆盖 I–VII（V–VII 使用后期配置及候选参数）；VIII–X 主要是静态参考和独立分析，不能视为已完整模拟游戏后期。

## 模块责任

| 目录或模块 | 唯一责任 |
|---|---|
| models/wide.js / progression.js | 宽指数算术、基础步长、原子事务和层级推进契约 |
| models/orbital.js / orbital-data.js / star-data.js | I–II 经济、生产、坍缩、星图及共用数据 |
| models/supernova.js / supernova-progression.js / supernova-data.js | III 与 I–IV 跨层推进、超新星记录、元素及异常 |
| models/blackhole.js / blackhole-data.js | IV 自身资源、质量、自旋、吸积阶段、研究、试炼、奇点 |
| models/genesis-runtime.js | V–VII 状态推进，调用低阶内核、创世与大冻结边界、扭曲选择 |
| models/genesis-bonuses.js / origin-repeat.js / relic-effects.js / universe-constants.js / multiverse-selection.js | 后期纯函数、数值与选择约束，不依赖 DOM |
| simulation/ | 会话、预测、回放、配置和自动化偏好；不复制生产计算 |
| features/ | 游戏参考 UI、交互控制、模型快照投影 |
| formulas/ | 静态数学定义、命名属性的来源表与稳定效果 ID；不执行模拟结算 |
| ui/ | 主控、口袋、导航、图表、共享视图 |
| i18n/ | 中英日语言键；模型不依赖翻译 |

## 模拟契约

- 基础步长 OGProgression.TICK_SECONDS=0.05；现实模拟秒=基础宇宙秒/原初宇宙时间流速。内部生产倍率作用于每步产出，不改变 tick 网格。回放倍速只控制回放游标，UI 刷新不决定结算。
- I/II 拥有轨道与坍缩；III 拥有元素、超新星和异常；IV 拥有黑洞与奇点；V–VII 外层负责创世、冻结及下一宇宙草案。资格、奖励和扣费读取同一预重置快照；协调器执行清除、继承和跨层优先级。
- 低阶推荐、游戏自动化规则和计算器最优策略分离。自动化不得重复结算同一预重置状态；不得把 UI 峰值显示当作余额或推荐当作真实资格。
- 遗物与套装的数值乘区由 relic-effects.js 提供统一的普通数值/对数数值函数，V–VII 内核与独立高阶研究共用；不重复枚举遗物效果。
- higherEffects 具名乘区在每个基础tick开始时组合；生产与公转、时间、奖励、价格指数分别处理。独立硬上限取最小非空值。
- Worker 与主线程使用同一模型和数据；预测输入可序列化，模型内部构造停止谓词。快照发布、回放图表抽样与结算相互独立；分支使旧预测失效。

## 公式系统

- main-definitions.js 是规范公式与 effect ID 的定义入口，composition.js 组织跨纪元来源，数据或纯模型函数供给已知常数。主面板、口袋、来源预览共用定义；数学表达不依赖 UI 本地化名称作为主键。
- 游戏升级直接命名的属性（黑洞威力、活跃期时长、观测率等）才使用按纪元展开的来源表。中间量、常数、状态量保留正常数学表达；购买数量不提供虚假展开。游戏物件叶节点才有定位。
- 深空探测直接引用具体目的地；天体公式目录只含有实际效果的40项与5项分类奖励。未知量不填猜测的单位倍率。
- 轨道升级价格=初始价格×增长率^购买数量；增长率=初始增长率^(指数加成乘积)。八轨道基础值单独展开，指数来源分纪元。
- X 的真空与完全衰变效果可在对应属性的来源表阅读，非永久满配常数；X尚未接入动态模拟。

## 控制面板与口袋

- 单一模拟会话、配置和控制器。只显示一个面板时复用原组件；桌面同时显示同一页时由 shared-panel-view.js 投影第二视图，转发操作并同步控件、图表及快照，不创建第二套模型。
- 投影视图使用独立 DOM ID；主组件拥有事件处理、模型状态及求值。关闭时停止同步、解除订阅；手机快捷跳转关闭口袋，防止覆盖目标页面。
- 页首编号与功能标题独立；I–X 外部标题保持相同层级。分析计算器以独立工具区布局，不伪装为游戏纪元。

## 验证

- tools/build-html.cjs 生成 HTML；测试脚本覆盖模型、时间边界、预测、语言、公式索引及主/口袋展开、真实定位、移动端布局。
- 公式审计检查所有目录可达、无缺失引用、规范效果 ID 和三语言渲染；工程性能及旧基准见 [模拟引擎审计](SIMULATION-ENGINE-AUDIT.md)。
- 当前数学定义与证据边界分纪元记录在 doc/README.md；原始观察与拟合在 research/doc/modeling，不将录像快照当默认配置。


### Independent calculator multi-cycle preview

The former 150-cycle interval diagnostic is disabled for the global 50ms scheduler (global-50ms-revalidation). The two Freeze analysis calculators previously shared an opt-in, default-off diagnostic. Each worker slice tries at most three eligible singularity reset anchors, stopping after an accepted estimate. The anchor is cloned; the estimate is returned as diagnostic metadata only. Interval endpoints are not full resume snapshots and must not be committed to the simulation. All current events, elapsed time, Genesis rows and Freeze results use the global 50ms fallback. The old map and its parity tests remain for later revalidation. The main simulation does not request this diagnostic. The prediction assumes the current model order: automatic feed before element synthesis.


### 基础时钟作用域（2026-12-09）
网页原初宇宙、原初宇宙-星图全解锁与历史原初案例采用老玩家特典的精确倍率；正常宇宙及正常继承预设固定基础流速1。生产时间流速及播放速度为独立乘区。主模拟入口统一补全缺省基础时钟后再分派至创世或低阶内核，避免父层默认1而子层默认2.53。显式 timeFlow 参数仍可供独立时钟对照测试使用，不是正常宇宙的老玩家特典。

### 快速计算重建（2026-12-09）
固定e306单周期内核复用正式OGOrbitalRules.dustReward，保持原50ms递推；20周期含/不含成就全状态及事件对照通过。多周期研究包络的星尘上/下界及元素购买阈值已同步截断奖励；仍仅作为诊断，不提交区间端点。旧genesis-cycle-round等独立解析近似的无限星尘反馈和时序需重推，不能当成主模拟等价快速计算。当前可从主模拟固定快照开始逐事件构建长区间，遇到元素、黑洞强化、相位、创世等边界退回精确结算。


### 全局50ms调度与购买请求（2026-12-11）

统一的是结算边界，不把所有纪元的数据结构合并成一个巨型文件。supernova.js 每次调用 childDriver 精确推进一tick，在 orbital.js 的 beforePurchases 回调完成IV生产；随后低层FIFO/自动购买、II手动/自动星图、III手动/自动元素、IV手动/自动购买，再经V onPurchaseBoundary 处理起源请求。父层停止谓词读取已完成生产和购买的快照。自动化在该边界执行，已结算的重置不再使用旧峰值。
features/supernova.js 管理单一 purchaseRequests 调度集合：branch 识别购买命令并按目标去重调度，播放循环按tick消耗，回放到旧快照/重启清除队列，暂停不消费；相同请求不累积。同一结算窗口的同目标请求合并，正常HUD刷新250ms与基础tick独立；成功请求带 requestId，只有成功才取消未来预测；请求处理不重置 novaDebt。旧显式 manual 零时长命令仍可用于受控实验和非购买交互。
progression.js LEGACY_CYCLE_ENABLED=false：旧周期图和区间诊断不参与新时序的正式计算；高阶/冻结工具使用50ms回退，速度需要重新基准测试。旧研究文件不删除，但历史误差统计不代表新内核精度。新增 model-global-tick / web-purchase-queue 验证生产后扣款、峰值、请求一次性、失败、暂停及恢复、分段一致。详见 SIMULATION-RULES.md。


### 手动大重置：全局 50ms 请求调度

- 播放 UI 将手动大重置和迸发加入原有购买请求队列，不直接调用零时间快照变更；暂停时请求等待恢复后的首个游戏步。
- 每个游戏步只消耗一次当时的请求批次。全局按请求到达顺序保留第一条手动大重置（坍缩、超新星、奇点、创世、大冻结），即使失败也占用该帧唯一手动大重置名额，其余请求丢弃、不顺延。
- 迸发不是大重置，拥有独立的单次请求名额；购买队列及其顺序、资源条件、自动化规则和网页播放时间累积公式保持不变。
- 手动命令在本帧产出、购买结算后检查实际条件；上层能量达标的快照仍保留给原有上层自动化。成功手动重置后同类型自动重置不得在该帧重复结算。游戏原有创世连锁、创世伴随自动冻结不视为第二次手动请求。
- 原初宇宙首次创世也在游戏步边界终止模拟；暂停时点击不再直接截断时间轴。
- `manualResets` 是正式逐帧接口；`manual` 的零时间接口仅保留用于明确的快照操作、旧测试和离线研究，不能用于模拟玩家连点效率。

### 预测分支与固定随机

- 时间轴拖动只定位已结算帧，取消未执行的手动请求，但保留当前分支的未来帧、事件和图表采样。超出已计算范围时钳制到最后结算帧，不保留异步跳转目标。播放从当前游标读取缓存；预测范围延长只从末尾追加。实际变更才截断未来；废弃分支不能通过拖动恢复。原初终止事件也可从历史重放，但不允许越过终止帧。
- 自动化与下一宇宙配置改变时，以当前已结算帧为起点重算；成功手动购买/大重置在实际50ms结算后使未来失效，失败请求只消费一次。保留分支点既有事件。
- 宇宙特性采用固定种子（默认1），随机状态和保底计数随快照保存；回退、分段预测、重新播放均沿用同一序列。
- 案例模式仅禁止修改自动化开关，分类标签与解锁说明仍可浏览。

当前为单一有效时间线的增量缓存（历史帧＋事件＋当前有效预测），不是保存所有废弃分支的版本树。滚动历史仍遵循一小时保留策略，刷新页面不持久化模拟快照。
