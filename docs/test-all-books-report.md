# 青岛知识岛 v1.3 全册教材验收报告

日期：2026-12-25。结论：102项核心自动化测试、33项Chrome场景全部通过；构建和TypeScript检查通过。当前成品地址为 http://127.0.0.1:4173 ，健康接口版本1.3.0，构建标识286f6b23df8f。未解决的已复现功能缺陷：0。

## 范围

一至六年级上下册语数英共36册，合计741个目录条目：语文531、数学133、英语77。英语共1510个单元词汇条目，跨单元重复词会重复计数，不是1510个不同单词。来源、版本、逐册数量见 [36册来源清单](all-textbook-sources.md) 和 [数量快照](all-textbook-counts.json)。

| 年级 | 上下册合计目录条目 | 上册截图 | 下册截图 |
| --- | --- | --- | --- |
| 一年级 | 110 | [首页](evidence/all-books-g1-上册-home.png)／[数学](evidence/all-books-g1-上册-math.png) | [首页](evidence/all-books-g1-下册-home.png)／[数学](evidence/all-books-g1-下册-math.png) |
| 二年级 | 106 | [首页](evidence/all-books-g2-上册-home.png)／[数学](evidence/all-books-g2-上册-math.png) | [首页](evidence/all-books-g2-下册-home.png)／[数学](evidence/all-books-g2-下册-math.png) |
| 三年级 | 132 | [首页](evidence/all-books-g3-上册-home.png)／[数学](evidence/all-books-g3-上册-math.png) | [首页](evidence/all-books-g3-下册-home.png)／[数学](evidence/all-books-g3-下册-math.png) |
| 四年级 | 136 | [首页](evidence/all-books-g4-上册-home.png)／[数学](evidence/all-books-g4-上册-math.png) | [首页](evidence/all-books-g4-下册-home.png)／[数学](evidence/all-books-g4-下册-math.png) |
| 五年级 | 128 | [首页](evidence/all-books-g5-上册-home.png)／[数学](evidence/all-books-g5-上册-math.png) | [首页](evidence/all-books-g5-下册-home.png)／[数学](evidence/all-books-g5-下册-math.png) |
| 六年级 | 129 | [首页](evidence/all-books-g6-上册-home.png)／[数学](evidence/all-books-g6-上册-math.png) | [首页](evidence/all-books-g6-下册-home.png)／[数学](evidence/all-books-g6-下册-math.png) |

每个年级和学期均实际打开三科游戏、完成一道题、确认成绩写入，再结束游戏。新增24张截图。浏览器使用Playwright隔离Chrome环境，没有改写用户普通Chrome的学习记录。测试安装的完整目录保存在catalog-g1.json至catalog-g6.json，不包含个人数据。

## 缺陷分析与处理

实施时修正了通用英语词典的错误首义（如mum、Miss、PE、natural），并按释义去除英语干扰选项，避免多个选项表达同一正确意思。增加一年级1～5及6～10单元数值边界，保留二年级上册已有题库和课时ID。

第一轮核心回归发现db.test.ts仍断言旧版71课时及旧下册进度；新目录应为106课时，更新为实际新目录及对应进度断言后全部通过。第一轮Chrome启动因Node JSON导入缺少属性失败，统一JSON导入属性后可运行。之后33场景中一条历史用例仍假设六年级首课是大数加法；目前首课为分数乘法，改为断言1/2取一半等于1/4，再次完整回归33项全部通过。没有跳过测试或放宽正确答案断言。

## 生成的用例

保留原62项核心用例，新增40项：

- all-books.test.ts：13项，涵盖36册非空目录和来源、唯一ID、所有课时逐知识点生成12道题、选择答案唯一、句子可排序、英语适龄释义、备份往返、全档案升级及家长修改保留。
- math-tasks.test.ts：27项，核对分数、小数、几何、面积、体积、统计、负数、比例、比例尺、百分数、余数、整除、乘法等确定答案及低年级数值范围。
- 更新textbooks.test.ts和db.test.ts中旧版范围断言，保留二上53条、65词和原有成绩的验证。
- Chrome新增12个逐年级上下册场景；保留原21场景，覆盖完整五题、提示、成绩、家长修改、导入导出、年级切换、跨标签同步、手机和平板、离线资源和防沉迷。

测试范围与六步工作流见 [范围记录](all-books-test-scope.md)。utree flush已经执行，由于项目目录没有.git而返回git status failed: exit status 128；工具汇总未生成。本报告和原始日志在项目内独立保留，不影响Vitest与Chrome的实际验证。

## 验证结果

| 检查 | 命令 | 结果 | 原始证据 |
| --- | --- | --- | --- |
| 教材模块首轮 | npm test -- tests/textbooks.test.ts tests/all-books.test.ts | 19通过 | [日志](test-all-books-first.log) |
| 数学模块 | npm test -- tests/math-tasks.test.ts | 27通过 | [日志](test-math-all-books.log) |
| 全部核心回归 | npm test | 102通过／6文件 | [日志](test-all-books.log) |
| Chrome全部回归 | npx playwright test | 33通过，29.1秒 | [日志](browser-all-books.log) |
| 生产构建 | npm run build | 通过 | [日志](build-all-books.log) |
| TypeScript | npm run check | 通过 | [日志](typecheck-all-books.log) |

单测命令使用120／300秒外层alarm超时，Chrome使用300秒外层超时。防沉迷时限通过模拟时间验证，并非真实连续等待30分钟。构建有约505KB主脚本的体积提示，属于提示而非构建失败，本次Chrome流程均可运行。

## 内容边界

语文、数学四至六年级下册为官方平台现行旧版；英语六年级下册为可核实的旧版10模块。页面和来源清单明确标注，尚未证实与每所学校孩子的实际课本完全一致。

数据覆盖公开目录与短词汇，未复制课文全文、出版社扫描、歌曲或完整课后题。语文的标题字词和原创排序句不等于完整生字表及阅读理解；拼音条目目前配句子练习。数学活动和总复习提供基础题，不替代实践任务；英语多义词整理用于游戏，仍需按课文语境核对。设备本地英语语音的口音与质量需家长实际试听。

## 交付

青岛知识岛-v1.3-单机交付.zip包含源码、dist、启动脚本、来源清单、测试代码、原始验证日志与截图。需要Node.js22或以上，运行成品无需安装npm依赖。保持同一浏览器、127.0.0.1与4173端口以保留本地数据。
