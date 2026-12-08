# I / II 共用模型入口

本页不再重复维护轨道和星图数学定义。当前唯一分纪元定义：

- [I 火花](SPARK-MODEL.md)：生产、价格、公转、重力井、行星连珠、核心触碰。
- [II 星尘](STARDUST-MODEL.md)：星尘获取、星图节点、星座完成。
- [III 超新星](SUPERNOVA-MODEL.md)：跨层元素、异常、里程碑。
- [共享模拟内核](SIMULATION-ARCHITECTURE.md)：时钟、结算顺序、状态和边界。

购买次数与生成持有量独立；生产帧先更新峰值，再处理自动购买与重置；全局累计和本轮累计不得混用。重力井无独立购买冷却。具体实现以模型代码为准；当前模拟步长为50ms，历史0.1秒只属于旧实验。

原合并文档保存在 [本地研究归档](../research/doc/modeling/archive/ORBITAL-STAR-MODEL-through-dec08.md)，不作为现行公式来源。
