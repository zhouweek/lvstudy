import type { Grade, LearningState, Lesson, Question, Skill, Subject, Term, Word } from './types';
import { mathTask } from './math-tasks';
import { pinyinTask } from './pinyin';

export const GRADES: Grade[] = [1, 2, 3, 4, 5, 6];
export const GRADE_LABEL: Record<Grade, string> = {
  1: '一年级',
  2: '二年级',
  3: '三年级',
  4: '四年级',
  5: '五年级',
  6: '六年级',
};

export const SUBJECTS: Subject[] = ['chinese', 'math', 'english'];
export const SUBJECT_LABEL: Record<Subject, string> = {
  chinese: '语文',
  math: '数学',
  english: '英语',
};
export const SKILLS: Record<Subject, Skill[]> = {
  chinese: ['characters', 'sentences', 'pinyin'],
  math: [
    'add',
    'subtract',
    'multiply',
    'divide',
    'money',
    'length',
    'clock',
    'classify',
    'shapeCount',
    'enumerate',
    'concept',
  ],
  english: ['words', 'dialogue'],
};
export const SKILL_LABEL: Record<Skill, string> = {
  characters: '识字辨音',
  sentences: '词句排序',
  pinyin: '拼音闯关',
  add: '加法',
  subtract: '减法',
  multiply: '乘法',
  divide: '平均分',
  money: '人民币',
  length: '长度测量',
  clock: '认识时间',
  classify: '分类整理',
  shapeCount: '分类数图形',
  enumerate: '有序列举',
  concept: '数学知识挑战',
  words: '听音识词',
  dialogue: '情景对话',
};
const han: Word[] = [
  { text: '海', clue: 'hǎi', icon: '🌊' },
  { text: '山', clue: 'shān', icon: '⛰️' },
  { text: '花', clue: 'huā', icon: '🌸' },
  { text: '鸟', clue: 'niǎo', icon: '🐦' },
  { text: '树', clue: 'shù', icon: '🌳' },
  { text: '雨', clue: 'yǔ', icon: '🌧️' },
  { text: '船', clue: 'chuán', icon: '⛵' },
  { text: '鱼', clue: 'yú', icon: '🐟' },
  { text: '风', clue: 'fēng', icon: '🍃' },
  { text: '云', clue: 'yún', icon: '☁️' },
  { text: '雪', clue: 'xuě', icon: '❄️' },
  { text: '星', clue: 'xīng', icon: '⭐' },
];
const en: Word[][] = [
  [
    { text: 'cat', clue: '猫', icon: '🐱' },
    { text: 'dog', clue: '狗', icon: '🐶' },
    { text: 'bird', clue: '鸟', icon: '🐦' },
    { text: 'fish', clue: '鱼', icon: '🐟' },
  ],
  [
    { text: 'red', clue: '红色', icon: '🔴' },
    { text: 'blue', clue: '蓝色', icon: '🔵' },
    { text: 'green', clue: '绿色', icon: '🟢' },
    { text: 'yellow', clue: '黄色', icon: '🟡' },
  ],
  [
    { text: 'apple', clue: '苹果', icon: '🍎' },
    { text: 'banana', clue: '香蕉', icon: '🍌' },
    { text: 'orange', clue: '橙子', icon: '🍊' },
    { text: 'pear', clue: '梨', icon: '🍐' },
  ],
  [
    { text: 'one', clue: '一', icon: '1️⃣' },
    { text: 'two', clue: '二', icon: '2️⃣' },
    { text: 'three', clue: '三', icon: '3️⃣' },
    { text: 'four', clue: '四', icon: '4️⃣' },
  ],
  [
    { text: 'book', clue: '书', icon: '📖' },
    { text: 'pencil', clue: '铅笔', icon: '✏️' },
    { text: 'bag', clue: '书包', icon: '🎒' },
    { text: 'ruler', clue: '尺子', icon: '📏' },
  ],
  [
    { text: 'mother', clue: '妈妈', icon: '👩' },
    { text: 'father', clue: '爸爸', icon: '👨' },
    { text: 'sister', clue: '姐妹', icon: '👧' },
    { text: 'brother', clue: '兄弟', icon: '👦' },
  ],
];
const sentences = [
  ['小鸟', '在树上', '唱歌'],
  ['我们', '一起', '去看海'],
  ['春天', '的花儿', '开了'],
  ['小鱼', '在水里', '游来游去'],
  ['我', '爱', '我的家乡'],
  ['天空中', '飘着', '白云'],
];

