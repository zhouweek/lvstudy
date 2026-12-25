# 本地运行说明

## knowledge-island

入口、固定预览地址见 [run.json](run.json)。启动脚本为 [serve.mjs](../../scripts/serve.mjs)。

需要 Node.js 22+。当前成品 dist 已包含，运行不安装依赖。源码变更后先按照 [README](../../README.md) 重新构建。开发服务器与成品服务使用相同端口，不能同时启动。

启动器检查已有服务的项目标识，复用本目录已运行实例；不终止其他程序、不自动换端口。固定来源用于保持 IndexedDB 数据一致。启动已通过健康接口和页面身份确认，Chrome 交互结果见 [测试报告](../../docs/test-report.md)。
