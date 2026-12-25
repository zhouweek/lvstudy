import type { Lesson } from './types';

const INITIALS = 'b p m f d t n l g k h j q x zh ch sh r z c s y w'.split(' ');
const FINALS = 'a o e i u ü ai ei ui ao ou iu ie üe er an en in un ün ang eng ing ong'.split(' ');
const WHOLE: Record<string, string[]> = {
  'i u ü': ['yi', 'wu', 'yu'],
  'z c s': ['zi', 'ci', 'si'],
  'zh ch sh r': ['zhi', 'chi', 'shi', 'ri'],
  'ie üe er': ['ye', 'yue'],
  'an en in un ün': ['yuan', 'yin', 'yun'],
  'ang eng ing ong': ['ying'],
};
const MARKS: Record<string, string[]> = {
  a: ['ā', 'á', 'ǎ', 'à'],
  o: ['ō', 'ó', 'ǒ', 'ò'],
  e: ['ē', 'é', 'ě', 'è'],
  i: ['ī', 'í', 'ǐ', 'ì'],
  u: ['ū', 'ú', 'ǔ', 'ù'],
  ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
};
const TONE_NAMES = ['第一声', '第二声', '第三声', '第四声'];
export function pinyinTokens(title: string): string[] {
  const tokens = title.trim().split(/\s+/);
  return tokens.length > 0 && tokens.every((s) => [...INITIALS, ...FINALS].includes(s))
    ? tokens
    : [];
}
export function isPinyinLesson(lesson: Pick<Lesson, 'grade' | 'term' | 'subject' | 'title'>) {
  return (
    lesson.grade === 1 &&
    lesson.term === '上册' &&
    lesson.subject === 'chinese' &&
    pinyinTokens(lesson.title).length > 0
  );
}
export function markedPinyin(syllable: string, tone: number): string {
  if (![1, 2, 3, 4].includes(tone)) throw new Error('声调只能为一至四声。');
  const vowel = syllable.includes('a')
    ? 'a'
    : syllable.includes('e')
      ? 'e'
      : syllable.includes('ou')
        ? 'o'
        : [...syllable].reverse().find((c) => MARKS[c]);
  if (!vowel) throw new Error('音节中缺少可标调的韵母。');
  return syllable.replace(vowel, MARKS[vowel][tone - 1]);
}
function category(token: string) {
  if (INITIALS.includes(token)) return '声母';
  if (token === 'er') return '特殊韵母';
  if (token.endsWith('ng')) return '后鼻韵母';
  if (token.endsWith('n')) return '前鼻韵母';
  if (token.length === 1) return '单韵母';
  return '复韵母';
}
function syllable(initial: string) {
  const final = ['j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y'].includes(initial)
    ? 'i'
    : initial === 'w'
      ? 'u'
      : 'a';
  return { initial, final, text: initial + final };
}
export function pinyinTask(lesson: Lesson, index: number) {
  const original = pinyinTokens(lesson.title);
  const tokens = original.length ? original : ['a', 'o', 'e'];
  const token = tokens[index % tokens.length];
  const task = (prompt: string, answer: string, others: string[], explanation: string) => ({
    prompt,
    answer,
    others,
    explanation,
  });
  const whole = WHOLE[lesson.title];
  if (index % 5 === 0) {
    const type = category(token);
    return task(
      `拼音卡片「${token}」属于哪一类？`,
      type,
      ['声母', '单韵母', '复韵母', '前鼻韵母', '后鼻韵母', '特殊韵母']
        .filter((v) => v !== type)
        .slice(0, 3),
      `「${token}」属于${type}，观察它的字形，和本课其他拼音一起认一认。`,
    );
  }
  if (index % 5 === 1 && whole) {
    const answer = whole[index % whole.length];
    return task(
      '哪张卡片是整体认读音节？',
      answer,
      ['b', 'a', 'p'],
      `「${answer}」是整体认读音节，要整体认读；b、p是声母，a是单韵母。`,
    );
  }
  if (index % 5 === 1 && INITIALS.includes(token)) {
    const s = syllable(token);
    return task(
      `声母 ${s.initial} 和韵母 ${s.final} 拼在一起，写成哪个音节？`,
      s.text,
      [s.final + s.initial, s.initial + s.initial, s.final + s.final],
      `${s.initial} + ${s.final} → ${s.text}。跟着家长练习拼读。`,
    );
  }
  if (index % 5 === 1)
    return task(
      `本课「${tokens.join(' ')}」共有几张拼音卡片？`,
      String(tokens.length),
      [tokens.length + 1, tokens.length + 2, tokens.length + 3].map(String),
      `逐个数：${tokens.join('、')}，共有${tokens.length}张。`,
    );
  const base = INITIALS.includes(token) ? syllable(token).text : token;
  const tone = (index % 4) + 1;
  const marked = markedPinyin(base, tone);
  if (index % 5 === 2 || index % 5 === 4)
    return task(
      `「${marked}」标的是第几声？`,
      TONE_NAMES[tone - 1],
      TONE_NAMES.filter((_, i) => i !== tone - 1),
      `「${marked}」是${TONE_NAMES[tone - 1]}。一声平，二声扬，三声拐弯，四声降。`,
    );
  return task(
    `找到「${base}」的${TONE_NAMES[tone - 1]}。`,
    marked,
    MARKS.a.map((_, i) => markedPinyin(base, i + 1)).filter((v) => v !== marked),
    `「${base}」的${TONE_NAMES[tone - 1]}写作「${marked}」。标调时先找a，再找o、e；i和u并列时标在后面。`,
  );
}
