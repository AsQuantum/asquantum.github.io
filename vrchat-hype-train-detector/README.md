# VRChat Hype Train Detector · Web

本阶段是网页版原型：打开 index.html，先显示登录弹窗；仅在官方 API 返回有效用户对象后进入真实监控。也可选择独立演示模式检查界面，不发 API 或系统通知。

- index.html：登录弹窗、实时列表、设置。
- style.css：深色响应式布局。
- app.js：会话验证、前台监控、实时显示、通知和本地非敏感设置。
- sw.js：HTTPS 下普通系统通知的点击处理，不提供后台扫描或 Web Push。
- login-test/：此前独立的跨域诊断页。

登录限制：VRChat Creator Guidelines 不提供公开第三方 OAuth，并禁止索取用户登录凭据及会话数据。网页不读取、复制或存储 Cookie/密码。仅通过 credentials: include 尝试复用浏览器官方会话；跨域失败保留登录弹窗。先前匿名 API 探测对 null 和 GitHub Pages origin 返回 401，未提供 Access-Control-Allow-Origin，真实认证尚未验证。不要以公开 CORS 代理、凭据表单或手动 Cookie 导入绕过。

原型仅支持世界扫描，群组扫描、自动邀请、桌面端独立轮询及后台推送未移植。网页使用单一串行请求调度器，普通扫描与活动列车交替，默认请求间隔 1 秒；各活动实例的实际刷新间隔可能更长。429 时全局退避。仅在明确无活动列车、无人或关闭时移除实时卡片，临时错误保留。

验证：Node 语法检查；隔离 Edge 临时配置模拟 API 验证 7 项：启动锁定、跨域失败保持锁定、成功解锁、演示三卡片、演示不运行监控、设置显示、退出清空。未使用真实账号或推送。

官方指南：https://hello.vrchat.com/creator-guidelines

## 列车卡片兼容性

旧版 currentGiftCount / totalGiftGoal 无 levels 时使用单段；新版按等级门槛分段。缺失数值显示未知，不当作 0。地区用本地 SVG 圆形旗帜，us/usw = 美国 W，use = 美国 E，jp = 日本，eu = 欧洲。不显示好友数量。排队启用但无人排队时不显示排队数。卡片右上直接显示阶段与 m:ss，到期仅显示 Expired；预览包含到期示例。
