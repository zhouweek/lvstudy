# 青岛知识岛

面向小学一至六年级的语文、数学、英语学习游戏。当前版本 **v1.4.1**，支持上下册、教材进度设置、五题闯关、成长报告与休息提醒。学习数据保存在用户浏览器中，无需注册或安装数据库。

- **在线使用**：[https://lvstudy.onrender.com](https://lvstudy.onrender.com)
- **源码仓库**：[zhouweek/lvstudy](https://github.com/zhouweek/lvstudy)
- **Render控制台**：[lvstudy静态站点](https://dashboard.render.com/static/srv-dcmv277b9u1s73af2ji0)
- **部署分支**：main
- **本地运行地址**：[http://127.0.0.1:4173](http://127.0.0.1:4173)

本README集中说明功能、代码结构、数据保存、本地开发、GitHub同步和Render部署。在线版直接打开网址即可使用；单机交付包可在本机运行。

## 1. 功能与使用流程

| 功能 | 当前实现 |
| --- | --- |
| 年级和学期 | 一至六年级、上下册切换，各年级独立保留三科进度、教材目录和成绩 |
| 语文 | 汉字辨音、原创句子排序；一年级上册14个拼音课时支持拼音闯关 |
| 数学 | 加减乘除、购物找零、平均分、测量，以及分数、小数、几何、统计、比与比例等单元基础题 |
| 英语 | 按教材单元词汇听音辨义，基础情景对话；本地语音不可用时提供文字提示 |
| 游戏与奖励 | 每轮5个任务，错误反馈、提示、重试和星星奖励 |
| 成长报告 | 当前年级的答题记录、样本量、独立完成率与知识点统计 |
| 家长设置 | 修改教材名称、编辑／新增／排序／删除课时，设置各科进度及连续学习时长 |
| 数据管理 | 自动本地保存、JSON备份导出与导入、清除记录、重置学习数据 |
| 防沉迷 | 默认连续使用30分钟后锁定休息5分钟，可调整为15／20／30分钟，支持主动休息 |
| iPad适配 | 竖屏顶部导航、横屏侧栏、16px触控输入、Safari可视区域避让与键盘快捷操作 |

### 第一次使用

1. 在右上角选择孩子的年级和上／下册。
2. 进入「家长设置」，对照孩子实际课本核对教材版本、目录与字词。
3. 为语文、数学、英语分别选择老师目前教到的课时，保存全部设置。
4. 进入「课程探险」，选择学科与练习模式，开始一轮5个任务。
5. 在「我的成长」查看记录；在「家长设置」定期导出学习备份。

**同步练习**只练当前课时；**已学复习**从第一课到当前课时抽题，不包含后续课时。选择进度代表家长设置的教学范围，应用不会自动获取学校的课堂进度。

独立首次答对得3星；使用提示后首次答对得2星；重试后完成得1星。同一任务不重复计分。已完成成绩立即保存；刷新或结束本轮后，未完成任务会重新生成。

### 拼音闯关入口

选择「一年级 → 上册 → 课程探险 → 语文小岛」，在当前课时选择a o e、i u ü、b p m f等，再点击「开始本轮探险」。

拼音小邮差支持声母／韵母分类、简单拼读、整体认读音节、四声辨认和标调选择。采用看卡片作答，不直接用中文语音系统朗读拉丁字母；读音请由家长示范，不进行录音或发音评分。

## 2. 教材数据与适用范围

### iPad Safari使用

iPad可直接打开公网网站。平板宽度不超过1024px时采用顶部导航，较宽横屏保留侧栏；横竖屏切换不会提交或清空正在编辑的内容。输入框字号至少16px，保留用户缩放能力，并使用安全区域和动态视口约束底部栏、弹窗。

检测到软键盘缩小可视区域后，会暂时隐藏底部计时栏、滚动露出输入框，并显示「完成输入／保存设置」或游戏中的「检查答案」。隐藏计时栏不暂停或重置防沉迷计时。页面底部增加滚动空间，长文本框限制在可视区域内；关闭键盘后恢复正常布局。

WebKit测试模拟可视区域resize／scroll事件，不能代替iPad真机系统键盘。浮动键盘未必触发可视区域变化，其遮挡位置无法可靠自动判断；仍需真机检查浮动键盘、系统工具栏和实际安全区表现。详细验收见 [iPad专项报告](docs/test-ipad-report.md)。

已内置一至六年级上下册三科共 **36册、741条目录**：

| 学科 | 教材及内容 |
| --- | --- |
| 语文 | 统编人教版，共531条目录 |
| 数学 | 青岛出版社六三制，共133条单元、活动及智慧广场目录 |
| 英语一、二年级 | 外研社《新交际英语》山东版 |
| 英语三至六年级 | 外研社三年级起点教材 |
| 英语合计 | 77个单元／模块，1510个单元词汇条目，跨单元重复词重复计数 |

首页、课程探险和家长设置均显示教材与来源。语文、数学四至六年级下册的公开来源为平台现行旧版；六年级英语下册为可核实的旧版10模块，其余三年级起点英语来源为孙有中主编修订版。**最终以孩子的课本封面、版次和目录为准。**

目录和短词汇内置于程序，不需要实时访问教材网站；点击来源链接时才访问外部站点。游戏为原创基础练习，未复制教材扫描页、课文全文、歌曲或出版社音频，也未覆盖全部生字表、课后题和实践活动。一、二年级英语可用于启蒙，不假定所有学校在这些年级开设英语。

逐册来源及数量见[教材来源清单](docs/all-textbook-sources.md)、[目录数量](docs/all-textbook-counts.json)；二年级上册的核对详情见[原始来源说明](docs/textbook-sources.md)。

## 3. 技术栈与运行架构

| 层次 | 技术 | 用途 |
| --- | --- | --- |
| 页面 | React 19、TypeScript 5 | 页面、家长设置、游戏交互与类型约束 |
| 构建 | Vite 6 | 本地开发与生成dist静态文件 |
| 样式 | 原生CSS | 响应式布局；图形使用SVG、CSS和emoji |
| 学习数据 | IndexedDB | 当前浏览器的教材、进度、成绩和健康计时 |
| 标签页同步 | BroadcastChannel | 通知其他标签页重新读取共享数据 |
| 本地启动 | Node.js内置HTTP模块 | 提供本机静态文件服务 |
| 公网托管 | Render Static Site | 构建并通过HTTPS分发静态文件 |
| 核心测试 | Vitest、fake-indexeddb | 业务规则、数据迁移、备份及计时 |
| 浏览器测试 | Playwright、本机Chrome | 页面交互、持久化、布局及公网流程 |

应用没有业务后端、MySQL、云数据库、账号系统或付费AI接口；项目不需要自行配置Docker、Nginx。Node.js在本地负责提供静态文件，在Render负责构建；线上学习记录由浏览器直接保存。

运行链路：

1. 本地Node服务或Render向浏览器提供HTML、JavaScript、CSS和内置教材数据。
2. React加载页面，从IndexedDB读取并校验学习状态，按需升级教材目录。
3. 家长设置和完成任务通过IndexedDB事务保存。
4. 成长报告从当前年级记录计算；多个标签页共享健康计时。

## 4. 代码结构

~~~text
lvstudy/
├── README.md                   # 项目、开发、数据及部署说明
├── package.json                # 依赖与npm命令
├── package-lock.json           # 固定依赖版本
├── .node-version               # Node.js 22.22.1
├── render.yaml                 # Render静态站点配置
├── index.html                  # 页面入口
├── vite.config.ts              # Vite配置
├── playwright.config.ts        # 本地／公网浏览器验收配置
├── src/
│   ├── main.tsx                # React入口
│   ├── App.tsx                 # 页面导航、年级切换、游戏启动及状态协调
│   ├── Game.tsx                # 作答、提示、重试、语音与星星反馈
│   ├── Parent.tsx              # 家长设置、课时编辑和备份入口
│   ├── TextbookInfo.tsx        # 教材、版本、来源和范围说明
│   ├── types.ts                # 学习状态、课时、题目和记录的数据类型
│   ├── core.ts                 # 校验、年级档案、练习范围、成绩及防沉迷规则
│   ├── db.ts                   # IndexedDB读写事务与跨标签共享状态
│   ├── useViewport.ts          # Safari可视区域、输入避让和键盘状态
│   ├── curriculum.ts           # 知识点、题目生成和五题组卷
│   ├── textbooks.ts            # 全册目录组合、来源查询及旧数据升级
│   ├── catalog-content.ts      # 语文／数学各册目录
│   ├── all-book-data.json      # 教材来源、英语单元词汇与语文字词
│   ├── pinyin.ts               # 拼音分类、拼读、整体认读和标调题
│   ├── math-tasks.ts           # 数学单元原创基础题
│   ├── english-meanings.ts     # 适龄英语释义整理
│   ├── Icons.tsx / Modal.tsx   # 图形与通用弹窗
│   └── styles.css              # 全站样式
├── scripts/
│   ├── serve.mjs               # 本机静态服务器
│   └── export-textbook-docs.mjs # 从目录快照生成来源清单
├── tests/                      # 核心、数据库、年级、教材与拼音单元测试
├── e2e/                        # Chrome页面及全册游戏验收
├── docs/                       # 设计、来源、测试、发布记录和截图
├── 启动知识岛.command          # macOS单机启动器
├── 启动知识岛.cmd              # Windows单机启动器
└── dist/                       # 构建产物，不提交Git；单机包内包含
~~~

主要修改入口：

| 需求 | 文件 |
| --- | --- |
| 修改页面、导航或游戏启动 | [App.tsx](src/App.tsx) |
| 修改作答交互、提示和奖励显示 | [Game.tsx](src/Game.tsx) |
| 修改家长设置与课时编辑 | [Parent.tsx](src/Parent.tsx) |
| 补充教材目录与词汇 | [catalog-content.ts](src/catalog-content.ts)、[all-book-data.json](src/all-book-data.json)、[textbooks.ts](src/textbooks.ts) |
| 调整题目规则 | [curriculum.ts](src/curriculum.ts)、[pinyin.ts](src/pinyin.ts)、[math-tasks.ts](src/math-tasks.ts) |
| 调整数据校验或防沉迷 | [core.ts](src/core.ts)、[db.ts](src/db.ts) |
| 修改公网构建配置 | [render.yaml](render.yaml)、[.node-version](.node-version) |

## 5. IndexedDB、本地数据与备份

IndexedDB是浏览器自带的本地数据库。数据库名为qingdao-knowledge-island-v1，state存储中分别保存learning和health。

| 数据 | 保存内容 |
| --- | --- |
| learning | 昵称、当前年级和学期、各年级档案、教材目录、三科进度、家长核对状态、时长设置及答题记录 |
| health | 累计使用时长、最后心跳时间、休息截止时间、当天使用时长 |

每个年级独立保存目录、上下册进度和核对状态；成绩带年级字段，报告按当前年级统计。昵称、连续使用时长设置和健康计时全局共享。切换年级不会清零防沉迷计时。

数据按**浏览器、用户配置和网站来源（协议、域名、端口）**隔离。正常窗口刷新或关闭后通常仍保留，但以下情况不会自动同步：

- Chrome与Edge、不同电脑、手机之间。
- 127.0.0.1与localhost之间，或不同端口之间。
- 本地地址与https://lvstudy.onrender.com之间。

GitHub保存代码、内置教材和文档；Render发布程序静态文件，**两者都不接收孩子的学习成绩**。清除站点数据、隐私窗口关闭或浏览器回收存储可能造成数据丢失，因此需要文件备份。

### 备份和迁移

1. 在原浏览器打开网站，进入「家长设置 → 导出学习备份」，保存JSON文件。
2. 到新浏览器、新设备或公网版打开网站，进入「家长设置 → 导入学习备份」。
3. 选择文件并确认覆盖；检查浏览器下载列表，保存覆盖前自动发起的旧数据备份。

备份包含学习设置、各年级目录和成绩，**不包含防沉迷计时**。导入不重置目标浏览器现有健康状态。格式、版本、课时或记录不合法以及超过4MB的文件会被拒绝，原数据保留。

「清除学习记录」清除星星、徽章和答题记录，保留教材、进度与健康状态；「重置全部学习数据」恢复内置目录与初始设置，同样保留健康计时。两者均需确认。最多保存最近5000条答题记录。

旧版本数据会在原IndexedDB内升级，保留家长修改、有效进度和成绩。v1.4只升级v1.3中未修改的拼音课时；修改或删除过的课时不会被重新覆盖。

## 6. 防沉迷机制

默认连续使用30分钟，家长可设置15、20或30分钟。达到时限后暂停操作，锁定休息5分钟；到期后点击继续。也可点击「休息一下」主动休息。

可见页面（含家长设置）累计时长；后台不持续累计。多个标签页共享同一计时状态。刷新、切年级、切学科、导入备份或清除学习记录不会清零；连续离开应用至少5分钟视为完成休息，休息截止时间也会持久保存。

这是家庭休息提醒，不是防篡改认证。人为修改系统时间、程序或清除站点数据仍可能绕过；家长设置没有账号或密码。

## 7. 获取源码与本地运行

### 环境

- Node.js 22或以上；本项目与Render固定使用 **22.22.1**。
- npm随Node.js安装。
- 源码开发需要Git和首次安装依赖的网络连接。
- 仅在线使用网站时，不需要安装Node.js。

### 从GitHub运行源码

~~~sh
git clone https://github.com/zhouweek/lvstudy.git
cd lvstudy
npm ci
npm run build
npm start
~~~

打开http://127.0.0.1:4173。源码仓库不包含dist，首次使用必须先构建；不要克隆后直接双击启动器。

已配置GitHub SSH密钥时，也可用以下仓库地址克隆：

~~~sh
git clone git@github.com:zhouweek/lvstudy.git
~~~

### 使用单机交付包

下载仓库中的青岛知识岛-v1.4-单机交付.zip并解压。包内已包含dist，安装Node.js后无需再安装npm依赖或构建。

- macOS：双击「启动知识岛.command」。
- Windows：双击「启动知识岛.cmd」。
- 终端启动：

~~~sh
node scripts/serve.mjs --open
~~~

保持启动终端打开，关闭终端会停止本机服务，已保存的浏览器数据不会因此清除。本机服务只绑定127.0.0.1:4173，其他设备无法访问。

同目录重复启动会复用已有服务；其他程序占用端口时提示冲突，不自动切换端口。不要直接双击dist/index.html，使用本地服务器打开。

### 开发模式和常用命令

~~~sh
npm ci
npm run dev
~~~

依赖下载较慢时可使用公共镜像：

~~~sh
npm ci --registry=https://registry.npmmirror.com
~~~

| 命令 | 用途 |
| --- | --- |
| npm run dev | 本机开发，源码修改后自动更新页面 |
| npm run build | TypeScript检查并生成dist |
| npm start | 提供已有dist，不会自动重新编译 |
| npm run check | TypeScript检查 |
| npm test | 核心单元测试 |
| npx playwright test | 本机Chrome验收 |

开发服务和成品服务都使用4173，同一时刻只运行一个。源码修改后使用成品服务，需要重新执行npm run build。

## 8. Render部署

当前线上使用 **Render免费Static Site**，地址为https://lvstudy.onrender.com。运行公网版无需保持本地终端打开。

### 控制台手动部署

1. 登录[Render Dashboard](https://dashboard.render.com)，选择「New → Static Site」。
2. 连接GitHub账号，选择zhouweek/lvstudy仓库。
3. 按下表填写配置。
4. 点击「Deploy Static Site」，等待构建完成。
5. 确认状态为Live，打开Render提供的HTTPS地址。

| 配置项 | 当前值 |
| --- | --- |
| Service Type | Static Site |
| Name | lvstudy；另建站点时使用可用的唯一名称 |
| Branch | main |
| Root Directory | 留空，使用仓库根目录 |
| Build Command | npm ci && npm run build |
| Publish Directory | dist |
| Node版本 | 由.node-version指定22.22.1 |
| 环境变量 | 无需业务环境变量 |
| 数据库 | 无需配置 |
| Start Command | 静态站点无需启动命令 |

**选择Static Site，而不是需要启动服务器的Web Service。** 本机启动器serve.mjs只监听127.0.0.1:4173，不适合作为Render Web Service启动命令。

### 使用render.yaml

仓库根目录的配置内容为：

~~~yaml
services:
  - type: web
    name: lvstudy
    runtime: static
    buildCommand: npm ci && npm run build
    staticPublishPath: dist
~~~

Blueprint中的runtime: static表示静态站点。也可在Render中通过Blueprint连接本仓库，由render.yaml创建服务；当前已发布站点通过控制台手动创建。正常维护现有站点时直接更新源码即可，无需另建站点。

### 更新线上版本

修改完成并验证后提交到main，例如：

~~~sh
git add .
git commit -m "feat: update learning island"
git push origin main
~~~

在Render开启自动部署时，main更新会触发构建；若未开启，可在当前站点点击「Manual Deploy → Deploy latest commit」。等待Live并核对部署提交，再刷新公网网站。配置命令会重新生成dist，不能仅凭GitHub提交成功判断页面已更新。

不要将.env、node_modules、构建缓存或个人学习备份提交到仓库。.gitignore已排除依赖、dist、日志及.env文件；个人备份文件仍需自行避免加入Git暂存区。内置教材、源码、截图、说明和交付包已入库。

## 9. 测试与已记录的验收结果

核心测试：

~~~sh
npm test
~~~

本机浏览器验收：先在一个终端运行npm start，再在另一终端执行：

~~~sh
npx playwright test
~~~

需要本机已安装Chrome；常规回归可执行npx playwright test --project=chrome。Playwright使用隔离浏览器环境，不污染普通Chrome中的学习记录。截图保存在docs/evidence、docs/pinyin-evidence和docs/ipad-evidence，测试报告与trace输出到/tmp。

iPad WebKit专项需要先安装测试内核：

~~~sh
npx playwright install webkit
npx playwright test --project=ipad-webkit
~~~

该专项使用独立临时WebKit用户数据目录；模拟iPad触控、横竖屏和键盘引起的可视视口变化，不会在产品中增加测试开关。

在Mac受限沙箱中，WebKit仍可能尝试初始化全局系统缓存。当前专项日志中6个WebKit场景通过，但环境报告了该缓存写入限制；限制详情见专项报告，不将模拟结果表述为iPad真机验收。

公网验收无需启动本机服务：

~~~sh
PLAYWRIGHT_BASE_URL=https://lvstudy.onrender.com npx playwright test
~~~

上面的环境变量写法适用于macOS／Linux；Windows PowerShell使用：

~~~powershell
$env:PLAYWRIGHT_BASE_URL="https://lvstudy.onrender.com"
npx playwright test
~~~

2026-12-25已记录的v1.4验收结果：

| 检查 | 结果 |
| --- | --- |
| 核心测试 | 130项通过 |
| 本机Chrome场景 | 36项通过 |
| 公网Chrome场景 | 36项通过，57.2秒 |
| TypeScript和构建 | 通过 |
| 公网首页 | HTTP 200 |
| 公网JS／CSS | 与已验收v1.4构建逐字节一致 |

覆盖范围包括三科游戏、一至六年级上下册、拼音、成绩保存、家长编辑、备份、跨标签同步、手机／平板布局及防沉迷。时限边界使用模拟时间验证，不等于实际连续等待30分钟。

首次部署提交为453c4ab，Render服务ID为srv-dcmv277b9u1s73af2ji0。完整证据见[拼音验收报告](docs/test-pinyin-report.md)、[公网发布记录](docs/render-release.md)及[公网截图](docs/render-evidence/01-home.png)。

## 10. 常见问题

**为什么GitHub下载后不能直接启动？**

源码仓库不包含dist；执行npm ci和npm run build后再启动。单机ZIP交付包已含构建产物。

**为什么换电脑或从本地切到公网后没有成绩？**

IndexedDB按浏览器和网站来源隔离，不是云同步。使用家长设置导出／导入学习备份。

**为什么刷新或改年级不能跳过休息？**

健康计时保存在IndexedDB中，各年级和标签页共享；这是设计行为。

**为什么Render提示端口或启动失败？**

确认服务类型为Static Site，发布目录为dist。当前本机启动脚本不适合Render Web Service。

**为什么源码修改后仍看到旧页面？**

本机成品服务需要重新构建；公网需要等Render部署Live并确认提交，再刷新。开发模式使用npm run dev。

**为什么英语或拼音没有朗读？**

英语只使用设备本地语音，缺少语音包时提供文字提示；拼音采用看卡片练习，避免中文TTS错误朗读拼音字母。

## 11. 进一步资料

本README已包含独立完成开发、运行和部署所需的主要步骤。以下文件保留详细来源、设计及历史验证证据：

| 文档 | 内容 |
| --- | --- |
| [设计说明](docs/design.md) | 需求、架构、数据模型与防沉迷状态机 |
| [实施清单](docs/tasks.md) | 各版本实施记录 |
| [全册来源](docs/all-textbook-sources.md) | 36册版本、目录与来源 |
| [全册验收](docs/test-all-books-report.md) | v1.3目录与兼容升级 |
| [拼音验收](docs/test-pinyin-report.md) | v1.4拼音功能与数据升级 |
| [Render配置说明](docs/render-deployment.md) | 部署参数和本地数据迁移 |
| [公网发布记录](docs/render-release.md) | 实际部署、测试和截图 |
| [iPad专项报告](docs/test-ipad-report.md) | v1.4.1横竖屏、分屏、可视区域与键盘验证 |
