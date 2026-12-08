# 所有轨道产出：共用数值接口

## 根公式与边界

OGOrbitProduction (scripts/models/orbit-production.js) 是纯计算 API。
evaluate({nodes, achievementEffects, lateContext}) 返回 value（完整所有轨道产出）、early（成就与 II 星图/星座）、late（后期产出乘区）和分项。模拟器保留正常范围内原有乘法分组，同时将轨道产出与公转速度独立计算；大数模式不能先乘入巨大产出再除掉它恢复速度。各轨道专属产出、能量专属产出、公转速度、轨道阶层、热寂/试炼指数不应并入此根倍率。

profileSources(L)、permanentLog(sources) 是全开后期永久来源的共享表；late({permanentLog,totalOrigin,repeatLevel}) 处理创世累计起源与重复升级。analytical(options) 取同一来源的对数系数，供有限范围研究计算器使用；原研究模型的 Crown、allExtraLog 等假设保留显式参数，不默认赋予正常宇宙。独立渐近扭曲比例模型省略加法常数项，不等同完整模拟。

OGOrbitProduction.fromFrame(frame) 是公式检查器使用的入口；frame.orbitProductionContext 携带计算所用的成就快照及后期倍率。显示分组不再次决定实际结算。

## 成就接入

OGSimulationSettings.setAchievementProvider(() => ({count, multiplier}))

成就模块在设置脚本加载后、模拟首次启动前注册提供者。count 是用于氖等效果的成就数量（有限非负整数），multiplier 是所有轨道产出的成就倍率（>=1，可用大数）。提供者返回当前配置的固定快照，不在每个50ms步长里读取UI。OGSimulationSettings.achievement() 为统一读取入口；common() 暂保留旧两个字段作为兼容适配。注册后不再读取旧输入控件，删除控件须等成就模块实际注册成功；本轮未删除旧控件。模型接受 achievementEffects，优先于旧字段 achievements/achievementMultiplier；两种写法对应相同值时结算一致。

高阶计算与最优大冻结的配置/恢复签名包含 count 和 multiplier；原先两工具遗漏 count，修复后非零成就数的计算结果可能正常改变。两工具和正式模拟都用相同 I–VII 模型。VI 有限范围的数值比较也传入此快照。

## 本轮验证

- test/model-orbit-production-api.cjs：部分/完整星图、L=1/12/20、运行与研究系数、正常与分层大数、独立公转速度、手动坍缩、公式检查器及无旧输入的提供者测试。
- test/model-orbit-production-calculators.cjs：P=100，成就数200、倍率952.18；高阶计算1–55阶，模拟时间52.1s，完整行和状态一致。大冻结预热至55阶并重新测至55阶，累计模拟104.2s，旧参数/快照完整状态和结果一致。可分别传 high / freeze。
- model-energy-sources、model-high-count-purchase、model-layered-rewards、model-genesis-bonuses、model-origin-repeat、model-multiverse-selection、model-base-clock、blackhole-model、model-blackhole-integration 本轮专项回归通过。web-composed-formulas 三语、移动端通过。HTML 已重新构建。
- 本轮同步补齐部分累计次数、潜热结算、碎片时间银行及资源显示的宽数路径。尚未证明 I–VII 全部双层指数的自然长程一致性，未完成所有升级 API 的迁移，也未修改尚在并行工作的成就数据与界面。全套长程测试仍需单独运行。

## 按来源声明常数（2026-12-08）

