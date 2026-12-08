# 公式验证与来源审计

现行数学定义见 [分纪元模型](README.md)，公式生成及引用契约见 [共享模拟架构](SIMULATION-ARCHITECTURE.md)。实际网页规范定义和效果来源由 scripts/formulas/main-definitions.js 与 composition.js 统一提供。

- 数值模型测试验证价格、奖励、重置、时间流速与生产的边界。
- 浏览器测试验证规范效果ID、公式引用可达性、主面板/口袋、定位、三语言渲染与移动端。
- 不把候选公式、静态后期参考、渲染通过当成原版机制已证实或已进入动态模拟。
- 生成目录是辅助审计快照，不是独立维护的公式源：设置 OG_WRITE_FORMULA_CATALOG=1 后运行 test/web-formula-audit.cjs。

历次具体核对、录像读数和旧重构记录保留在 [本地历史审计](../research/doc/engineering/archive/FORMULA-AUDIT-I-IV-through-dec08.md)；原始模型推导在 research/doc/modeling。
