import { createLessons, createLearningState, SUBJECTS, GRADES } from './curriculum';
import type {
  Grade,
  GradeProfile,
  LearningState,
  Lesson,
  Skill,
  Subject,
  Term,
  Word,
} from './types';
import data from './all-book-data.json' with { type: 'json' };
import { CHINESE_CATALOG, MATH_CATALOG, NO_GARDEN, READING_UNIT } from './catalog-content';
import { exerciseWord } from './english-meanings';
import { isPinyinLesson } from './pinyin';

export const TEXTBOOK_REVISION = 'qingdao-all-books-2026-v3';
const detail = (id: string) =>
  `https://basic.smartedu.cn/tchMaterial/detail?contentType=assets_document&contentId=${id}&catalogType=tchMaterial&subCatalog=tchMaterial`;
export const TEXTBOOKS: Record<
  Subject,
  { name: string; url: string; source: string; note: string }
> = {
  chinese: {
    name: '统编人教版《语文》',
    url: detail('2ce8f153-7bff-4c97-b6db-9aac414fea19'),
    source: '国家中小学智慧教育平台',
    note: '二年级上册 · 8 个单元、36 个目录条目；目录取自官方预览，识字与句子题为原创练习。',
  },
  math: {
    name: '青岛出版社《数学》·六三制',
    url: detail('411b72de-8888-4d7d-9fe8-bdfff4ee301f'),
    source: '国家中小学智慧教育平台',
    note: '二年级上册 · 7 个单元及活动目录；2026 年 7 月第 2 版。练习覆盖分类、乘除法、厘米和米。',
  },
  english: {
    name: '外研社《新交际英语》·山东版',
    url: 'https://word.threeher.cn/books/78346f0d6cbd9357/',
    source: '抗遗忘单词表（公开整理站）',
    note: '二年级上册 · 6 个主题单元、65 个词汇；单元名另与学科网目录核对，释义和练习由本应用编写。',
  },
};

// Only titles and short vocabulary are included; no textbook passages or scans are redistributed.
const cnUnits: [string, string, string, string][] = [
  ['小蝌蚪找妈妈', '塘|táng|🏞️;蛙|wā|🐸', '小蝌蚪|在池塘里|游泳', '我是什么'],
  ['我是什么', '汽|qì|☁️;水|shuǐ|💧', '水|变成|白云', '植物妈妈有办法'],
  ['植物妈妈有办法', '种|zhǒng|🌱;豆|dòu|🫘', '种子|乘着风|去旅行', ''],
  ['场景歌', '帆|fān|⛵;桥|qiáo|🌉', '一艘帆船|驶向|远方', ''],
  ['树之歌', '杨|yáng|🌳;松|sōng|🌲', '高大的树|长在|路边', ''],
  ['拍手歌', '雀|què|🐦;虎|hǔ|🐯', '小朋友|一起|拍手', ''],
  ['田家四季歌', '麦|mài|🌾;忙|máng|🧑‍🌾', '农民|在田里|收麦子', ''],
  ['彩虹', '虹|hóng|🌈;晴|qíng|☀️', '雨后|天空中|出现彩虹', ''],
  ['去外婆家', '婆|pó|👵;家|jiā|🏡', '我|和妈妈|去外婆家', ''],
  ['数星星的孩子', '星|xīng|⭐;夜|yè|🌙', '孩子|在院子里|数星星', ''],
  ['古诗二首（登鹳雀楼、望庐山瀑布）', '楼|lóu|🏯;河|hé|🌊', '我|登上高楼|看远方', ''],
  ['黄山奇石', '石|shí|🪨;奇|qí|✨', '山上的石头|形状|很奇特', ''],
  ['日月潭', '湖|hú|🏞️;岛|dǎo|🏝️', '清清的湖水|映着|蓝天', ''],
  ['葡萄沟', '葡|pú|🍇;沟|gōu|🏞️', '架子上|挂着|一串葡萄', ''],
  ['坐井观天', '井|jǐng|🕳️;天|tiān|☁️', '小青蛙|抬起头|看天空', ''],
  ['寒号鸟', '寒|hán|❄️;暖|nuǎn|☀️', '冬天来了|我们|穿上外套', ''],
  ['我要的是葫芦', '叶|yè|🍃;虫|chóng|🐛', '叶子上|有|一只小虫', ''],
  ['八角楼上', '灯|dēng|💡;光|guāng|✨', '灯光|照亮了|房间', ''],
  ['朱德的扁担', '担|dàn|🧺;粮|liáng|🌾', '大家|一起|运粮食', ''],
  ['难忘的泼水节', '节|jié|🎉;泼|pō|💦', '人们|快乐地|互相祝福', ''],
  ['刘胡兰', '勇|yǒng|💪;敢|gǎn|⭐', '我|学习|勇敢的精神', ''],
  ['古诗二首（江雪、敕勒歌）', '雪|xuě|❄️;草|cǎo|🌱', '雪花|轻轻地|落下来', ''],
  ['雾在哪里', '雾|wù|🌫️;岸|àn|🏖️', '晨雾|遮住了|远处的山', ''],
  ['雪孩子', '雪|xuě|❄️;救|jiù|🛟', '朋友|及时|伸出援手', ''],
  ['称赞', '赞|zàn|👍;椅|yǐ|🪑', '我|称赞|朋友的作品', ''],
  ['纸船和风筝', '纸|zhǐ|📄;筝|zhēng|🪁', '小朋友|在公园里|放风筝', ''],
  ['快乐的小河', '河|hé|🌊;乐|lè|😊', '小河|唱着歌|流向远方', ''],
];
const parseWords = (raw: string): Word[] =>
  raw.split(';').map((s) => {
    const [text, clue, icon] = s.split('|');
    return { text, clue, icon };
  });
