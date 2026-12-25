# v1.3 测试范围与工作流

Step1：prepare_test.sh 已执行，BITS_TMP_ROOT=/var/folders/nh/n0ykmzrn0fgcpz409pv81f240000gn/T/tmp.swPWIeif9f。

Step2：LANG=javascript；EXEC_SOURCE为空；项目无 AGENTS.md/CLAUDE.md 单测约定。Node v22.22.1，Vitest 3.2.7；已有 vitest.config.ts、fake-indexeddb、Playwright Chrome 配置均可运行。

Step3：范围为教材模块的非 diff 验证（目录没有 .git，无法构造 Git hunks）。TARGETS：

| 文件 | 函数 | 定位与原因 |
| --- | --- | --- |
| src/textbooks.ts | fullCatalog、textbookSource、installProfile、installTextbooks | fullCatalog 及 installTextbooks 函数声明；从 tests/textbooks.test.ts 反查；36册目录、来源和兼容升级 |
| src/curriculum.ts | makeQuestion | makeQuestion 函数声明；英语同义词干扰项、全部课时可出题 |
| src/math-tasks.ts | mathTask | mathTask 函数声明；新增数学基础题的正确答案与单元范围 |
| src/db.ts | transact、loadState | 历史 db.test.ts 原地迁移用例；补齐全册升级后的目录数量与下册进度断言 |

Step4：BUG_MAP=[]。当前待测试版本未发现可确定的未修复缺陷。候选过滤：教材元数据 find 为空不符合内置36册输入；年级索引越界受 GRADES 校验；低年级1～5题目已经使用单独分支；英语干扰项已按释义去重。后两项是工程实现时修正的内容，不作为未修复缺陷输出。

Step5：按源文件生成、验证、修复测试，命令和原始结果保存到 docs/test-all-books.log。历史旧范围断言需更新到全册内容，保留二上53条及原有成绩断言。

Step6：utree flush 已执行，但本目录没有 .git，返回 git status failed: exit status 128，工具未生成报告。项目内保留独立报告；最终验证、截图与结果见 test-all-books-report.md。
