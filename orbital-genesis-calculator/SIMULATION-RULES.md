# Simulation and future charts

> 当前有效规则以末尾“最终四阶段自动化规则”、初期自动化特例与时钟契约为准。此前按时间记录的假设、过期规则仅供研究溯源，不应作为现行实现规范。
- Present simulation has priority over forecasts; predictions must never pause playback or reset the playback clock.
- Forecasts are independent snapshots: cancel superseded work and discard stale results.
- On a state change replace only the current instant, preserve earlier history (at most 60 minutes), discard the old future and rebuild incrementally.
- Forecast computation uses worker batches or bounded frame slices; chart sampling and painting use cancellable frame jobs.
- Apply to every simulation view, including stopped playback, manual actions, automation changes and horizon extensions.
- Starless Night reward counts owned star-chart nodes, including Polaris (0–37), not completed constellations or orbital types.

- Keep the previous completed curve visible until the replacement is fully rendered; swap atomically, with the live cursor independent.
- Reuse the forecast worker and scale its batch size with playback speed. Maintain a lookahead buffer; never wait for it in live playback.

- Live custom simulations now advance an independent snapshot with the model 0.05 game-second tick and accumulate elapsed-time debt rather than substituting forecast frames. Committed intervals replace speculative chart samples. Forecast extension is bounded by current time plus the configured window; the worker refill is independent of animation frames.

## Initial automation
Initial automation settings are independent of game automation. Before each corresponding game unlock, the initial switch supplies the operation; after unlock, only the game switch controls it. Challenge automation is a research-only strategy with no corresponding game unlock. It enters at the recommended cap gate, not the earlier unlock gate, subject to the existing first-nova prerequisite. No forced full star chart or star recovery exception. Automatic collapse yields to enabled supernova automation once the current round qualifies at e40, independent of the e45 game unlock (initial automation supplies the operation before unlock). Initial and game auto-nova both use exactly the same recommendation predicate: eligible at e40 and (reward cap reached OR 300 base game seconds elapsed). At record e45 the initial switch stops participating and only the game switch controls settlement. Exact original waiting predicate remains unverified. Game unlocks use existing node and milestone rules.

## IV Black Hole integration
- The shared I–III scheduler owns the IV state and resets. The ordinary simulation enables IV through game automation preferences; historical route cases do not. File and HTTP workers load the same pure IV model.
- Separate supernova reward ceiling from hard energy cap. First singularity changes the reward ceiling to Double.MaxValue (candidate); only Horizon Breakthrough removes the hard cap. No automatic pre-first-singularity stop threshold: the e247 video stop was manual. The after-breach recovery nova count remains provisional.
- IV mass has a 50ms physical tick with preserved fractional phase; lower production retains its 0.05 game-second tick. 2026-12-11 supersedes the old 0.5-second factor refresh: all I–VII production factors refresh on the common 50ms base grid; sampling/rendering remain independent.

- Automatic supernova milestone settlement uses the current production tick energy before automatic purchase deductions; manual supernova uses current balance. Neither uses a previous tick or lifetime peak for milestone records. Ordinary reward preview still uses the round peak. Star inheritance and automation policy are unchanged. See the following updated stardust rule.

- Supernova Si0 initial stardust = floor(0.01 × current pre-reset balance), supported by three video resets; rounding and exact basis are adopted assumptions. Si>0 sets a minimum of 10^(2×Si level): starting stardust is max(retention, minimum), per the user observation. Only the shortfall is new Silicon credit (lifetime accounting not independently verified). Inherited dust is not new lifetime earnings. First reset uses pre-settlement star inheritance, then the new record enables auto-purchases. Record is capped by the actual reward ceiling; Rebirth multiplier is max(1, record−39). The prior beforeSupernova collapse credit order remains unverified and unchanged.

- IV automation (user clarification): no pre-birth threshold, and after Horizon Breakthrough automatic nova is coupled to an automatic singularity, not an independent recovery reset. Both enabled: wait, then nova before singularity; singularity disabled: climb toward Genesis without automatic nova. The compound transaction reserves the pre-reset singularity reward; detailed accounting remains provisional. Trial automation is unlocked at black-hole birth; remove invented 300-second failure/cooldown timers. Actual failure/retry policy is unknown. Research II mutually exclusive choices persist locally after successful explicit purchases and clear on successful redefinition; absent choices are skipped. Lowest-price IV purchase priority is user-approved. Automatic burst may consume existing radiation in either phase; threshold 30 is an early observation, not universal.