function chineseLessons(): Lesson[] {
  const counts = [3, 4, 3, 4, 3, 4, 3, 3];
  let offset = 0;
  return counts.flatMap((count, u) => {
    const lessons = cnUnits
      .slice(offset, offset + count)
      .map(([title, words, sentence], i): Lesson => ({
        id: `book-g2-cn-u${u + 1}-${i + 1}`,
        grade: 2,
        subject: 'chinese',
        term: '上册',
        unit: `第${u + 1}单元${u === 1 ? ' · 识字' : ''}`,
        title,
        skills: ['characters', 'sentences'],
        words: parseWords(words),
        sentences: [sentence.split('|')],
      }));
    offset += count;
    const review = {
      ...structuredClone(lessons[0]),
      id: `book-g2-cn-u${u + 1}-garden`,
      title: `语文园地${['一', '二', '三', '四', '五', '六', '七', '八'][u]}`,
    };
    lessons.push(review);
    if (u === 0)
      lessons.push({
        ...structuredClone(review),
        id: 'book-g2-cn-reading',
        title: '快乐读书吧',
        skills: ['sentences'],
        sentences: [['我', '每天', '读一会儿书']],
      });
    return lessons;
  });
}
const mathUnits: [string, string, Skill[]][] = [
  ['第一单元', '妈妈的小帮手——分类（一）', ['classify']],
  ['第二单元', '中国戏法和杂技——表内乘法（一）', ['multiply']],
  ['第三单元', '多彩的社团——表内乘法（二）', ['multiply']],
  ['第四单元', '传统节日——除法初步', ['divide']],
  ['第五单元', '教室里的测量——厘米、米', ['length']],
  ['第六单元', '变废为宝——表内除法', ['divide']],
  ['第七单元', '过年——总复习', ['classify', 'multiply', 'divide', 'length']],
];
const englishUnits: [string, string][] = [
  [
    'Feelings',
    "feeling|感受|😊;sad|难过的|😢;angry|生气的|😠;tired|疲倦的|😴;hungry|饥饿的|🍽️;fun|乐趣|🎉;show|展示|🎭;turn|轮到的机会|🔄;apple|苹果|🍎;o'clock|整点|🕒;want|想要|🙋;for|为了；给|🎁;dinner|晚餐|🍲",
  ],
  [
    'Yummy, yummy food!',
    'eat|吃|🍽️;banana|香蕉|🍌;yummy|好吃的|😋;rice|米饭|🍚;noodle|面条|🍜;milk|牛奶|🥛;bread|面包|🍞;like|喜欢|❤️;but|但是|↔️;food|食物|🍱;us|我们（宾格）|👫;cake|蛋糕|🍰;sweet|甜的|🍬;ice cream|冰淇淋|🍦',
  ],
  [
    'Weather',
    'weather|天气|🌤️;windy|有风的|🍃;snowy|下雪的|❄️;rainy|下雨的|🌧️;sunny|晴朗的|☀️;worry|担心|😟;wait|等待|⏳;later|稍后|🕓;egg|鸡蛋|🥚;other|其他的|🧩;in|在……里面|📦',
  ],
  [
    'Seasons',
    'spring|春天|🌸;summer|夏天|🏖️;autumn|秋天|🍂;winter|冬天|☃️;season|季节|🌳;year|年|📅;lots of|许多|🔢;make|制作|🛠️;some|一些|🧺;hat|帽子|👒',
  ],
  [
    'Clothes',
    'clothes|衣服|👕;shirt|衬衫|👔;skirt|裙子|👗;coat|外套|🧥;shoe|鞋|👟;put|放；穿戴|👐;them|他们；它们（宾格）|👫;sun|太阳|☀️;sit|坐|🪑;jump|跳|🐇;favourite|最喜欢的|⭐',
  ],
  [
    'Happy holiday!',
    'holiday|假日|🎉;paper-cut|剪纸|✂️;up|向上|⬆️;lucky|幸运的|🍀;kite|风筝|🪁;card|卡片|💌',
  ],
];
export function sourcedLessons(): Lesson[] {
  return [
    ...chineseLessons(),
    ...mathUnits.map(([unit, title, skills], i): Lesson => ({
      id: `book-g2-math-${i + 1}`,
      grade: 2,
      subject: 'math',
      term: '上册',
      unit,
      title,
      skills,
      words: [],
      sentences: [],
    })),
    ...[
      ['智慧广场', '分类数图形', ['shapeCount']],
      ['主题活动', '我们的校园', ['length']],
      ['主题活动', '身体上的小尺子', ['length']],
      ['智慧广场', '列举', ['enumerate']],
    ].map(([unit, title, skills], i): Lesson => ({
      id: `book-g2-math-extra-${i}`,
      grade: 2,
      subject: 'math',
      term: '上册',
      unit: unit as string,
      title: title as string,
      skills: skills as Skill[],
      words: [],
      sentences: [],
    })),
    ...englishUnits.map(([title, words], i): Lesson => ({
      id: `book-g2-en-${i + 1}`,
      grade: 2,
      subject: 'english',
      term: '上册',
      unit: `Unit ${i + 1}`,
      title,
      skills: ['words'],
      words: parseWords(words),
      sentences: [],
    })),
  ];
}