export function createLessons(grade: Grade = 2): Lesson[] {
  const lessons: Lesson[] = [];
  for (const term of ['上册', '下册'] as Term[]) {
    for (let i = 0; i < 6; i++) {
      const cnTitles = [
        '海边的汉字',
        '自然里的朋友',
        '词语小火车',
        '把句子说完整',
        '家乡的小故事',
        '字词复习站',
      ];
      lessons.push({
        id: `${grade === 2 ? '' : `g${grade}-`}chinese-${term}-${i}`,
        grade,
        subject: 'chinese',
        term,
        unit: `${grade === 2 ? '' : `${GRADE_LABEL[grade]}·`}示例单元 ${i + 1}`,
        title: cnTitles[i],
        skills: i < 2 ? ['characters'] : i < 4 ? ['sentences'] : ['characters', 'sentences'],
        words: structuredClone(han.slice((i % 3) * 4, (i % 3) * 4 + 4)),
        sentences: [sentences[i], sentences[(i + 1) % 6]],
      });
      const mathSkills: Skill[][] =
        grade === 1
          ? [['add'], ['subtract'], ['add', 'subtract'], ['money'], ['length'], ['add']]
          : term === '上册'
            ? [['add'], ['subtract'], ['multiply'], ['divide'], ['length'], ['clock']]
            : [['add', 'subtract'], ['multiply'], ['divide'], ['money'], ['length'], ['clock']];
      const mathTitles = mathSkills[i].map((s) => SKILL_LABEL[s]).join('与');
      lessons.push({
        id: `${grade === 2 ? '' : `g${grade}-`}math-${term}-${i}`,
        grade,
        subject: 'math',
        term,
        unit: `${grade === 2 ? '' : `${GRADE_LABEL[grade]}·`}示例单元 ${i + 1}`,
        title: mathTitles,
        skills: mathSkills[i],
        words: [],
        sentences: [],
      });
      lessons.push({
        id: `${grade === 2 ? '' : `g${grade}-`}english-${term}-${i}`,
        grade,
        subject: 'english',
        term,
        unit: `${grade === 2 ? '' : `${GRADE_LABEL[grade]}·`}示例模块 ${i + 1}`,
        title: ['动物朋友', '缤纷颜色', '水果小铺', '数字乐园', '我的书包', '家庭与问候'][i],
        skills: i === 5 ? ['words', 'dialogue'] : ['words'],
        words: structuredClone(en[i]),
        sentences: [],
      });
    }
  }
  return lessons;
}

