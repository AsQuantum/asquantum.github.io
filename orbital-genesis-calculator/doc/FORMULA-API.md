# 公式框架 API 与接入规范

## 1. 职责和依赖

数据 / 数学模型 → 公式定义 → 依赖图、搜索 → 公用公式渲染器 → 主面板 / 口袋面板。
数值规则由 models/ 或原始数据提供；公式层只定义可读表达式、来源和依赖，不能充当模拟器。
新增变量无需修改 formula-renderer.js、formula-prefab.js、HTML 或 CSS。

| 模块 | 责任 |
|---|---|
| scripts/formulas/formula-schema.js | 通用数据结构、校验及构建器 |
| scripts/formulas/module-registry.js | 模块、变量、目录归属、定位注册 |
| scripts/formulas/main-definitions.js | 规范解析、旧入口路由和物件定位 |
| scripts/formulas/formula-directories.js | 根目录组成、内联/引用布局、分类目录 |
| scripts/formulas/formula-effects.js | 物件和来源行共用的稳定效果记录 |
| scripts/formulas/catalog-source.js | 从来源目录构造显式来源记录，统一效果 ID、作用域及预览 |
| scripts/formulas/composition.js | 来源目录、组合表达式辅助及现有数值审计接口，不再构造独立组合公式 |
| scripts/formulas/formula-layout.js | 仅负责来源行展示数据和预览转换 |
| scripts/formulas/formula-notation.js | 共享数学记号与本地化 |
| scripts/formulas/effect-items.js / catalog-items.js | 物件定义、数学表达式及定位元数据接入 |
| scripts/formulas/reference-aliases.js | 旧 reference ID 与旧派生 ID 的导航重定向 |
| scripts/formulas/formula-index.js | 稳定 ID 依赖图、搜索及审计 |
| scripts/ui/formula-renderer.js | 公式树与来源表、原位展开、折叠 |
| scripts/ui/formula-prefab.js | 主/口袋宿主、导航、状态和生命周期 |
| html/layout/formula-templates.html | 共享 heading / branch / sheet / era / source / references 模板 |
| styles/formula-tree.css | 规范公式树、列表、导航、链接和响应式样式 |

## 2. 稳定身份

目录与全局变量使用 combined|group；游戏物件使用 ERA|group，例如 IV|item:disk。
保留原有全局 ID（如 game-step、orbit-price）和参数化 ID（如 orbit-chain|0|count）；注册器 resolveDefinition(key,api) 支持这些完整稳定身份。key 不随语言、选中物件、数值变化而改变。计算变量不是游戏物件，不显示定位按钮。
引用的是定义，不是显示文本；多个公式出现同名词时仍可以指向不同的稳定 ID。
旧公式的已退役派生 key 由 registerAlias 重定向；新变量应使用显式注册的稳定 ID。不要把派生位置编号、显示文本或当前选择当作新 API 的长期 ID。

## 3. 新变量：扩展既有目录

新增 scripts/formulas/<mechanism>.js，在 html/layout/scripts.html 中于 schema、registry 之后且 prefab 初始化之前加载。注册时不读取尚未加载的数据；factory/get 按当前语言惰性运行。以下是可运行的接口形态，示例变量名称不是新的游戏机制，实际开发必须替换成真实模型和翻译键。

~~~js
OGFormulaModules.registerVariable({
  key: 'combined|example:output',
  attachTo: 'combined|void-mechanism',
  factory: api => {
    const title = t('BH_F_POWER'); // 示例：实际使用新变量自己的翻译键
    return api.definition('combined|example:output', title, () => [
      api.equationBlock({
        title,
        lines: [api.semantic(ref =>
          api.tex(title) + '=2\\times' +
          ref(api.tex(t('SN_TERM_ACH')), api.ref('combined|achievement:count'))
        )]
      })
    ]);
  }
});
~~~

attachTo 是已存在的父公式 key，不新增 Tab。父定义读取时自动追加名称引用。注册 key 唯一，不可覆盖已有公式；不允许目录归属环。所有依赖在 get() 中惰性解析，不在初始化时递归展开其他 get()。
api.ref(key) 返回可直接解析的规范定义，未知 ID 抛错；旧入口通过注册别名解析，不构造新公式。新增公式必须注册稳定 ID。

## 4. 迁移现有公式（不新增目录节点）