- 06:12 correction: provisional post-breach compound order is singularity then nova, both rewards sampled before reset. New recording confirms automatic first-singularity waiting exists but the precise threshold is unknown; no speculative threshold implemented.

- Spin stage thresholds confirmed by UI: 25%, 50%, 65%, 75%, 90%; distinct from mass milestones and the 99.9% auto-feed stop. Existing radiation can burst in active or dormant phase, per user confirmation; automatic threshold remains unverified.

- 06:26 user-selected first-singularity priority: before the first singularity, wait once the final e306 gate is unlocked (all eight anomalies cleared), regardless of the current cap or energy. Suppress auto-nova, show first-singularity status, retain manual nova. No fixed energy threshold; exact original trigger remains unverified.

- 06:30 initial auto-singularity is a simulator convenience, independent of the game auto-singularity toggle, enabled by default and stored in initial automation preferences. Both use the same singularity recommendation predicate and require a valid singularity reward. Before the first singularity only the initial toggle applies; afterwards only the game toggle applies. First auto-singularity uses the same transaction as manual first singularity (no extra dependent nova). Final-gate priority and post-breach paired reset logic are unchanged.

- 06:33 correction (user clarification): after the first singularity and before Horizon Breakthrough, automatic nova recommendation requires the round peak to reach Number.MAX_VALUE; the III 300-game-second alternative does not apply in this interval. Manual nova remains available according to its existing reward gate. After breakthrough the existing singularity-dependent policy remains unchanged. Shared simulation frames expose dark matter balance for both wallets; format normal decimal and scientific strings without an undefined exponent. Origin is not implemented by this change.

- 06:42 user clarification: after the first singularity and before Horizon Breakthrough, both enabled automatic resets at Number.MAX_VALUE must settle singularity and one nova. Adopt the existing provisional singularity-then-nova transaction with pre-reset reward snapshots; exact original order not independently verified. No change to first singularity or single-toggle behavior.

- 06:54 user clarification: the initial auto-singularity also couples to enabled auto-nova; reserve the pre-reset reward and III ceiling, settle singularity then nova provisionally, and preserve manual standalone resets. Research I uses four vertical chains: j >= 4 requires j-4, in addition to mass and cost. All purchase paths and UI share this rule. IV follows shared frame publications rather than its old 350ms poll; simulation tick is unchanged.

- 06:59 IV playback: mass growth already uses primordial time flow and active power in simulation time; display speed only advances the timeline. IV playback consumes worker-computed future frames instead of repeating the same calculations on the main thread. Manual/automation branches invalidate future state; if the buffer is empty, playback waits for computed frames rather than fabricating growth. The phase dial tracks remaining/full phase duration including extensions: dormant fills clockwise from empty, active empties counterclockwise from full. No change to the mass coefficient or 50ms settlement grid.

- 14:57 status and sampling: before first singularity, preserve each actual 50ms game settlement frame after final anomaly completion; no forced jump to the horizon. Singularity eligibility uses the current round peak comparison with Number.MAX_VALUE rather than a logarithmic tolerance. After birth and before breakthrough, show the horizon-wait status while below cap; during anomaly or trial, show challenge pause and suppress nova recommendation. Neither production multipliers nor reset reward formulas are changed.

- 2026-12-06 15:01 correction: initial auto-singularity is not handed off merely at black-hole birth. Use the provisional mass gate e1 (current or recorded peak), shared by game automation availability, initial takeover and the scheduler. Both toggles retain independent preferences and the same recommendation predicate; no automatic reset from both switches. Exact original auto-singularity unlock is not directly established by the available screenshots; stage 1 evidence explicitly establishes auto-upgrades and auto-feed. This supersedes the earlier birth-based handoff.

- Shared UI cadence: 250 ms wall-clock (4 Hz; Dec11 matching observed HUD cadence) for dynamic I–IV panels, HUD and current formula readouts. HUD consumes the same published display frame instead of polling separately; seeks and explicit immediate non-purchase operations still publish immediately; scheduled purchases settle at the next game tick. Pure visual orbital motion may remain RAF-driven. Mathematical settlement remains 50 ms game time, independent of rendering and playback speed. First-singularity handoff e1 remains provisional; the long video has no exact unlock frame, while an earlier controlled screenshot already shows game auto-singularity available at mass e1.60.

