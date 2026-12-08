# 数值规则与公式树接入范例

## 依赖方向

模型规则是唯一实际计算来源；模拟器控制状态、时间、事件及重置。公式树是另一消费者，只负责名称、LaTeX、条件文案、来源定位及展开。模型不得导入 scripts/formulas、scripts/ui 或 DOM，也不得依赖解析研究模型。不要把公式展示字符串当作可执行数学，不要从显示倍率反推状态。

新增规则时区分三件事：

1. 纯数值函数（正式模拟及求解器可直接调用）。
2. 按需分解接口（结构化数值、运算类型、稳定来源 ID、生效条件和覆盖状态；不在每个50ms步长强制构建树）。
3. 公式页面适配（现有 composition/main-definitions/formula-prefab），负责翻译、公式排版和目标跳转。页面不能再另写一个实际计算函数。

## 标准例：黑洞威力

实际入口 OGBlackHole.spinPower(state).p，黑洞派生状态 OGBlackHole.derive(state).p 使用同一规则；活跃期才把威力乘入时间流速。黑洞威力本身在休眠期仍有数值，不能显示为1。

通常 P=max(1, 3 + 吸积盘等级 + 4×自旋 + 后期威力加成 + 研究I第7项 + 已完成试炼3的奖励)。当前试炼4（代码从0编号）强制 P=1；fixedPower 是独立模拟配置覆盖，不是游戏升级。试炼2期间禁用相应研究。源 ID 采用代码中的零基索引，显示名称通过 i18n。

自旋 S=q/(1+q)，q=swallowed×spinB/300。swallowed 是累计捕食的对数贡献，不能直接替换成新星核余额；spinB 为乘积而不是和。

实际分解入口：

    const d = OGBlackHole.powerBreakdown(state);
    // d.power: {id,value,operation:'sum',base,minimum,raw,override,sources}
    // d.spinDetail: {id,value,scaledSwallowed,swallowed,divisor,operation,sources}

有明确全开遗物配置时可以传入：

    const d = OGBlackHole.powerBreakdown(state, {
      lateSources: OGLateProfile.powerSources(profile.L),
      distortionReduction: OGMultiverseSelection.effects(distortions).powerReduction
    });

后期来源只有合计与 state.extraPower 一致才附在 blackhole.extraPower.sources 下；任意导入状态或自定义配置不匹配时保留合计，禁止伪造来源。full-unlock profile 的 powerSources 与 extraPower 同一来源，但不意味着任意普通宇宙都已获得这些奖励。

| 来源 ID | 运算与含义 |
|---|---|
| IV\|item:disk | +等级；点击跳到吸积盘升级公式，成本独立 |
| blackhole.spin | +4×自旋；应展开自旋子公式 |
| IV\|research:1:7 | +2，仅研究生效 |
| IV\|item:trial:3 | +1，仅已完成 |
| blackhole.extraPower | 后期加法项的合计 |
| V\|origin-tree:ACCEL:10 | +3（全开配置） |
| VI\|object:0:3 | +1（全开配置） |
| V\|relic:31 | +0.3×等级 |
| V\|relic:35 | +1×等级 |
| V\|relic-set:5 | +3；effectId 为 V\|relic-set:5\|set:1:power |
| VI\|distortion:5 | -2×扭曲等级 |

## 公式页接入模板

复用现有 path(era,category,group,title)、row(item,rule,condition)、termSections(items) 和 mainTarget/mainTermTarget，不要为每个游戏效果新建一个渲染 prefab。公式页按稳定 ID 查找引用路径，动态值使用 powerBreakdown 或对应纯函数；静态目录可以展示未解锁来源及符号表达式，但不能将全开预测当作当前实际值。

根节点提供稳定 id（例如 power），operation 使用 add/multiply/mixed/definition 等现有枚举；lines 为符号式，factorSections 为按阶段的可展开来源。子项引用自身公式 ID，不嵌入重复定义；覆盖条件单独展示，不作为常数相加。自旋和威力须使用不同逻辑 ID，防止自引用循环。根节点数值取实际 API，不能用展示行重新求和。

现有 scripts/formulas/composition.js 的 clock().dependencies 中有手写 power 展开，可作为 UI 结构参考，但当前没有自动消费 powerBreakdown。接入时用本规范替换重复的实际数值来源，并保留既有三语、点击定位与公式树布局。不要因为本文件新增而重复实现一个公式 renderer。

## 验证要求

- 无 DOM、无公式页面运行数值 API：test/model-headless-rules.cjs。
- test/model-power-breakdown.cjs：36种普通/分层大数、研究禁用、固定威力、试炼覆盖、后期来源可核对和不可核对情形。
- test/blackhole-model.cjs、test/model-blackhole-integration.cjs：实际 IV 机制及192种时序组合。
- 公式页面接入后另跑 web-main-formula-tree、web-composed-formulas 和 web-blackhole；检查每个子项的实际展开路径、三语与计算值。
- 计算器使用相同的数值函数，但独立解析推导仍须验证事件边界与误差，不能仅凭公式页面正确就启用跳步。

本范例不改变成就页面正在并行修改的 UI 文件，也未启用高阶计算器的研究跳步路径。


阶段分组修正：后期威力分解的 blackhole.extraPower.sections 以阶段为唯一键，按 I–X 顺序输出；其中 V 包含四项，VI 包含图鉴及扭曲两项。sources 同样是按阶段排列的平铺列表。不得按运算顺序或来源插入顺序重复建立阶段标题。实际计算仍保持原有加法顺序。本次不修改其他 Session 正在维护的公式页面。


## 2026-12-09 计算器试用加速

正式两个计算工具共用 OGAcceleratedCycle.solve(anchor,cfg,{goal,higherEffectsResolved})。仅支持验证过的全开、活跃、2s 奇点周期；提交前在独立状态中求解，其他情况回退原模拟。主模拟器不默认开启。highRungSlice / freezeOptimalSlice 默认 acceleratedCycles:true，传 false 关闭。返回 acceleratedCount 记录实际命中轮次。保留周期内最高能量、事件奖励及最终快照。研究源码由 tools/build-accelerated-cycle.cjs 生成浏览器/Worker 共用模块，修改研究源码后须重新构建。

OGAcceleratedCycle.estimate(anchor,cfg,n) 是有限范围条件性区间查询：n 为2秒周期数，返回 events.genesisTicks（50ms tick）、events.disk（周期）、events.element.range（周期）、safe（无竞争事件的周期数）和 endpoint（安全末状态区间）。null 边界含义沿用研究模块：最早 null 表示窗内未发现可能事件，最晚 null 表示窗内不能保证。不能将 endpoint 中点当成真实快照，不能将条件性局部最短耗时直接累加为跨创世全局严格下限。暂不使用长区间估计替换正式状态。

本轮新增 test/model-accelerated-cycle.cjs：合成全开状态、成就开关各20个周期；完整末状态、事件与高阶工具入口对照通过。计算器状态栏新增实际加速周期计数。尚未验证自然100～1000阶的整程加速比例，长区间跳步未提交正式状态。