已有目录或依赖已引用的规范 ID，迁移时使用 `OGFormulaModules.registerDefinition({key,factory})`。它只注册定义，不添加额外 Tab、引用或父子关系。保持原稳定 key，已有目录与调用者通过 `api.ref(key)` 或规范解析器访问新定义。

- 注册成功后删除原 main-definitions.js 中的对应分支、构造函数及不再使用的旧组合路径，不保留影子实现。
- 现有旧式直接物件公式 provider 仍被游戏页面调用时，不得随意删除；先迁移实际调用者。
- `api.effects(era,group)` 返回规范效果记录（id、owner、scope、lhs、rhs）。多个效果必须按明确 effectId 或 scope 选择，不得任取一个。公式来源右侧预览直接使用已选效果的 rhs。
- 迁移必须保证原有 ID 全部可达；审计新增 unreachableRegisteredDefinitions，不允许只注册但未接入目录。
- 新代码不得依赖旧布局推断；确需复用旧共享来源数据时明确它是数据目录，不重新构建一份公式。

### 当前定义模块

| 模块 | 负责内容 |
|---|---|
| orbit-chain.js / orbit-mechanisms.js | 轨道递归链、价格、周期、阶层及各种乘区 |
| production-mechanisms.js / resource-mechanisms.js | 能量、时间流速、资源奖励、质量及扭曲 |
| nova-mechanisms.js / automation-mechanisms.js | 超新星上限、记录、挑战及自动化 |
| void-mechanisms.js | 黑洞威力、活跃/休眠期、自旋、辐射、视界 |
| genesis-mechanisms.js | 创世条件、继承、常数及通用遗物计算 |
| observation-mechanisms.js / freeze-mechanisms.js | 观测、遗物参数及潜热 |
| vacuum-mechanisms.js | 假真空机制和研究 |
| achievements.js | 成就物件与奖励目录 |
| formula-directories.js | 现有目录的显式布局 |
| effect-items.js / catalog-items.js | 各纪元物件的规范定义 |

已删除 outputGroup、flatRoot、flatTerm、combinedGroups、mainVisibleEquations、implicitTargets、mainBlockDerived 及旧式 hash 单行拆分路径。energyTerms 只提供来源数据；公式索引和渲染器不接受非 schema 块。当前 735 个索引定义全部符合 schema（其中 543 个通过 registerDefinition 注册，其余由模块的物件解析接口提供），240 个稳定效果 ID，49 个根目录。保留仍有调用者的领域数学 provider、目录元数据、选择接口和历史 ID 查询；它们是规范定义的数据来源，不是第二套公式渲染器。旧文字扫描显示入口已经删除。

### 旧 ID 重定向

使用 OGFormulaModules.registerAlias({key:oldKey,target:canonicalKey}) 为已经移除的旧 ID 声明重定向。别名不是独立公式，不能重复出现在索引或根目录中；不得覆盖已有注册，且禁止循环重定向。旧轨道、机制和派生公式入口均通过同一别名机制重定向。新调用直接引用规范 ID。旧版按来源分类的部分乘积入口（例如 energy-stars、energy-upgrades）现在指向包含其来源的完整聚合公式：这是导航重定向，不是宣称两者数值等价。旧辐射单行及遗物通用公式均已迁移。

## 5. 展示类型：组合，不另写 DOM

### 名称展开公式
目录使用 api.references(title, targets)，显示可点击的公式名称，禁止把省略号作为目录入口。点击后显示目标定义中的 equationBlock。

### 名称展开公式 + 来源列表
黑洞威力、成就所有轨道产出等使用聚合模式。api.aggregate({key,title,base,operation,result,items,formulaTex}) 创建独立聚合节点。
operation: multiply / add / custom。custom 必须提供完整 formulaTex；base 默认 1；若 result 来自固定模型则可显示，否则不要伪造总值。聚合默认算式及来源表同时显示。

~~~js
api.aggregate({
  key: 'combined|example:multiplier',
  title: '示例倍率',
  operation: 'multiply',
  base: '1',
  result: 2, // 示例；实际读取模型
  items: [
    api.source({
      era: 'IV', group: 'research:1:7',
      category: 'OF_INDEX_BH_RESEARCH1',
      title: () => t('BH_R1_7'),
      rule: '×2',
      previewTex: '2'
    })
  ]
});
~~~