- 2026-12-06 15:16 correction: the user directly read the original UI “在首次到达奇点后解锁”; game auto-singularity unlocks at first singularity, irrespective of mass. Retract the provisional e1 handoff. Before the final III gate e306 is unlocked (all eight anomalies completed), keep ordinary moving supernova reward ceiling and normal recommendation even after the first singularity. Enable horizon-mode supernova only once both first singularity and the final gate are satisfied; thereafter retain the existing pre-/post-breakthrough rules. This ceiling/recommendation interpretation is a modeling choice based on the user’s observation of the waiting status, not a separately measured cap-transition frame. The physical energy hard cap and singularity eligibility remain independent of III gate completion.

- 15:27 direct video correction: the moving nova reward ceiling is independent of first singularity, final anomaly completion and Horizon Breakthrough; remove their forced jump/freeze at HORIZON_LOG. At 49:30 final gate e306 is unlocked while cap is e274.3; after breakthrough at 50:05 energy e325 and cap e279.4. Keep existing III cap growth, gate limits and over-cap formula. Automatic trigger-mode transition is not established by the HUD wait label alone; leave it unchanged pending further evidence. Repeated HUD currency observations support singularity before nova but do not establish a single settlement tick or pre-reset reward snapshot.

- First auto-singularity: rename the initial automation label only; handoff remains first singularity. Add independent simulator-only fast burst in Void automation, default off, available after birth, threshold radiation >=1 (both phases), no mass gate. Fast threshold takes priority if both burst switches are on; original normal automation unchanged. Parent scheduler shortens the dormant segment near the threshold. Video HUD refresh transitions strongly support delayed singularity-then-nova with intermediate production; exact delay and reward snapshot unresolved. Current same-timestamp model transaction retained pending confirmation.

- 15:51 user-selected rule: auto-nova uses ordinary recommendation below Number.MAX_VALUE, and yields to singularity at or above it even when auto-singularity is off. Check current settlement energy including the same-tick pre-purchase snapshot, not a historical peak. Do not use the final anomaly gate or predict future energy. Auto-singularity is standalone; no reserved nova payout. Subsequent nova must meet its own normal condition after fresh production. Existing singularity recommendation, manual reset and moving reward cap remain unchanged. This replaces the previous joint reset and final-gate wait assumptions. Original internal timing is not independently proven.

- 2026-12-06: user-selected shared automatic big-reset cooldown of 1 base game second for supernova and singularity. Both initial and unlocked automation paths must satisfy the common cooldown as well as their existing recommendation and priority rules. Successful manual or automatic supernova/singularity starts the common timer; manual resets bypass its guard. Store remaining base game seconds in each frame for exact resume and flow changes. Production-only multipliers and playback speed do not modify the base-game-time constant. No additional cooldown on collapse or trial operations. Shared timer scope and manual-reset restart are modeling choices, not independently proven original-game internals.

- 2026-12-06 cooldown withdrawal: remove the provisional shared 1-second auto-nova/auto-singularity cooldown at user request. Existing independent recommendation, energy priority and settlement rules unchanged; no new overcharge clamp. Collapse audit only: active initial or native auto-nova reserves an eligible e40 round; prior test/model-initial-recommended.cjs explicitly checks waiting before e45 and after e45, and clears on disabled effective nova if no singularity wait. Native collapse takes over at node 11 or record e40. No collapse logic changes. Older engineering note about waiting with auto-nova disabled at e45 conflicts with current tested user-selected implementation and remains an original-game verification question.

- 2026-12-06 initial nova availability and collapse priority correction: before record e45, initial auto-nova is shown locked whenever the manual nova reward is unavailable (including challenges); its saved preference remains configurable, and execution still uses the existing e40 plus cap-or-300-game-seconds recommendation. It does not reserve a collapse round merely because it is enabled or eligible. When both are recommended at the same settlement, the existing nova-first scheduling and beforeSupernova credit remain. From record e45 native nova unlock onward, normal automatic collapse waits for supernova independently of either nova switch and of the current round energy; challenge, route and existing singularity-priority exceptions are preserved. Initial nova is marked taken over. This supersedes the earlier enabled-initial reservation and switch-off release rule. User-confirmed native wait with auto-nova off; waiting below e40 is the chosen implementation of the permanent e45 gate. No new cooldown.

- 2026-12-06 initial automation terminology: initial preferences represent temporary unlock/lock, not native automation running/stopped. Show Locked when the initial preference is off or current eligibility is absent, Unlocked when active, Waiting when applicable, Taken over after native unlock. Preferences remain independently configurable. Restore pre-e45 collapse yielding only when initial nova is enabled and the current round qualifies at e40 (subject to existing eligibility/priority). Post-e45 permanent native collapse reservation remains independent of its automation switch. This supersedes the prior no-initial-reservation rule; recommendation predicates unchanged.

