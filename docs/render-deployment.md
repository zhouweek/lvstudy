# Render部署说明

本应用为React + Vite纯前端，推荐Render免费Static Site。源码仓库：https://github.com/zhouweek/lvstudy ，部署分支main。

配置：

- 服务类型：Static Site。
- 名称：lvstudy。
- Build Command：`npm ci && npm run build`。
- Publish Directory：`dist`。
- Node版本：`.node-version`固定为22.22.1。
- 环境变量和数据库：无需配置。

仓库提供render.yaml，也可通过Render控制台选择GitHub仓库手动创建Static Site。不要把本机启动器`node scripts/serve.mjs`作为Render Web Service的启动命令，它只绑定127.0.0.1:4173；静态站点直接发布dist，无需启动命令。

Render从GitHub拉取源码后安装依赖并构建，部署成功后提供HTTPS公网地址。教材数据在构建文件内，学习进度、成绩及健康计时仍保存在各用户浏览器IndexedDB中。

本地127.0.0.1与公网域名是不同的浏览器存储来源。原有本地数据请先在家长设置导出备份，再到公网网站导入；导入学习备份不包含防沉迷计时。以后始终使用同一公网域名和同一浏览器，清除站点数据会删除本地记录。

上传包括源码、教材文件、测试代码、来源文档、截图和历次单机交付包；node_modules、dist、调试日志和系统缓存不入库，Render自行生成dist。

最终部署地址和验证结果见render-release.md。

现已发布：https://lvstudy.onrender.com 。以后main分支更新会触发Render自动构建部署，发布状态可在控制台查看。公网回归可执行`PLAYWRIGHT_BASE_URL=https://lvstudy.onrender.com npx playwright test`。
