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
最大有效能量使用稳定 ID combined|reward:effective-energy，通过 registerDefinition 注册；定义为 min(最大能量,Double.MaxValue)。调用处用 semantic 引用并附对应重置作用域下标，不展示函数参数。星尘与超新星的天花板外线性补偿直接写在各自奖励表达式中，基础奖励使用 (min(最大有效能量,10^天花板)/10^触发门槛指数)^奖励指数，直观显示 e12/e40 门槛，formula-notation.js 复用排版构建器，旧独立倍率入口导航重定向至超新星奖励。无额外目录或说明小字。暗物质不使用此截断量。

### 资源变量命名
公式中的无下标资源名表示玩家手持存量（星尘、新星核、暗物质、起源）。特定产出或累计量使用作用域下标：星尘_引力坍缩、星尘_被动（每游戏秒）、星尘_本轮超新星累计、新星核_超新星、新星核_捕食、暗物质_奇点、起源_创世。累计毛收入与手持余额不同。统一使用 OGFormulaNotation.resourceAmount(kind,scope) 构造数学名称，保持既有公式 ID、面板标题和游戏文案不变。奇点30%基数为暗物质手持存量；自动捕食10%基数为超新星到账后手持新星核，二者不可混淆。

真空深度的阶段条件直接显示罗马数字 II/III/IV，不建立独立的深度换算定义；数值运算仍使用原整数深度。