- Initial automation: dynamic nova lock below e40 and temporary collapse reservation only when its preference and eligible round are both true. Native e45 reservation stays independent of game nova switch. Fast radiation burst moves to initial preferences, migrates old setting, stays an independent optional helper after birth, no e3 handoff imposed; native manual burst requires radiation >=1 in either phase, native auto burst unchanged. Recommendation audit separately recorded; no formula changes.

- 2026-12-06 base clock correction: 0.05 base universe seconds per settlement at 1x, external primordial acceleration changes only wall duration (0.05/timeFlow); internal production multiplier determines per-tick production dt (0.05*displayFlow), not tick frequency. Collapse, nova and singularity record clocks use base seconds; preserve separate roundProductionTime for existing production effects. Shared IV mass tick remainder and factor-refresh boundaries use base seconds, including resume. Manual collapse does not promote production multipliers into external flow. 1x vs 2.53x equivalent elapsed base-time regression matches I-IV. UI cadence independent. This is the adopted modeling clock convention; exact original orbital tick is not independently proven. No recommendation or cooldown changes.

## 2026-12-06 最终四阶段自动化规则（用户确认）
本表替代此前矛盾的阶段条件。e306为动态超新星奖励天花板的最高指数；视界突破前另有 Double.MaxValue 物理硬上限，视界突破后解除 IV 自身硬上限，保留现有超额奖励。所有奇点条件以本次结算能量达到Double.MaxValue为前提，视界突破以研究购买为准，时间为基础宇宙时间。

|阶段|超新星推荐|自动超新星（条件及显示）|奇点推荐|自动奇点|
|---|---|---|---|---|
|首次奇点前、所有关口开放前|5min或上限|按推荐运行|—|未解锁|
|首次奇点前、所有关口开放后|5min或上限|等待首次奇点；初次自动奇点接管时显示在视界前等待|E≥Max|正式自动奇点未解锁；初次自动奇点独立配置，E≥Max时解锁，E<Max重新锁定|
|首次奇点后、视界突破前|5min或上限|普通阶段E<Max运行，E≥Max在视界前等待|E≥Max|30%或2s；运行中|
|视界突破后|5min或上限|自动奇点开：等待下一次奇点；关：向创世攀升|30%或2s|30%或2s；运行中|

常规游戏等待状态共用跟随循环（以下初次自动奇点特例除外）：奇点成功→独立重新生产→达到5min或动态奖励天花板→执行一次超新星（实际峰值过充结算）→重新按当前阶段及能量判断等待状态（视界突破前 E<Max 恢复普通运行；突破后恢复等待）。恢复机会尚未消费且超新星开关开启时，自动奇点不得抢先结算；无固定冷却、无预留奖励或同帧联合结算。自身正式自动化关闭显示已停止。推荐显示独立于自动执行。高指数过充是已有模型外推，非原版精确实测。所有关口开放前不显示奇点推荐，初次奇点手动仍保留原资格，未完成全部关口的初期自动奇点不执行。

### 模拟器专用：初次自动奇点（与初次自动超新星独立，非原版正式自动化）
- 保留开关及其保存偏好。所有关口开放前不可用；开放后实时检查本次结算能量 E≥Double.MaxValue，低于 Max 则重新锁定（不清除偏好）。
- 解锁且开关开启时接管、超新星显示“在视界前等待”，执行一次首次奇点；随后独立生产固定 1 基础宇宙秒（2.53 倍外部流速下约 0.395257 现实秒），不检查 5min/奖励天花板推荐，执行一次超新星。奖励采用新一轮实际能量；若不足 e40，按零奖励结算（模拟器强制执行的边界假设，非原版验证）。
- 特殊恢复期间禁止正式自动奇点抢占，不受普通自动超新星开关控制；完成后移交常规自动化。正式自动奇点原版解锁条件仍为首次奇点；特殊待结算标记随模拟帧保存与恢复。手动首次奇点不触发此特例，沿用正常跟随规则。此段替代上文所有初次自动奇点旧时序。

44:28–44:45连续暗物质结算现实周期约0.767–0.774s，基础约1.94–1.96s；突破后50:10–50:24约0.7974s，基础2.0175s。理论2/2.53=0.790514现实秒，HUD与30%分支使其只能作为近似支持。最终保持突破后30% OR 2s，不改为仅30%。七组模型、浏览器、Worker回归通过；补充浏览器逐项验证等待首次奇点、视界前等待、等待下一次奇点、向创世攀升、运行中、已停止。未commit/push。