export function createLearningState(grade: Grade = 2): LearningState {
  const lessons = createLessons(grade);
  const progress = Object.fromEntries(
    (['上册', '下册'] as Term[]).map((term) => [
      term,
      Object.fromEntries(
        SUBJECTS.map((s) => [s, lessons.find((l) => l.subject === s && l.term === term)!.id]),
      ),
    ]),
  ) as LearningState['progress'];
  return {
    version: 1,
    grade,
    profiles: {},
    name: '小探险家',
    term: '上册',
    limitMinutes: 30,
    books: {
      chinese: '统编人教版语文（待核对）',
      math: '青岛版数学（待核对）',
      english:
        grade <= 2
          ? '外研社新交际英语·一起点山东版（待核对）'
          : '英语教材版本与起点（请按学校填写）',
    },
    confirmed: false,
    lessons,
    progress,
    attempts: [],
  };
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function choices(answer: number, random: () => number): Question['options'] {
  const values = new Set([answer]);
  for (const delta of [1, -1, 2, 3]) {
    if (answer + delta >= 0) values.add(answer + delta);
    if (values.size === 4) break;
  }
  return shuffled(
    [...values].map((n) => ({ value: String(n), label: String(n) })),
    random,
  );
}

export function makeQuestion(
  lesson: Lesson,
  skill: Skill,
  index: number,
  random = Math.random,
): Question {
  const base: Question = {
    id: `${lesson.id}-${index}`,
    grade: lesson.grade,
    lessonId: lesson.id,
    subject: lesson.subject,
    skill,
    kind: 'choice',
    title: SKILL_LABEL[skill],
    scene: '一起完成今天的小任务',
    prompt: '',
    hint: '',
    explanation: '',
    options: [],
    answer: '',
  };
  const a = 2 + Math.floor(random() * 5),
    b = 2 + Math.floor(random() * 4);
  if (skill === 'pinyin') {
    const task = pinyinTask(lesson, index);
    return {
      ...base,
      ...task,
      title: '拼音小邮差',
      scene: '认一认拼音卡片，把它送到正确的信箱。',
      hint: task.explanation,
      options: shuffled(
        [task.answer, ...task.others].map((v) => ({ value: v, label: v })),
        random,
      ),
    };
  }
  if (skill === 'concept') {
    const task = mathTask(lesson, index);
    return {
      ...base,
      ...task,
      title: '数学知识挑战',
      scene: `本课知识：${lesson.title}`,
      hint: task.explanation,
      options: shuffled(
        [task.answer, ...task.others].map((v) => ({ value: v, label: v })),
        random,
      ),
    };
  }
  if (skill === 'characters') {
    const word = lesson.words[index % lesson.words.length];
    return {
      ...base,
      title: '汉字救援队',
      scene: '海鸥邮差的信件需要正确的汉字地址。',
      prompt: `哪个汉字的读音是「${word.clue}」？`,
      speech: word.text,
      hint: `这个字是「${word.text}」，跟着读一读。`,
      explanation: `「${word.text}」读作 ${word.clue}。`,
      answer: word.text,
      options: shuffled(
        lesson.words.map((w) => ({ value: w.text, label: w.text })),
        random,
      ),
    };
  }
  if (skill === 'sentences') {
    const tiles = lesson.sentences[index % lesson.sentences.length];
    let mixed = shuffled(tiles, random);
    if (mixed.join('|') === tiles.join('|')) mixed = [...mixed.slice(1), mixed[0]];
    return {
      ...base,
      kind: 'order',
      title: '句子小火车',
      scene: '把词语车厢接好，小火车就能出发啦。',
      prompt: '点击词语，把句子排列通顺。',
      tiles: mixed,
      answer: tiles.join('|'),
      hint: `试着从「${tiles[0]}」开始。`,
      explanation: `参考句子：${tiles.join('')}。`,
    };
  }
  if (skill === 'words') {
    const offset = lesson.id.startsWith('book-') ? Math.floor(random() * lesson.words.length) : 0;
    const word = lesson.words[(index + offset) % lesson.words.length];
    return {
      ...base,
      title: '英语寻宝队',
      scene: '听听海鸥说的英文，找到对应的宝物。',
      prompt: '点击「听一听」，选出对应的意思。',
      speech: word.text,
      hint: `单词是 ${word.text}，意思是「${word.clue}」。`,
      answer: word.text,
      explanation: `${word.text} 的意思是「${word.clue}」。`,
      options: shuffled(
        [
          word,
          ...shuffled(
            lesson.words.filter(
              (w, i, list) =>
                w.text !== word.text &&
                w.clue !== word.clue &&
                list.findIndex((v) => v.clue === w.clue) === i,
            ),
            random,
          ).slice(0, 3),
        ].map((w) => ({ value: w.text, label: w.clue, icon: w.icon })),
        random,
      ),
    };
  }
  if (skill === 'dialogue') {
    const dialogs = [
      {
        prompt: '朋友说 “Hello!” ，你怎么回应？',
        answer: 'Hello!',
        others: ['Good night!', 'Thank you.'],
        hint: '见面时可以用 Hello 打招呼。',
      },
      {
        prompt: '朋友问 “How are you?” ，你怎么回应？',
        answer: "I'm fine, thank you.",
        others: ['Goodbye!', 'My name is Tom.'],
        hint: '朋友在问你最近怎么样。',
      },
      {
        prompt: '朋友帮助了你，你想说谢谢。',
        answer: 'Thank you!',
        others: ['Hello!', 'Good morning!'],
        hint: '谢谢的英文是 Thank you。',
      },
    ];
    const d = dialogs[index % dialogs.length];
    return {
      ...base,
      title: '对话小剧场',
      scene: '和岛上的新朋友聊聊天。',
      prompt: d.prompt,
      speech: d.prompt.match(/“(.*?)”/)?.[1] || 'Thank you',
      hint: d.hint,
      explanation: d.hint,
      answer: d.answer,
      options: shuffled(
        [d.answer, ...d.others].map((s) => ({ value: s, label: s })),
        random,
      ),
    };
  }
  if (skill === 'shapeCount') {
    const count = 2 + (index % 4);
    return {
      ...base,
      title: '图形整理员',
      scene: '先分类，再一个一个数。',
      prompt: `${'● '.repeat(count)}${'▲ '.repeat(2 + (index % 2))} 这里有几个圆形？`,
      answer: String(count),
      options: choices(count, random),
      hint: '只数圆形，不数三角形。',
      explanation: `这里有 ${count} 个圆形。`,
    };
  }
  if (skill === 'enumerate') {
    const count = 2 + (index % 3);
    return {
      ...base,
      title: '搭配小达人',
      scene: '一种一种地列出，做到不重复、不遗漏。',
      prompt: `有 ${count} 件不同的上衣和 2 条不同的裤子，每次选一件上衣和一条裤子，共有几种搭配？`,
      answer: String(count * 2),
      options: choices(count * 2, random),
      hint: '先固定第一条裤子，列出所有上衣，再换第二条裤子。',
      explanation: `每条裤子有 ${count} 种搭配，共 ${count} × 2 = ${count * 2} 种。`,
    };
  }
  if (skill === 'classify') {
    const tasks = [
      {
        prompt: '苹果、香蕉、梨可以分成一类，哪一个也属于这一类？',
        answer: '桃子',
        other: ['铅笔', '袜子', '杯子'],
        hint: '它们都是水果。',
      },
      {
        prompt: '铅笔、橡皮、尺子可以分成一类，哪一个也属于这一类？',
        answer: '练习本',
        other: ['苹果', '帽子', '西瓜'],
        hint: '它们都是学习用品。',
      },
      {
        prompt: '上衣、裤子、裙子可以分成一类，哪一个也属于这一类？',
        answer: '外套',
        other: ['香蕉', '尺子', '饭碗'],
        hint: '它们都是衣物。',
      },
    ];
    const task = tasks[index % tasks.length];
    return {
      ...base,
      title: '小岛整理师',
      scene: '按相同特点，把物品放在一起。',
      prompt: task.prompt,
      answer: task.answer,
      hint: task.hint,
      explanation: task.hint,
      options: shuffled(
        [task.answer, ...task.other].map((v) => ({ value: v, label: v })),
        random,
      ),
    };
  }
  if (skill === 'divide') {
    return {
      ...base,
      kind: 'divide',
      title: '动物分餐厅',
      scene: '小兔子们要吃早餐，每只都要一样多。',
      prompt: `把 ${a * b} 根胡萝卜平均分给 ${b} 只小兔子。`,
      total: a * b,
      groups: b,
      answer: String(a),
      hint: '每只兔子轮流分一根，直到胡萝卜分完。',
      explanation: `${a * b} ÷ ${b} = ${a}，每只小兔子分到 ${a} 根。`,
    };
  }
  if (skill === 'add' || skill === 'subtract') {
    const scale = lesson.grade <= 2 ? 1 : lesson.grade <= 4 ? 10 : 100;
    const first = scale === 1 ? a : a * scale + b;
    const second = scale === 1 ? b : b * scale + a;
    const start = skill === 'add' ? first : first + second;
    const answer = skill === 'add' ? first + second : first;
    return {
      ...base,
      kind: 'shop',
      title: '海边水果铺',
      scene: '帮店长整理今天的水果篮。',
      prompt:
        skill === 'add'
          ? `篮子里有 ${start} 个苹果，再放入 ${second} 个，现在有几个？`
          : `篮子里有 ${start} 个苹果，卖出 ${second} 个，还剩几个？`,
      quantity: start,
      answer: String(answer),
      hint:
        skill === 'add'
          ? `把 ${start} 与 ${second} 相加，注意进位。`
          : `从 ${start} 中减去 ${second}，注意退位。`,
      explanation: `${start} ${skill === 'add' ? '+' : '−'} ${second} = ${answer}。`,
    };
  }
  if (skill === 'multiply') {
    const factor =
      lesson.id === 'book-g2-math-2'
        ? 1 + Math.floor(random() * 5)
        : lesson.id === 'book-g2-math-3'
          ? 6 + Math.floor(random() * 4)
          : a;
    return {
      ...base,
      title: '海边订单站',
      scene: '给出海的小朋友准备点心。',
      prompt: `每袋有 ${factor} 个饼干，${b} 袋一共有几个？`,
      answer: String(factor * b),
      options: choices(factor * b, random),
      hint: `把 ${factor} 连加 ${b} 次。`,
      explanation: `${Array(b).fill(factor).join(' + ')} = ${factor * b}，也可以写成 ${factor} × ${b} = ${factor * b}。`,
    };
  }
  if (skill === 'money') {
    const price = a,
      quantity = b,
      cost = a * b,
      paid = Math.ceil((cost + 1) / 10) * 10;
    return {
      ...base,
      kind: 'shop',
      title: '小小收银员',
      scene: '海边小店要找给客人正确的零钱。',
      prompt: `每个面包 ${price} 元，买 ${quantity} 个，付 ${paid} 元，应找回多少元？`,
      unitPrice: price,
      quantity,
      paid,
      answer: String(paid - cost),
      hint: `先算总价 ${price} × ${quantity} = ${cost} 元，再用 ${paid} 元减去总价。`,
      explanation: `总价 ${cost} 元，找回 ${paid} − ${cost} = ${paid - cost} 元。`,
    };
  }
  if (skill === 'length') {
    if (lesson.id.startsWith('book-') && index % 2 === 1) {
      const meters = 1 + (index % 3);
      return {
        ...base,
        title: '测量小能手',
        scene: '把米和厘米换一换。',
        prompt: `${meters} 米等于多少厘米？`,
        answer: String(meters * 100),
        options: choices(meters * 100, random),
        hint: '1 米 = 100 厘米。',
        explanation: `${meters} 米 = ${meters * 100} 厘米。`,
      };
    }
    return {
      ...base,
      title: '小小建筑师',
      scene: '从尺子上读出桥梁木板的长度。',
      prompt: `木板从尺子的 ${b} 厘米处到 ${b + a} 厘米处，木板长几厘米？`,
      quantity: b,
      total: b + a,
      answer: String(a),
      options: choices(a, random),
      hint: '长度是终点刻度减去起点刻度。',
      explanation: `${b + a} − ${b} = ${a} 厘米。`,
    };
  }
  return {
    ...base,
    title: '灯塔报时员',
    scene: '帮灯塔安排小船出发时间。',
    prompt: `现在是 ${a} 点整，再过 ${b} 小时是几点整？`,
    answer: String(a + b),
    options: choices(a + b, random),
    hint: `从 ${a} 点往后数 ${b} 小时。`,
    explanation: `${a} + ${b} = ${a + b}，所以是 ${a + b} 点整。`,
  };
}

export function buildRound(lessons: Lesson[], random = Math.random): Question[] {
  if (!lessons.length) throw new Error('当前范围没有可用课时，请先设置学习进度。');
  const pool = shuffled(lessons, random);
  return Array.from({ length: 5 }, (_, i) => {
    const lesson = pool[i % pool.length];
    const skill = lesson.skills[i % lesson.skills.length];
    return makeQuestion(lesson, skill, i, random);
  });
}
