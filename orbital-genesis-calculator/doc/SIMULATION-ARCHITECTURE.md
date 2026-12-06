# I–IV 共享模拟内核与后续层接入契约

当前连续模拟已实现 I–IV。V、VII、VIII 的旧版独立计算器只用于理论计算，尚不是连续模拟层；VI 等后续层未接入。工程结构不等于已证明原版全部数值。规则的证据状态及自动化最终表以 `SIMULATION-RULES.md` 为准。

## 职责与目录

| 模块 | 职责 |
|---|---|
| models/wide.js | 通用宽指数数值与有界缓存；独立于 I |
| models/progression.js | 基础 tick 常量、原子购买、下层推进/续算/重置、命令与预测注册表 |
| models/orbital-data.js / star-data.js | I/II 数据 |
| models/orbital.js | I/II 生产、购买、坍缩、手动命令、快照；热路径保留确定性数值顺序 |
| models/supernova-progression.js | III 元素、价格、前置、奖励、记录、效果映射 |
| models/supernova.js | I–IV 当前共享推进协调器（历史文件名）；负责跨层边界、III/IV 重置协调、调用下层生产 |
| models/blackhole-data.js | IV 研究与试炼数据唯一来源，模型、公式和 UI 共用 |
| models/blackhole.js | IV 自身状态、资源、经济、效果、奇点条件与结算、试炼资格、阶段计时与自动购买 |
| models/legacy-genesis.js | V/VII/VIII 独立计算器纯数学，不依赖页面 |
| simulation/ | 会话、时间轴、配置及自动化偏好；不实现游戏生产 |
| features/ | UI 事件与状态投影；旧版独立计算器的 DOM 适配 |
| formulas/ | 用语言键与模型数据构建公式展示，不代替结算 |
| ui/ | 共享组件、控制面板、图表、公式窗口、Worker 适配 |
| i18n/ | en-us / zh-cn / jp 语言词典；模型不依赖翻译 |

## 重置所有权

| 层级 | 局内升级 | 局外升级 | 普通重置 | 特殊重置 |
|---|---|---|---|---|
| I / II | 轨道、强化、重力井 | 星尘、星图、星座 | 引力坍缩 | III 异常天体 |
| III | 元素合成 | 新星核、记录、里程碑、异常天体奖励 | 超新星 | 异常天体进入、退出、完成 |
| IV | 黑洞强化、质量/捕食/辐射 | 暗物质、研究、试炼奖励 | 奇点 | 视界试炼 |

各层拥有自己的资格判定和自身经济事务，协调器只清除/继承下层字段、分发命令、维护边界。核心过载和铜触碰相位按已采用的继承规则处理。不要用 UI 推荐文字或历史峰值替代本轮结算条件。

## 时间与跨层接入

- `OGProgression.TICK_SECONDS = 0.05` 基础宇宙秒；现实模拟时长 = 基础秒 / 原初宇宙流速。回放倍速只推进显示时间。
- 内部时间倍率决定每帧生产量，不改变基础 tick 数；坍缩/超新星/奇点计时用基础时间。UI 刷新 150ms，与数值结算独立。
- IV 质量在同一基础 tick 网格累计；其生产效果按至多 0.5 基础秒及相位/自动化事件边界刷新。不要增加精度损失换取速度。
- III 天花板按各分段实际倍率累计；父层 stopCondition 读取候选基础 tick 的完整 IV 投影。
- 父层可调用 `OGProgression.childDriver(SupernovaModel.simulate, optionsProvider)`；advance 推进到时间或纯谓词边界，halt=external 优先于下层后续自动重置；resume 只恢复，不重置；reset 使用显式 initialState 继承策略，resetFrom 仅用于临时状态的继承。
- higherEffects 的 energyFactors、speedFactors、timeFactors 使用具名乘区；dustMultiplier、novaRewardMultiplier、productionExponent 组合；独立 energyHardCap 取最小非空值。跨层加成不得覆盖另一层上限。尚未为 V 定义实际继承表，需取证后实施。
- 当前共享协调器仍位于 supernova.js，IV 尚未变成独立完整 childDriver 层。后续接入 V 时可把协调器进一步泛化，但不能为了抽象而每 tick 重建所有层，也不能将 V 的研究数值写入 I/III。

## Worker 与快照

主线程、HTTP Worker、file: Blob Worker 使用同一模型及数据；预测参数可序列化，函数谓词在模型内部构造。预测与回放独立，分支作废旧预测；IV 播放使用已计算的 Worker 快照，避免重复计算；图表抽样不决定结算。控制面板和 HUD 订阅同一发布帧。

## 回归与性能

- model-base-clock：基础时钟、外部倍率、相位积分、父层边界、独立硬上限。
- model-layer-boundary：续算、重置、原子购买、父层加成。
- model-blackhole-integration：四阶段 192 组合、24 精确边界、初期奇点和初期购买。
- model-progression-parity：15 组当前基础时钟模型快照/事件哈希；旧快照保存在 progression-parity-pre-base-clock.json，不将历史与现行规则混为一谈。
- web-layer-forecast：file/HTTP 与主线程完全一致；web-iv-automation：真实模型帧、开关、UI节奏及60x回放。
- tools/benchmark-simulation.cjs：5 组固定场景速度和完整输出哈希；tools/test-suite.cjs：可选前缀批量测试（Windows子进程隐藏窗口）。

## 浏览器回归修复（12-05）
普通物件选择与窗口显示分离：I 核心/能量来源、II 星座及 IV 选择不调用 open；关闭、自动化、模拟和公式四种窗口状态保留，公式标签在打开时展示最新当前选择。新增 web-selection-visibility 回归。旧 web-forecast-worker 测试的主线程 monkeypatch 无法控制异步 Worker 且使用已弃用的 snStartCap 配置；保留 HTTP Worker 实际请求和最新请求检查，将原 seek() 的历史裁剪提取为 OGTimeline.trimHistory 并使用长时间确定性快照测试。web-unified-simulation 的路线时间按当前流速换算，边界测试降低播放速度防止跨越多个阶段。web-shared-simulation 的超新星测试数据改为实际到达 e50 上限、补齐历史峰值，连珠选择使用自身标题，图表在实际共享模拟窗口打开后验证；回放切换使用现有 case 模式而非旧独立轨道会话，输出检查对应现行 12 个指标。三项旧测试已通过；未修改生产、购买或重置数值模型。