注意：示例中的行只用于说明 API；不得将示例倍率当作该研究的实际效果。来源 rule/previewTex 必须与对应模型一致。

### 公式内部展开公式
api.semantic(ref => lhs+'='+ref(labelTex,api.ref(key)))。非引用部分保持普通数学文本；禁止搜索、替换本地化字符串来猜测链接。
普通 TeX 不产生自动链接；相关公式若不在表达式内，使用 references() 或明确的 related 目标。渲染层按目标 key 去重，不扫描翻译后的文字。旧的本地化文字扫描显示入口已删除；公式链接统一由 semantic() 及规范目标提供。原领域 provider 仍承担真实的物件公式、目录元数据、选择及历史 ID 查询，不属于应删除的重复渲染器。

同一层只展开一个分支；点击已展开引用收起，祖先节点不再作为可展开链接，避免递归循环。主面板和口袋状态相互独立。

### 公式 + 自定义列表
equationBlock({title,lines,sheets,description,links})，lines 可为普通 TeX 或 semantic() 返回值。所有块必须通过 equationBlock/references/aggregate 或 item 的 schema 工厂创建；索引与渲染器拒绝历史块，不再通过标题、等号或公式内容推断子节点。
sourceSheet({title,formulaTex,items,placement})：
- inline：公式与列表同一展开节点，哪怕列表有标题。
- reference：列表生成一个单独可展开的引用，必须有 title。
- sourceSheet 可使用 items 或 sections（二选一）。
- 相同纪元自动合并，按 A、I–X 排序；不要在 UI 复制纪元标题。多效果行不会被错误去重。

source({era,group,category,title,rule,previewTex,condition,effectId,target,orbitScope})：title 使用翻译键或返回实际名称的函数；rule 为运算符及表达式（或回调）；previewTex 可直接声明右侧 LaTeX（或回调）。target 可显式传入 api.ref(key)。未给 target 按 era/group 解析。condition 为翻译键或返回文案的函数。新来源不依赖元素/星图等历史特殊预览推断。
列表每行显示名称、必要来源元数据、规则预览；不要把整个游戏卡片模板塞入公式树。

### 游戏物件
api.item({era,group,title,category,locator,get})；locator 回调切换游戏页面/分类、选择真实卡片、滚动及高亮，成功返回 true。对于已注册模块可以复用模块 locate(id)。不支持定位的物件显式指定 locatable:false。
物件可有说明、若干公式或纯说明。不得为纯数学变量造假游戏锚点。

## 6. 导航

- OGFormulaNavigation.jump(key,{host:'pocket'|'main'})：将目标作为该宿主的查看节点，不等于原位展开。
- OGFormulaNavigation.list()：枚举规范索引的 key、title、era、group、root；不返回旧别名。
- OGFormulaNavigation.resolve(key)：取得定义，自动解析别名；未找到返回空值。
- OGFormulaNavigation.locate(key)：只定位可定位的游戏物件，未知/不可定位返回 false。
- OGFormulaNavigation.resolve(key)：从规范索引读取定义，未知返回 null。
- 原位展开使用 semantic()、references()、source()，由共享渲染器管理，不从业务模块手动创建 DOM。
- 新独立目录模块使用 OGFormulaModules.register({page,view,label,rootIds,labels,resolve,current,locate})。当前页展示 current() 返回的物件；通知选择改变用 notify(page)。不要挂载游戏卡片目录到公式宿主。

## 7. 回归验收

node tools/build-html.cjs
node tools/build-html.cjs --check
node test/model-formula-schema.cjs
node test/web-formula-extension-api.cjs
node test/web-main-formula-tree.cjs
node test/web-main-formula-root-audit.cjs
node test/web-formula-audit.cjs
node test/web-achievement-formulas.cjs

扩展 API 测试使用测试专用变量和定位回调验证在现有 IV 目录中注册、公式内部引用、公式与列表、实际定位接口、两宿主跳转，不把测试物件写入正式游戏目录。
完整图审计要求无 missingTargets、unresolved、errors、unreachableDefinitions、unregisteredAttachments、unreachableRegisteredDefinitions；三语言与移动端布局检查沿用原有浏览器回归。任何修改计算规则的接入另外运行相应模型测试。
历史定义目前保留兼容层；迁移时一次只替换一种机制并比较计算/显示，禁止为了通过审计删除有效公式或引用。

