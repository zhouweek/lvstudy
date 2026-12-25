import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const data = JSON.parse(readFileSync(`${root}src/all-book-data.json`, 'utf8'));
const labels = { chinese: '语文', math: '数学', english: '英语' };
const counts = [];
const rows = data.sources.map((source) => {
  const path = `${root}docs/catalog-g${source.grade}.json`;
  const lessons = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')).filter((l) => l.term === source.term && l.subject === source.subject) : [];
  const words = lessons.reduce((n, l) => n + l.words.length, 0);
  counts.push({ grade: source.grade, term: source.term, subject: source.subject, lessons: lessons.length, words });
  return `| ${source.grade}年级${source.term} | ${labels[source.subject]} | ${source.name} | ${source.edition} | ${lessons.length}${source.subject === 'english' ? `／${words}词` : ''} | [${source.source}](${source.url}) |`;
});
const intro = `# 一至六年级上下册教材来源\n\n核对日期：${data.retrieved}。共36册；英语77个单元／模块、1510个单元词汇条目（跨单元重复计数）。目录内置，游戏不请求来源网站。下表数量从隔离Chrome浏览器实际安装目录导出。\n\n语文为统编人教，数学为青岛出版社六三制；英语一、二年级为《新交际英语》山东版，三至六年级为外研三年级起点。语文、数学四至六年级下册来源为平台现行旧版；六年级英语下册采用可核实的现行旧版10模块，其余英语三年级起点册为孙有中主编修订版。页面逐册标注版本，最终以孩子实际课本为准。\n\n| 年级学期 | 学科 | 教材 | 公开来源版本 | 目录条目／词汇 | 来源 |\n| --- | --- | --- | --- | --- | --- |\n`;
const notes = `\n\n## 内容与版权范围\n\n语数目录取自国家中小学智慧教育平台公开教材目录预览；数学按单元、活动和智慧广场记录，没有逐个录入信息窗题目。英语单元和短词汇来自抗遗忘单词表公开整理站，第三方整理不等于出版社授权。只收录标题与短词汇，没有扫描页、课文全文、歌曲、教材答案或出版社音频。\n\n语文练习使用标题字词及原创排序句，拼音、阅读、习作条目配基础句子练习；它们不是完整生字表、拼音课程或阅读理解题。数学知识挑战按照单元标题匹配分数、小数、几何、负数、统计、百分数、比例等基础练习，活动和总复习配基础训练。英语原始词义字段保留整理过程数据，运行时经english-meanings.ts适龄校订与同义干扰项去重；练习释义不是教材官方释义。个别多义词仍需家长结合教材语境核对。\n\n二年级上册保留v1.2已核实的53条目录与练习、稳定课时ID。升级替换其他年级与下册未编辑的旧示例，保留家长修改及全部学习成绩；已有二上删除项不会被补回。\n\n## 可追溯文件\n\n- src/catalog-content.ts：各册语文／数学单元目录。\n- src/all-book-data.json：36册来源、英语各单元词汇与标题字词。\n- src/textbooks.ts：目录组合和兼容升级。\n- docs/catalog-g1.json至catalog-g6.json：测试Chrome实际安装的数据快照，不包含个人数据。\n- docs/test-all-books-report.md：测试结果与截图。\n`;
writeFileSync(`${root}docs/all-textbook-sources.md`, intro + rows.join('\n') + notes.replace('拼音、阅读、习作条目配基础句子练习', '阅读、习作条目配基础句子练习；一年级上册14个拼音课时配拼音闯关'));
writeFileSync(`${root}docs/all-textbook-counts.json`, JSON.stringify(counts, null, 2) + '\n');
console.log(JSON.stringify({ books: counts.length, lessons: counts.reduce((n, c) => n + c.lessons, 0), englishWords: counts.filter((c) => c.subject === 'english').reduce((n, c) => n + c.words, 0), byGrade: [1, 2, 3, 4, 5, 6].map((g) => ({ grade: g, lessons: counts.filter((c) => c.grade === g).reduce((n, c) => n + c.lessons, 0) })) }));
