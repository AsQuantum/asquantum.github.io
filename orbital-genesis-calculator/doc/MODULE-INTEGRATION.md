# 功能模块接入契约

## 依赖方向

数据 → 纯模型 → 公式定义 / 页面控制器 / 模拟配置。公式 UI 不参与实际计算。模拟模型不得读取 DOM、翻译文本或当前选中卡片。禁止为了新增功能在通用渲染器里添加专属分支。

## 公式模块

**公式系统的正式 API、展开类型和可运行接入示例见 [FORMULA-API.md](FORMULA-API.md)。以下只概述模块注册。**

在 html/layout/scripts.html 中，于 module-registry.js 之后、formula-prefab.js 之前加载模块。以 scripts/formulas/achievements.js 为可运行示例。

```js
OGFormulaModules.register({
 page: 'A', view: 'achievements', label: 'NAV_ACHIEVEMENTS',
 rootIds: ['achievement-mechanism'],
 labels: { 'achievement-mechanism': 'NAV_ACHIEVEMENTS', 'achievement:count': 'SN_TERM_ACH' },
 resolve(group, api, {directory}) { /* 返回定义或 null */ },
 current() { /* 返回当前选中物件的稳定 ID 或 null */ },
 locate(id) { /* 定位真实物件，成功返回 true */ }
});
```

注册必须发生在通用框架初始化之前。page、view、rootIds 不得重复。labels 为翻译键。resolve 必须接受未知 ID 并返回 null；directory=true 时只解析本模块的全局公式，不能截获其他模块的对象。api.definition(key,title,get) 创建公式定义；api.tex(text) 转义文本；api.references(title,targets) 创建可点击公式名称目录。定义按语言惰性生成，禁止在注册时读取尚未加载的模型。

### 聚合公式

目录只显示公式名称，点击名称展开公式定义。不要把完整算式或省略号绑定成目录入口。聚合使用 api.aggregate({key,title,base,operation,formulaTex,items})，或 api.equationBlock({title,lines,sheets:[api.sourceSheet({title,items,placement})]})；每个来源使用 api.source({era,group,category,title,rule,previewTex,effectId})。禁止直接构造旧式 equations 对象。规则由模型或数据提供，禁止复制常数。相同纪元由共享渲染器合并；成就来源排在 I 之前。来源的稳定 ID 与 mainTarget 解析一致。可定位对象返回 locatable:true；公式聚合不是游戏物件。

### 当前与口袋

主面板和口袋公式目录使用相同定义。当前页显示模块 current() 指向的物件，而非游戏目录。选择发生变化时调用 OGFormulaModules.notify(page)，仅刷新当前页。locate 负责切换游戏页面、选中物件并滚动定位，不另造公式导航。

## HTML / CSS

编辑 html/views 下的源文件，不直接编辑生成的 index.html。静态目录由 .og-catalog、.og-catalog-controls、.og-catalog-search、.og-catalog-pager、.og-catalog-results 构成。使用 template 定义卡片结构，OGCatalogView.card(template,parent,{selected,onSelect}) 实例化。OGCatalogView.bindSearch(input,onChange) 保留输入节点并处理 IME，业务控制器仅实现筛选与选择。styles/catalog.css 为共享基础样式；模块 CSS 只处理专属主题和展示。口袋公式禁止挂载游戏目录。

## 成就模型契约

OGAchievementEffects.snapshot 是当前固定全成就配置（284 项普通成就；纪念、称号不计入）。OGAchievementEffects.value(kind) 查询奖励，byKind 提供来源；OGOrbitProduction.normalizeAchievement 负责快照验证；OGSimulationSettings.achievement() 为模拟器、后期计算工具统一入口。底层模型接收 achievementEffects，不读取成就页面。当前固定配置包含创世后奖励；它不是首次游玩动态解锁模型。

## 构建与发布
- `html/`、`scripts/`、`styles/` 是源码；`build/` 是忽略的构建暂存目录，旧历史缓存也归此处。
- `node tools/build-html.cjs` 生成到 build/，复制当前内容哈希文件到 dist/，最后替换根 index.html 并清理 dist/ 中旧产物。
- GitHub Pages 继续使用项目根 index.html，引用 dist/；提交 index.html 和 dist/ 的变更（包括旧文件的删除），不提交 build/。
- `node tools/build-html.cjs --check` 只读验证当前发布文件；`--development` 保留源码直连入口，不清理正式 dist/。

## 验收

node tools/build-html.cjs
node tools/build-html.cjs --check
node test/model-achievement-effects.cjs
node test/web-achievement-formulas.cjs

验证公式名称可点击、展开来源数量和实际倍率一致、三语言、当前物件同步、主面板与口袋目录一致、无 JS 异常。旧输入框和旧目录嵌入口袋的断言应迁移到新契约，不能简单删除测试覆盖。