- 四阶段逐项审计：修正关口未全部开放时提前显示奇点推荐、视界突破前恢复超新星后低能量等待标记残留。192组模型组合、24组精确边界组合（30%、2s、5min、动态上限）及32组真实模型帧浏览器状态组合通过。首次自动奇点1s特例仍独立；推荐、执行及显示状态分开验证。未提交。

### 模拟器专用：初期黑洞自动购买
- 独立初期偏好 blackholeBuy，默认开启；IV 首次奇点前锁定，IV 解锁后可按已开启偏好自动购买黑洞强化及暗黑研究。
- 各自移交：峰值质量达到 e1 后强化仅服从正式强化开关；达到 e2 后研究仅服从正式研究开关，初期购买显示已接管。正式开关关闭不由初期逻辑补买。
- 复用正式购买的低价优先、价格、研究质量门槛、前置研究及二选一路线规则；不提前解锁自动捕食、辐射迸发或其他自动化。案例回放禁用此选项。

## 2026-12-06 全模拟工程审计
- 基础时间流速只决定 50ms 基础结算对应的现实时间，元素/星图/异常/高层效果只改变每帧生产量。输入最高100x限制不再误截断元素时间倍率。
- 动态超新星天花板按实际分段倍率累计，不能用当前倍率回算过去；父层提前停止谓词读取候选帧的 IV 质量和时间。两个独立硬上限取较小值，视界突破仅解除 IV 自身限制。
- 数值实现与模型、Worker、UI 的边界见 doc/SIMULATION-ARCHITECTURE.md；性能基准见 doc/SIMULATION-ENGINE-AUDIT.md。没有新增大重置共享冷却，四阶段规则和首次自动奇点1s特例不变。

- 2026-12-06 工程规则：累计奇点 `totalSingularities` 位于完整模拟快照，不等于 IV 局内 `blackhole.singularities`。成功奇点同时增加两者；未来高层重置可显式继承累计、清除局内。模拟时长以整数基础 tick 预算限制，避免浮点相减损失末尾一帧。任意分段的浮点状态逐位一致性尚未完全证明。

- 2026-12-06 过载继承修订（用户暂定，原版待确认）：超新星（含首次奇点后的补偿超新星）将核心过载充能清零至 ×1.00；保留 Cu/Li/K 等级及自动触碰相位、累计次数。坍缩、奇点、非日食挑战暂维持原有继承逻辑，日食仍强制禁止过载。单次触碰收益、充能、衰减与频率不修改。


## 2026-12-11 全局50ms结算顺序

用户选定的模拟规则（不是已独立测得原游戏全部内部顺序）：计算系数→生产→购买→自动化→提交。所有纪元共享基础50ms；原初倍速只改变现实tick间隔。每步用已提交的上一状态计算黑洞威力、质量效应及内部生产流速；I计算铜触碰次数、过载、连珠、井和公转次数，再结算核心脉动、点击、轨道库存、能量、被动星尘及峰值；IV在首笔购买前完成质量/辐射积分。生产前后、购买前的能量快照独立于余额。低到高的轨道结算不允许一tick穿透多级生产链。
购买按I轨道/强化/井、II星图、III元素、IV吸积盘/强化/研究、V起源升级处理，同纪元手动请求先FIFO、自动购买后执行；自动起源反复购买仍属于创世内部事务。生产所得可在本tick消费，新加成下一tick进入生产。UI购买请求按物件身份在同一tick内去重，暂停时等待恢复，已开始的tick不会被插入请求；拖动回放、重开、切换会话清除旧请求。余额不足或失去资格时拒绝，不反复重试。成功请求才废弃旧预测，不清空播放时间债务。
自动化在购买后检查：父层创世目标优先返回V–VII处理；IV奇点优先于III超新星；独立重置之后不得沿用旧峰值。试炼、迸发和异常/坍缩继续使用各自资格规则。重置自身的奖励、继承、自动捕食、元素合成等保持原事务；新规则不把这些拆成虚构的额外tick。已有零时长显式manual接口保留给受控实验及非购买操作（触碰、重置等）；并非所有UI输入都改为队列。旧版自动冻结的零时长恢复规则也暂保留。
旧500ms段首乘区加速器及150周期诊断不再向正式模型提交或展示可用预测，待按新时序重新验证；先使用严格50ms回退，不宣称高阶加速仍等价。此前录像中e120可作为生产后、购买扣款前能量的候选观察，但UI异步刷新可能产生同样读数。

