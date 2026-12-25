# 青岛知识岛Render公网发布记录

## v1.4.1 iPad专项更新

代码提交ed6cc5d，发布地址仍为https://lvstudy.onrender.com。增加横竖屏／分屏布局、触控输入字号、VisualViewport键盘避让、快捷输入操作和短视口弹窗。公网HTTP200，index-CDvI3Tlk.js与本机构建逐字节匹配；公网两项触控场景通过（4.5秒）。详细范围、截图与Safari真机／沙箱限制见 [iPad专项报告](test-ipad-report.md)。

以下为v1.4.0首次发布记录。

发布日期：2026-12-25。应用版本1.4.0。

- 公网地址：https://lvstudy.onrender.com
- GitHub仓库：https://github.com/zhouweek/lvstudy
- 分支：main。
- 首次部署提交：453c4ab0be7a7dfa563c45756a2e2724816de8f6。
- Render服务类型：Static Site（免费静态站点）。
- Render服务ID：srv-dcmv277b9u1s73af2ji0。
- 首次部署ID：dep-dcmv27nb9u1s73af2kd0。
- 控制台：https://dashboard.render.com/static/srv-dcmv277b9u1s73af2ji0
- 构建命令：npm ci && npm run build；发布目录：dist；Node版本22.22.1。

Render首次部署显示Live，构建部署用时18.7秒。公网首页返回HTTP200，HTTPS与JavaScript/CSS资源正常，入口JS为index-CjI2ewkc.js。已在用户原有Chrome中新开标签打开公网首页，显示青岛知识岛v1.4、三科课程与教材来源。

公网完整Chrome验收36项全部通过，57.2秒。覆盖三科游戏、所有年级上下册、拼音闯关、成绩保存、刷新恢复、家长编辑、备份、手机／平板、跨标签同步及防沉迷。历史本机验收为130项核心测试和36项Chrome场景全部通过。

公网首轮35项通过，唯一失败是旧测试把允许的站点固定为127.0.0.1，将公网本站HTML／JS／CSS误判为外部请求。已将断言改为检查当前baseURL的origin，仍严格禁止请求其他站点，不改变产品代码；最后一轮完整回归36项全部通过，已复现且未解决的功能缺陷0项。

公网截图：[首页](render-evidence/01-home.png)、[语文游戏](render-evidence/02-chinese-game.png)、[拼音游戏](render-evidence/03-pinyin-game.png)、[成长报告](render-evidence/04-learning-report.png)。这些截图由隔离Chrome的实际公网验收生成。

公网验收命令：`PLAYWRIGHT_BASE_URL=https://lvstudy.onrender.com npx playwright test`。本机验收不设置该环境变量，继续使用127.0.0.1:4173。

公网JS与CSS逐字节匹配已验收的本机v1.4构建。JS SHA256：5e1a28b13029f8847a16496ef47eae8a54745801616a71ace0d76beb460fbd30。原始验证日志保存在/tmp/lvstudy-render-browser-final.log，调试缓存不入库。

部署不会把学习成绩上传到GitHub或Render。公网数据保存于各自浏览器的IndexedDB，本地旧数据请先导出学习备份，再到公网家长设置导入。备份不含防沉迷计时。

运行公网版无需保持本地启动终端打开。Render静态站点不启动本机Node服务器，也不连接MySQL；程序和教材通过HTTPS分发，学习记录仍在浏览器本地。