export function textbookSource(grade: Grade, term: Term, subject: Subject) {
  const source = data.sources.find(
    (s) => s.grade === grade && s.term === term && s.subject === subject,
  )!;
  const lessons = fullCatalog(grade).filter((l) => l.term === term && l.subject === subject);
  return {
    ...source,
    note: `${grade}年级${term} · ${lessons.length} 个目录条目${subject === 'english' ? `、${lessons.reduce((n, l) => n + l.words.length, 0)} 个词汇` : ''}；${source.edition}。`,
  };
}

const catalogs = new Map<Grade, Lesson[]>();
export function fullCatalog(grade: Grade): Lesson[] {
  const cached = catalogs.get(grade);
  if (cached) return structuredClone(cached);
  const lessons: Lesson[] = grade === 2 ? sourcedLessons() : [];
  for (const term of ['上册', '下册'] as Term[]) {
    if (grade === 2 && term === '上册') continue;
    const key = `${grade}-${term}`;
    const base = { grade, term, words: [], sentences: [] };
    CHINESE_CATALOG[key].forEach((row, unitIndex) => {
      const unit = `第${unitIndex + 1}单元`;
      const titles = row.split('|');
      if (!(NO_GARDEN[key] || []).includes(unitIndex + 1))
        titles.push(`语文园地${'一二三四五六七八'[unitIndex]}`);
      if (READING_UNIT[key] === unitIndex + 1) titles.push('快乐读书吧');
      titles.forEach((title, i) => {
        const words = ((data.chineseWords as Record<string, Word[]>)[title] || []).filter(
          (w, idx, list) => list.findIndex((v) => v.clue === w.clue) === idx,
        );
        // Pinyin/reading/writing sections use original sentence practice, not invented textbook characters.
        lessons.push({
          ...base,
          id: `book-g${grade}-cn-${term}-u${unitIndex + 1}-${i + 1}`,
          subject: 'chinese',
          unit,
          title,
          skills: isPinyinLesson({ grade, term, subject: 'chinese', title })
            ? ['pinyin']
            : words.length >= 2
              ? ['characters', 'sentences']
              : ['sentences'],
          words,
          sentences: [
            ['我', '认真学习', `《${title.slice(0, 25)}》`],
            ['我们', '一起', '分享学习收获'],
          ],
        });
      });
    });
    MATH_CATALOG[key].forEach((row, i) => {
      const [unit, ...rest] = row.split('：');
      lessons.push({
        ...base,
        id: `book-g${grade}-math-${term}-${i + 1}`,
        subject: 'math',
        unit,
        title: rest.join('：'),
        skills: ['concept'],
      });
    });
    data.english
      .filter((l) => l.grade === grade && l.term === term)
      .forEach((l, i) => {
        lessons.push({
          ...base,
          id: `book-g${grade}-en-${term}-${i + 1}`,
          subject: 'english',
          unit: l.unit,
          title: l.title,
          skills: ['words'],
          words: l.words.map(exerciseWord),
        });
      });
  }
  catalogs.set(grade, lessons);
  return structuredClone(lessons);
}