### 公共变量（资源奖励）
历史展示方案（已被2026-12-10重构覆盖）：最大有效能量使用稳定 ID combined|reward:effective-energy，通过 registerDefinition 注册；定义为 min(最大能量,Double.MaxValue)。调用处用 semantic 引用并附对应重置作用域下标，不展示函数参数。星尘与超新星的天花板外线性补偿直接写在各自奖励表达式中，基础奖励使用 (min(最大有效能量,10^天花板)/10^触发门槛指数)^奖励指数，直观显示 e12/e40 门槛，formula-notation.js 复用排版构建器，旧独立倍率入口导航重定向至超新星奖励。无额外目录或说明小字。暗物质不使用此截断量。

### 资源变量命名
公式中的无下标资源名表示玩家手持存量（星尘、新星核、暗物质、起源）。特定产出或累计量使用作用域下标：星尘_引力坍缩、星尘_被动（每游戏秒）、星尘_本轮超新星累计、新星核_超新星、新星核_捕食、暗物质_奇点、起源_创世。累计毛收入与手持余额不同。统一使用 OGFormulaNotation.resourceAmount(kind,scope) 构造数学名称，保持既有公式 ID、面板标题和游戏文案不变。奇点30%基数为暗物质手持存量；自动捕食10%基数为超新星到账后手持新星核，二者不可混淆。

真空深度的阶段条件直接显示罗马数字 II/III/IV，不建立独立的深度换算定义；数值运算仍使用原整数深度。

## 2026-12-10：重置前共享能量峰值（用户实测）
引力坍缩、超新星、奇点共用最近一次能量重置以来的峰值，任意重置后重新计算。本结论覆盖上方历史作用域假设；统一公式及结算说明见 [超新星模型：重置前共享能量峰值](SUPERNOVA-MODEL.md)。


### 共享购买数学（2026-12-10）
scripts/models/purchase-math.js / OGPurchaseMath：purchasePrefix 保留原保守前缀算法；precise 直接引用已有Decimal/BigInt/分层数后端。有限候选select只保留在research目录，不载入正式页面。流包含首价value、可选node.factor（无node为一次性）、rank、paid。paid=false仍检查门槛。模块提供first(level)首购判定和prefer候选优先级；调用方负责解锁、状态写入及不同自动化的执行时序。
主轨道自动购买共用入口，正式自动结算使用共享旧保守前缀及precise高精度后端；有限候选select仅保留研究，不用于单项预览或自动结算。手动全部轨道、元素无限等级批量、起源反复批量、吸积盘批量引用共享模块的原精度路径。小额、元素解锁/有限等级、浮点歧义等保留原规则路径。独立重力井现支持最大数量购买；单项购买和预览只使用自己的价格序列。首购优先随后最低价为本次采用的购买模型，手动全部购买有录像支持，其余购买池属于用户指定的统一建模假设。详细录像证据见本地研究 ORBIT-PURCHASE-BOUNDARY-RESEARCH.md。

性能修复：HTTP forecast-worker 与 file:// Blob worker installer 均必须载入 OGPurchaseMath；普通最大购买仅在精度回退时计算Decimal价格对数，轨道固定底数对数缓存，起源反复余额不足立即返回。2026-12-10 浏览器60倍速/30分钟窗口8秒实测播放60.28倍，后台预测完成1800秒。新自动有限候选尚不启用，300秒高阶结果与接入前哈希相同。

2026-12-10 15:36 UTC 复核：单项最大购买恢复HEAD 2fbed69 的独立算法及4000次阈值，不调用新联合选择器；正式模块仅抽取旧购买前缀并引用原精度后端，实验select移至research。80组单项独立性测试通过，修改其他轨道、井及强化状态不会改变该项购买结果。实际git archive HEAD与工作区的VIII满配P100、自动冻结、无额外成就测试：1800秒零质量9.275s/8.955s，300秒继承质量0.685s/0.733s，完整结果哈希分别一致。实测有波动，不能宣称新算法提速。Chrome正常满配60x/30分钟窗口，8秒播放旧commit60.15x、最终工作区60.24x，预测端点1800/1676s。保留原UI与购买规则，不擅自扩展全部轨道按钮的关联范围。


