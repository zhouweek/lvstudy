import { describe, expect, it } from 'vitest';
import { isPinyinLesson, markedPinyin, pinyinTask, pinyinTokens } from '../src/pinyin';
import { makeQuestion } from '../src/curriculum';
import { appendAttempt, skillReport } from '../src/core';
import { createLearningState } from '../src/curriculum';
import type { Lesson } from '../src/types';

const lesson = (title: string): Lesson => ({
  id: 'pinyin-lesson',
  grade: 1,
  term: '上册',
  subject: 'chinese',
  unit: '第二单元',
  title,
  skills: ['pinyin'],
  words: [],
  sentences: [],
});
const titles = [
  'a o e',
  'i u ü',
  'b p m f',
  'd t n l',
  'g k h',
  'j q x',
  'z c s',
  'zh ch sh r',
  'y w',
  'ai ei ui',
  'ao ou iu',
  'ie üe er',
  'an en in un ün',
  'ang eng ing ong',
];

describe('拼音词元与声调', () => {
  it('只识别一年级上册的合法拼音标题，允许空白分隔', () => {
    expect(pinyinTokens(' a  o\te ')).toEqual(['a', 'o', 'e']);
    expect(pinyinTokens('秋天')).toEqual([]);
    expect(pinyinTokens('a unknown')).toEqual([]);
    expect(pinyinTokens('')).toEqual([]);
    expect(isPinyinLesson(lesson('a o e'))).toBe(true);
    expect(isPinyinLesson({ ...lesson('a o e'), term: '下册' })).toBe(false);
    expect(isPinyinLesson({ ...lesson('a o e'), grade: 2 })).toBe(false);
    expect(isPinyinLesson({ ...lesson('a o e'), subject: 'english' })).toBe(false);
  });
  it.each([
    ['a', 1, 'ā'],
    ['o', 2, 'ó'],
    ['e', 3, 'ě'],
    ['i', 4, 'ì'],
    ['u', 1, 'ū'],
    ['ü', 2, 'ǘ'],
    ['ai', 3, 'ǎi'],
    ['ao', 4, 'ào'],
    ['ei', 2, 'éi'],
    ['ou', 1, 'ōu'],
    ['iu', 3, 'iǔ'],
    ['ui', 4, 'uì'],
    ['ie', 2, 'ié'],
    ['üe', 4, 'üè'],
    ['er', 3, 'ěr'],
    ['ang', 1, 'āng'],
    ['ing', 2, 'íng'],
    ['lü', 4, 'lǜ'],
  ] as const)('%s第%s声正确写作%s', (text, tone, answer) =>
    expect(markedPinyin(text, tone)).toBe(answer),
  );
  it('无效声调与无韵母的内容明确拒绝', () => {
    for (const tone of [0, 5, 1.5, NaN]) expect(() => markedPinyin('a', tone)).toThrow('一至四声');
    expect(() => markedPinyin('b', 1)).toThrow('韵母');
  });
});

describe('拼音题目与成绩', () => {
  it('14个课时均可产生完整题目，只有一个正确选项，不发送字母给中文朗读器', () => {
    for (const title of titles)
      for (let i = 0; i < 20; i++) {
        const q = makeQuestion(lesson(title), 'pinyin', i, () => 0.4);
        expect(q.kind).toBe('choice');
        expect(q.title).toBe('拼音小邮差');
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options.map((v) => v.value)).size).toBe(4);
        expect(q.options.filter((v) => v.value === q.answer)).toHaveLength(1);
        expect(q.hint).toContain(q.answer);
        expect(q.speech).toBeUndefined();
      }
  });
  it('声母拼读和整体认读来自对应课时', () => {
    expect(pinyinTask(lesson('b p m f'), 1).answer).toBe('pa');
    expect(pinyinTask(lesson('j q x'), 1).answer).toBe('qi');
    expect(pinyinTask(lesson('z c s'), 1).answer).toBe('ci');
    expect(pinyinTask(lesson('zh ch sh r'), 1).answer).toBe('chi');
    expect(pinyinTask(lesson('i u ü'), 1).answer).toBe('wu');
    expect(pinyinTask(lesson('ie üe er'), 1).answer).toBe('yue');
    expect(pinyinTask(lesson('ang eng ing ong'), 1).answer).toBe('ying');
    expect(pinyinTask(lesson('er'), 0).answer).toBe('特殊韵母');
  });
  it('自定义课时使用基础拼音回退，成绩按当前年级正确记录', () => {
    const custom = lesson('家长拼音练习');
    const q = makeQuestion(custom, 'pinyin', 0, () => 0.4);
    expect(q.prompt).toContain('a');
    expect(q.answer).toBe('单韵母');
    const state = appendAttempt(createLearningState(1), q, 'score', 0, false, 100);
    expect(state.attempts[0]).toMatchObject({ grade: 1, skill: 'pinyin', stars: 3 });
    expect(skillReport(state)).toEqual([
      { subject: 'chinese', skill: 'pinyin', total: 1, independent: 1, rate: 1 },
    ]);
  });
});