function installProfile(profile: GradeProfile, grade: Grade): GradeProfile {
  if (profile.textbookRevision === TEXTBOOK_REVISION) return profile;
  const next = structuredClone(profile);
  if (profile.textbookRevision === 'qingdao-all-books-2026-v2') {
    const catalog = fullCatalog(grade);
    let changed = false;
    next.lessons = next.lessons.map((lesson) => {
      const preset = catalog.find((l) => l.id === lesson.id && isPinyinLesson(l));
      if (!preset) return lesson;
      const old = {
        ...preset,
        skills: preset.words.length >= 2 ? ['characters', 'sentences'] : ['sentences'],
      };
      if (
        !(Object.keys(old) as (keyof Lesson)[]).every(
          (key) => JSON.stringify(old[key]) === JSON.stringify(lesson[key]),
        )
      )
        return lesson;
      changed = true;
      return preset;
    });
    if (changed) next.confirmed = false;
    next.textbookRevision = TEXTBOOK_REVISION;
    return next;
  }
  const samples = createLessons(grade);
  const removed = new Set<string>();
  // Only replace untouched upper-semester examples. Parent-edited entries remain available.
  next.lessons = next.lessons.filter((l) => {
    const original = samples.find((s) => s.id === l.id);
    const replace =
      original &&
      (Object.keys(original) as (keyof Lesson)[]).every(
        (key) => JSON.stringify(l[key]) === JSON.stringify(original[key]),
      );
    if (replace) removed.add(l.id);
    return !replace;
  });
  const preset = fullCatalog(grade);
  // v1.2's verified grade-two upper book is retained, including parent edits and deletions.
  const wasInstalled = grade === 2 && profile.textbookRevision === 'qingdao-g2-upper-2026-v1';
  const additions = preset.filter((p) => !(wasInstalled && p.term === '上册'));
  next.lessons = [
    ...additions.filter((p) => !next.lessons.some((l) => l.id === p.id)),
    ...next.lessons,
  ];
  const defaults = createLearningState(grade).books;
  for (const subject of SUBJECTS) {
    if (
      next.books[subject] === defaults[subject] ||
      (grade === 2 && next.books[subject] === TEXTBOOKS[subject].name)
    )
      next.books[subject] = data.sources.find(
        (s) => s.grade === grade && s.term === profile.term && s.subject === subject,
      )!.name;
    for (const term of ['上册', '下册'] as Term[]) {
      if (removed.has(next.progress[term][subject]))
        next.progress[term][subject] = next.lessons.find(
          (l) => l.subject === subject && l.term === term,
        )!.id;
    }
  }
  next.confirmed = false;
  next.textbookRevision = TEXTBOOK_REVISION;
  return next;
}
export function installTextbooks(state: LearningState): LearningState {
  let next = { ...state, ...installProfile(state, state.grade), profiles: { ...state.profiles } };
  for (const grade of GRADES)
    if (state.profiles[grade]) next.profiles[grade] = installProfile(state.profiles[grade]!, grade);
  return next;
}
