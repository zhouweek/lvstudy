# v1.4 拼音测试范围

任务列表按七步记录在docs/tasks.md。Step1已执行prepare_test.sh，TMP_ROOT=/var/folders/nh/n0ykmzrn0fgcpz409pv81f240000gn/T/tmp.j1XLYgePF5，EXEC_SOURCE为空。

Step2：LANG=javascript，使用项目Vitest3.2.7、fake-indexeddb及PlaywrightChrome；无AGENTS.md/CLAUDE.md单测约定。业务约束是单机、本地存储、保留成绩和防沉迷、家长编辑保留。

Step3：本目录没有.git，按本次拼音模块执行non_diff验证，不伪造Git hunks。TARGETS：

| 文件 | 函数 | 定位 | 来源／目的 |
| --- | --- | --- | --- |
| src/pinyin.ts | pinyinTokens、isPinyinLesson、markedPinyin、pinyinTask | 各导出函数声明 | 新增模块；14课识别、标调、分类和整体认读 |
| src/curriculum.ts | makeQuestion | 导出函数声明中的pinyin分支 | 调用链；选择题、无不可靠朗读、星星记录兼容 |
| src/textbooks.ts | fullCatalog、installProfile、installTextbooks | 各函数声明 | 目录与v1.3迁移；只升级未修改拼音课时 |

Step4：BUG_MAP=[]。过滤摘要：标调错误值通过参数检查拒绝；自定义标题无法识别时回退基础a/o/e，避免崩溃；旧拼音课时通过逐字段比对才替换，家长修改和删除保留；旧版本移植不触碰健康状态。

Step5：在pinyin.test.ts验证拼音模块，在pinyin-upgrade.test.ts验证目录与迁移，并运行102项历史核心测试。正常、边界和异常场景分别记录。

Step6：用户未要求CI覆盖率，项目无覆盖率卡口，EXEC_SOURCE为空，因此按default-gate-check.md设cov_config=null、CHECK_COV_MODE=skip。不声称覆盖率数值。

Step7：已执行utree flush，因目录无.git返回git status failed: exit status 128；独立验收报告见test-pinyin-report.md。新增测试为工程回归代码，随源码交付。原始执行日志保存在/tmp/lvstudy-v1.4-*.log，不将调试缓存作为产品文件。