### 2026-12-10：首购优先与独立接管
多项购买先在已解锁、符合自动化开关、等级为0且可负担的候选中按现价升序购买各一次，随后在全部剩余候选中按现价升序继续；同价保持原稳定编号。等级依据购买数而非生成库存。元素每次购买后重查前置条件。一次性项目视为零级待购；各资源、上限、挑战限制与互斥选择保留原定义。高精度批量及安全前缀仅用于常规最低价阶段。手动全部购买包含已解锁轨道及允许购买的重力井，不包含右侧轨道强化。免费井仍需要满足下一等级的能量门槛；单独最大购买显示最后一级门槛，余额不扣除，付费井显示几何总费用。
初始轨道自动购买仅为尚未解锁的四个独立正式自动化提供开关：I/II/井/强化分别在星图节点8/9/10/11或超新星记录e40接管。已解锁但关闭的正式自动化不得被初期设置覆盖。初期黑洞购买独立在质量e1/e2交接强化/暗黑研究。UI增加部分接管及分组说明，不增加新的购买轮次。
当前调度（模型，并非游戏内部顺序已证实）：轨道I、II、井、强化共享本帧能量池、共同首购/最低价选择；单项自动化的开关仅影响候选资格。星图和元素分别使用星尘及新星核；星图一次性购买按前置条件和最低价，元素按统一规则。黑洞在父循环先判奇点，未重置才执行强化→暗黑研究→辐射等，随后判超新星；新星核结算时自动捕食后自动元素购买。起源反复在创世奖励到账之后执行。用户没有指定把不同自动化强行合并或按面板顺序串行结算，因此保留既有调度；特别是井与轨道是否联合、右侧强化是否应单独结算、IV强化和研究是否共享价格池，仍待游戏自动化录像确认。
验证：9个手动录像样本、28组元素精确对照、560组初期轨道接管、80组黑洞接管、单项井BigInt门槛边界、80组单轨独立性、超大数购买、反复、V/VII单周期加速与file/HTTP Worker一致、手动批量网页测试通过。VIII P100正常满配零质量1800秒本次9.625s（上次8.955s），继承300秒0.804s（上次0.733s）；规则不同导致状态哈希不同，计时仅各热身一次、测一次，不能宣称稳定性能升降。未启用实验select或多周期跳步。

2026-12-10：模拟数据零值卡片隐藏（含字符串0及V+字段）；增长曲线增加起源（当前genesis.origin余额，非累计起源），沿用起源资源色，独立开关。网页曲线、零值、切换和游标回归通过。VIII原生零质量且初期自动迸发关闭，HEAD与当前首次冻结均95.75s/56阶/31潜热；1800s后两次计时均值8.918/8.793s；P100工具配置9.197/9.155s，紧凑终态结果各自一致，尚无稳定提速证据。详细见购买研究文档。

## 物件公式与条件展示规范
实际游戏物件的属性效果采用“属性 × 倍率”“属性 + 增量”等操作形式，属性名称本身通过 semantic 引用对应规范公式；价格、等级、继承值及真正独立的数学定义使用等号。formula-notation.js 提供 itemInline / effectAttribute，catalog-items.js 与 effect-items.js 共用；保留稳定 effect ID 与数值 RHS。具体轨道效果必须保留轨道作用域；复合乘数括号不得省略。物件有实际公式时不再附重复的非公式引用按钮，机制目录仍可提供导航入口；旧别名只重定向，不重复定义。
展示主式不添加“挑战／非挑战”“活跃／休眠”的分段条件；实际触发、解锁、上下限与结算时序由模型处理，必要的作用域写入简短说明或机制文档。黑洞质量主式展示增长率，末尾标注（活跃期 ∧ 首次奇点后），不附重复段落；辐射产生项注明休眠作用域，不造休眠状态(1/0)变量；重力井乘区用 重力井_公转速度，黑洞威力展示原乘区和加成，不重复定义条件分支。超新星时间流速采用 时间流速_超新星 = 时间流速 / 活跃期时间流速；按需展开，不在根目录强制展开整套乘区。实际生效的黑洞乘区在休眠期为1，活跃期为黑洞威力。正式模拟仍排除该乘区计算上限增长。
验收：三语750个定义全部可达、240个稳定效果，2250次规范公式渲染无错误；主公式树、物件定位、三语、移动端、独立口袋面板通过。此为公式展示调整，不修改结算数值。