不需要全局 setAchievementCount / multiplyAllOrbitMultiplier 可变状态。外部模块可直接提供：
\`\`\`js
OGSimulationSettings.setAchievementProvider(() => ({
  count: 200,
  sources: [
    ['achievement:a', 1.2],
    ['achievement:b', 1.5]
  ]
}));
\`\`\`
示例为假定值，非真实成就数据。根接口 OGOrbitProduction.normalizeAchievement / fromAchievementSources 在一次请求前计算不可变 {count,multiplier} 快照。每项来源有唯一ID；重复ID或同时提供 sources 与 multiplier 时拒绝，不会静默重复乘算。成就数独立于有产出奖励的来源数；仍兼容已预计算 multiplier 的旧快照。各次请求重新从来源求乘积，不继承上次倍率。实际成就模块尚未接线，旧控件保留。

OGOrbitalRules (scripts/models/orbital-rules.js) 是独立纯计算规则模块，I-II 模拟、轨道面板与有限范围的创世研究模型共同引用。包括 tierBase/tierMultiplier、priceGrowth、wellPerLevel/wellFactor、starRevolution/revolution、conjunctionSpeed/conjunctionEnergy、purchaseEnergy/wellEnergy/earnedDustEnergy/dustEnergy/windEnergy/logEnergy、energyProduction。每项函数按明确的游戏效果命名，根聚合函数保留对应分项供显示。revolution 的物理速度与所有轨道产出无关，普通数值也不再依赖混合倍率除以轨道产出；combined保留历史普通数值乘法分组用于生产。溢出时调用宽数运算。此改变可能产生末位舍入差异，不能宣称与旧模型的所有快照逐位一致。

本轮 model-orbit-production-api、model-energy-sources、model-high-count-purchase、model-layered-rewards、model-base-clock、model-blackhole-integration、model-genesis-cycle 以及 web-composed-formulas 测试通过，包含重复来源拒绝、连续读取不累乘、ee10000倍率不影响速度、普通因子乘积溢出自动宽数。HTML及两个Worker入口已更新。其余阶段的升级效果与所有高阶解析研究脚本尚未全部迁移；未commit/push。


## 六类成就奖励与模型依赖隔离

成就数据库的倍率奖励可直接传入三元组 [id, kind, value]，支持 allOrbit、alignment、click、dust、novaCore、revolution；旧 [id,value] 仍表示 allOrbit。OP.achievementKinds 是合法类型清单，OP.achievementFactor(snapshot,kind) 取倍率，缺省1。归一化快照保留 count,multiplier 以及非1的 alignment/click/dust/novaCore/revolution 字段。不同类型不可重复使用来源ID。调用方负责已解锁及 gate 条件筛选，不把未知奖励当作数值。现有全开数据库的179项 allOrbit 与其余五类各一项均通过模型测试；测试 count=200 是实验输入，不是数据库已解锁成就数。

I 模型将 alignment 接入行星连珠能量乘区、click 接入手动/自动点击奖励、dust 接入坍缩奖励（含被动星尘）、revolution 接入物理公转速度。III 的 novaCore 进入超新星奖励取整前；预测与实际结算使用同一公式。手动坍缩保存快照及下层相关基础倍率，避免重复计入。高阶与大冻结直接使用同一模型；有限范围创世研究模型同样读取六类加成，但保留其原有近似假设。

正式创世 profile 不再依赖 OGGenesisCycleEffects 或 OGGenesisCycleSeries 或 OGDistortionAnalytic。新模型 late-profile.js 提供永久来源、独立倍率与完整配置，研究侧反向引用。K40=5.0069479454039625 保留为旧的继承质量估计参数，不参与生产或奖励；显式 priorMassLog 覆盖。model-headless-rules 测试在未加载 DOM、公式树、研究引擎的 Node 环境中创建配置、启动两个工具，并对 L=1/12/20 的旧实际配置数值逐项比较。

III 的价格、等级上限及元素效果集中到 SupernovaProgression 的目录，elementEffect/effectOf/elementEnergy 为纯计算 API；研究的元素合成直接复用 buyElements，超过有限研究模型安全等级则明确拒绝。IV 的 energyEffects、spinPower、dynamics、originMultiplier、residueMultiplier、singularityEnergyFactor 供实际结算和研究访问，GenesisBonuses.originReward 计算实际奖励，runtime 只负责协调状态与时序。

本轮尚未完成所有长程测试、超高阶解析求解器迁移以及成就 UI 注册和旧输入删除（由并行工作处理）。不应将有限研究公式视为真实模型的替代。

### 实测补充

- model-achievement-effects：数据库六类实际倍率、手动/自动点击、星尘、公转、连珠、超新星实际到账、快照重置与两计算工具入口均通过。
- model-orbit-production-calculators high all-effects：P=100，1–55阶，52.15s；来源三元组与预聚合六类快照完整状态一致。freeze all-effects：55阶预热、冻结、再测55阶，104.25s，结果一致。成就数200为测试参数。
- research/shared-model-options.cjs：独立研究的 effective() 仅输出数学计算用系数，绝不能再传入实际 OrbitalModel.simulate，否则重复聚合。实际模型与研究共用 OGOrbitProduction.lowerModifiers / novaMultiplier。当前2秒递推、端点和主要包络入口已改用该适配器，旧备份及其他历史研究脚本未全部迁移。
- research/test-achievement-recurrence.cjs：三种合成质量1000/10000/100000、两种连珠状态、1/10 tick、有/无六类奖励，共24段、528个字段逐项完全一致。不是自然高阶轨迹或长程事件包络证明。
- 快速专项回归 model-headless-rules、model-orbit-production-api、model-energy-sources、model-layered-rewards、model-high-count-purchase、model-genesis-bonuses、model-blackhole-integration、blackhole-model 通过。model-base-clock 5s窗口超时；model-genesis-cycle 15s窗口超时且后续长调用MCP中断，不能记为通过。HTML构建通过。


### 宇宙范围与成就隔离

成就目录的固定快照由 OGSimulationSettings.achievement() 提供，供 VIII 全解锁预设、创世/大冻结及独立分析工具使用。该接口不是当前模拟生效的快照；当前模式使用 common().achievementEffects，普通模拟构建请求使用 nova()，历史星图案例使用 caseReplay()。

原初宇宙、原初宇宙-星图全解锁预设和历史星图路线只模拟 I–IV：成就数量为 0，allOrbit、alignment、click、dust、novaCore、revolution 均为 1，不继承 V 及以上效果。SupernovaModel.isEarlyUniverse() 在模型层统一识别这些模式，simulate/forecast 同样强制隔离，即使调用者误传完整成就或 lateProfile。旧 start 预设只作兼容识别，页面迁移至 primordial；VIII 全解锁的零质量和继承质量预设不受影响。历史案例保留原初宇宙老玩家时间流速；早期星图全解锁预设保留原有 1× 基准。
