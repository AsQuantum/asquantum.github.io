# 层级模拟内核与 IV 接入契约

本次为结构重构，不改变已有 I–III 数值模型。IV 黑洞仍是独立研究模型，尚未接入连续模拟。原版未定的奇点奖励、保留项、捕食、辐射、视界试炼与结算优先级不能以代码架构替代证据。

## 所有权

| 层级 | 局内升级 | 局外升级 | 普通重置 | 特殊重置 |
|---|---|---|---|---|
| I / II | 轨道购买、强化、重力井 | 星尘、星图与星座 | 引力坍缩 | 由 III 异常天体控制 |
| III | 新星核经济、元素 | 超新星纪录、里程碑、异常天体奖励 | 超新星 | 异常天体进入、退出、完成 |
| IV | 黑洞质量、威力、捕食、辐射、黑洞强化 | 暗物质与暗黑研究、试炼奖励 | 奇点（待接入） | 视界试炼（待接入） |

临时机制独立于购买等级：核心过载与铜触碰相位在已实现的坍缩、超新星重置中继承，按新上限限制；日食清零。更高层真实继承范围以后由实际游戏证据确定。

## 模块

- models/progression.js：不含游戏数值的公共运行层。purchase 原子购买、childDriver 下层推进/续算/重置、dispatch 命令分发、forecast 注册/调用。
- models/orbital.js：I 的 0.1 游戏秒生产内核，I/II 购买和坍缩兼容入口。批量购买热路径、宽指数运算和轨道事件时序保持原有实现，避免引入额外通用抽象的开销。
- models/supernova-progression.js：III 的价格、解锁、元素效果、超新星收益与记录、初始状态、向 I 的效果映射。
- models/supernova.js：III 的状态推进器，使用统一坍缩事务、超新星事务、挑战进入/退出/完成和命令表；仅在边界推进下层，不直接操作 DOM。
- models/blackhole.js：IV 独立公式模型，暗物质强化已使用共享购买事务；未来 IV 编排器使用相同下层契约。
- models/forecast-worker.js / ui/forecast-runner.js：HTTP Worker 和 file: Blob Worker 共用模型注册表。界面与预测沿用既有可序列化快照，避免双实现。

## 下一大层的接入方法

父层可调用 OGProgression.childDriver(SupernovaModel.simulate, optionsProvider)：

1. advance(snapshot, seconds, predicate, overrides)：推进下层到指定时间或父层事件边界。III 的 stopCondition 接收完整 III 快照，触发时返回 halt='external'；若在生产 tick 达到边界，在 III 的后续自动重置前返回。父层应使用纯谓词，不能在谓词内改变状态。它是本模拟器提供的顺序契约，不是已验证的原游戏 IV 优先级。
2. resume(snapshot, overrides)：以新配置重新获得当前快照，不清除购买状态。
3. reset(snapshot, {initialState: patch, ...options})：调用下层真实重置入口。III 的 initialState 叠加到 SupernovaModel.initial(...) 的默认进度；必须由父层显式列出需要继承的 III 字段，不要把旧完整快照当作 initialState。resetFrom 仅用于核心临时状态的继承。IV 奇点清除/保留哪些字段待取证，不能用本测试的合成保留策略当作实装。

父层通过 higherEffects 传递具名乘区：
- energyFactors、speedFactors、timeFactors：[[key, multiplier], ...]；在各自乘区中组合，原有星图/元素效果不被覆盖。跨阶段发生变化时，父层应在事件边界分段并重新提供效果。
- dustMultiplier：星尘奖励乘数；novaRewardMultiplier：新星核奖励取整之前的乘数。
- 时间流速的高层因子参与下层生产以及 III 上限/挑战年龄。现有 III 超新星计时仍按原口径使用基础时间；IV 专有计时口径需另验。
- 这些是可调用并经合成参数测试的接口，不代表 IV 的具体数值、加成名或重置策略已实现。高层实际效果还需补齐 UI 乘区本地化。

命令及快照：UI、实时播放、预测 Worker 使用现有平面快照（避免本次迁移破坏回放）；未来可在 IV 外层增加独立的 blackhole 状态，向下提供 effects、reset policy 和事件边界。Worker 参数只能是可序列化数据，stopCondition 由父层模型在 Worker 内构造，不从页面传函数。

## 回归

test/model-progression-parity.cjs：使用重构前原始模型输出记录的 15 组完整快照/事件 SHA-256，要求全部完全一致（包括最优路线、手动购买、坍缩、超新星、挑战完成和退出）。test/model-layer-boundary.cjs：父层边界、优先拦截、显式重置、续算、合成高层效果、原子购买及注册表。test/web-layer-forecast.cjs：本地文件与 HTTP Worker 对同一模拟请求的完整结果与本地主线程逐字一致。旧浏览器测试 web-forecast-worker / web-shared-simulation / web-unified-simulation 在重构前独立副本已复现相同断言失败，另列待处理，不视为本次引入。

## 浏览器回归修复（12-05）
普通物件选择与窗口显示分离：I 核心/能量来源、II 星座及 IV 选择不调用 open；关闭、自动化、模拟和公式四种窗口状态保留，公式标签在打开时展示最新当前选择。新增 web-selection-visibility 回归。旧 web-forecast-worker 测试的主线程 monkeypatch 无法控制异步 Worker 且使用已弃用的 snStartCap 配置；保留 HTTP Worker 实际请求和最新请求检查，将原 seek() 的历史裁剪提取为 OGTimeline.trimHistory 并使用长时间确定性快照测试。web-unified-simulation 的路线时间按当前流速换算，边界测试降低播放速度防止跨越多个阶段。web-shared-simulation 的超新星测试数据改为实际到达 e50 上限、补齐历史峰值，连珠选择使用自身标题，图表在实际共享模拟窗口打开后验证；回放切换使用现有 case 模式而非旧独立轨道会话，输出检查对应现行 12 个指标。三项旧测试已通过；未修改生产、购买或重置数值模型。