- 2026-12-13: inherited e100 record immediately enables e40/e45/e78 native automation; initial switches cannot override unlocked native switches. IV purchases use inherited highest mass for e1/e2 handoff; physical phase remains inactive until first local singularity. Primordial IV purchase eligibility begins when IV is born.

## 2027-01-02：首次奇点后的自动化恢复

- 原始 OGEngine ElementUnlockedFn（13829）：元素 feature 8 已解锁、异常数量和前置元素等级满足；req=-2 的银 Ag、金 Au、铀 U 必须生涯累计奇点次数 > 0。模型、合成按钮、公式统一条件。function_401（58749）逐次扫描源表 22 元素，最便宜者优先，同价保留源表顺序，每次自动化最多 200 次。
- 原始 DoSingularityCore（20118）及 function_69（17281）保留超新星累计收益与次数，重置新星核钱包和未继承元素，捕食剩余钱包。不应清空累计收益或强制立即超新星。function_44（14539）正式自动奇点由当前宇宙奇点次数 >=1 或起源自动化权限解锁；首次自动奇点是网站提前接管。正式自动超新星另有累计 10 次或纪录 e45 的解锁条件。
- 网站专属初期自动异常天体：原版 AnomalyRecommendedFn（66769）仅给推荐，并非自动进入。旧网站在首次奇点清空钱包、尚无下一次超新星时会抢先进入挑战，原版在异常内禁止超新星。现在无元素继承且启用自动超新星时，延后初期自动进入至本奇点周期已有一次超新星；不改变手动挑战和原版重置条件。
- 从零、2.53 原初宇宙全自动，60s 连续恢复旧：4080s 快照首次奇点（异常未全完，金误解锁导致暗物质162），随后在最后一个异常挑战内，核心及元素零。修改后：首次奇点 4512.628s、首次暗物质3、全部异常已完成；4740s 快照 H3/He3/C2/O2/N2/Li2/Ne1/Na1，第二次奇点后未继承元素归零属正常。无外部手动输入的网页模型实测，非游戏实测。
- 首次自动奇点：原初四种初期/正式开关组合实测，首次仅受初期控制。浏览器在已有自动奇点预测时关闭初期开关，旧预测清理，实际播放没有首次重置；重载保存和正式/初期独立通过。未复现关闭后仍首次结算的现象。
- 旧星图四阶段605.929s使用无坍缩历史软上限模型。旧第二阶段 e27.7843、倍率4、收益313；原始 CollapseKnee（15635）在一次生涯坍缩后软上限 e19.5，同能量同倍率收益75。旧购买门槛无法复现。新局部最优九阶段746.581s（网页12:27.024），37/37星点、四语言网页回归通过。未证明全局最优。
- 专项通过：model-first-singularity-recovery.cjs、model-blackhole-integration.cjs（192组合等）、model-purchase-first-priority.cjs（28元素、560接管组合）、web-iv-automation.cjs、web-first-singularity-switch.cjs、web-source-star-route.cjs、build-html --check。未 push。

### 18:48 用户校准：原初宇宙不是生涯首次游玩
- 网站的原初宇宙预设假定生涯奇点次数至少1，与本次模拟的奇点次数0独立。银、金、铀的源码 req=-2 条件因此自始满足，不新增本地首次奇点门槛。公式保留真实生涯前置，模拟初期合成依旧可用；本次首次奇点仍由当前宇宙局部次数与初期自动奇点开关决定。撤回上节「首次暗物质3是正确替代162」的推断，其基于不符合网站预设的生涯0假设。
- 初期自动挑战仍是网站额外功能；本轮只保留在奇点清零但有自动超新星的情况下，延后自动挑战至本周期首个超新星（不改变游戏公式或手动挑战）。专项验证生涯条件与局部计数分离，四开关组合/192原联动组合通过。
- 纠正前提后全自动从零重跑：第一次局部奇点 4084.5059s，生涯2/局部1；4200s 仍未进入异常且新星核0；4260s 已完成一次超新星，H30/He10/C29/O10/N5/Ag5/Au21/U10，之后才进入第八个异常。4440s 挑战仍正常推进；并未声称该挑战已完成。首次奇点实际网页关掉开关后旧预测清空并播放不重置，再次通过。未推送。
