import { describe, expect, it } from 'vitest';
import { GRADES, SUBJECTS, createLearningState, makeQuestion } from '../src/curriculum';
import { gradeProfile, parseBackup, switchGrade, validateLearning } from '../src/core';
import {
  fullCatalog,
  installTextbooks,
  sourcedLessons,
  textbookSource,
  TEXTBOOK_REVISION,
} from '../src/textbooks';
import type { Term } from '../src/types';

describe('全册教材目录与迁移', () => {
  for (const grade of GRADES) {
    it(`${grade}年级上下册三科真实目录与来源完整，备份可往返`, () => {
      const state = installTextbooks(createLearningState(grade));
      expect(validateLearning(state)).toEqual(state);
      expect(parseBackup(JSON.stringify(state))).toEqual(state);
      expect(new Set(state.lessons.map((l) => l.id)).size).toBe(state.lessons.length);
      for (const term of ['上册', '下册'] as Term[])
        for (const subject of SUBJECTS) {
          const rows = state.lessons.filter((l) => l.term === term && l.subject === subject);
          expect(rows.length).toBeGreaterThanOrEqual(subject === 'chinese' ? 20 : 6);
          expect(rows.every((l) => l.id.startsWith('book-'))).toBe(true);
          const book = textbookSource(grade, term, subject);
          expect(book.grade).toBe(grade);
          expect(book.term).toBe(term);
          expect(book.subject).toBe(subject);
          expect(new URL(book.url).protocol).toBe('https:');
          expect(book.note).toContain(`${rows.length} 个目录条目`);
        }
    });
  }
  it('v1.2二上家长修改、删除和成绩保留，下册样例替换', () => {
    const old = createLearningState();
    old.textbookRevision = 'qingdao-g2-upper-2026-v1';
    old.lessons = [...sourcedLessons(), ...old.lessons.filter((l) => l.term === '下册')];
    old.progress.上册 = {
      chinese: 'book-g2-cn-u1-1',
      math: 'book-g2-math-1',
      english: 'book-g2-en-1',
    };
    old.lessons[0].title = '妈妈保留的标题';
    old.lessons = old.lessons.filter((l) => l.id !== 'book-g2-en-6');
    old.attempts = [
      {
        id: 'legacy',
        grade: 2,
        lessonId: 'book-g2-cn-u1-1',
        subject: 'chinese',
        skill: 'characters',
        at: 100,
        retries: 0,
        hinted: false,
        independent: true,
        stars: 3,
      },
    ];
    const next = installTextbooks(validateLearning(old));
    expect(next.lessons.filter((l) => l.term === '上册')).toEqual(
      old.lessons.filter((l) => l.term === '上册'),
    );
    expect(next.lessons.some((l) => l.id === 'book-g2-en-6')).toBe(false);
    expect(next.attempts).toEqual(old.attempts);
    expect(next.progress.上册).toEqual(old.progress.上册);
    expect(next.lessons.some((l) => l.title.includes('找春天'))).toBe(true);
    expect(next.lessons.some((l) => l.title.includes('有余数的除法'))).toBe(true);
    expect(validateLearning(next).textbookRevision).toBe(TEXTBOOK_REVISION);
    expect(installTextbooks(next)).toEqual(next);
  });
  it('全部已存年级档案升级且切换后保持独立教材与进度', () => {
    let state = createLearningState(2);
    for (const g of GRADES) if (g !== 2) state.profiles[g] = gradeProfile(createLearningState(g));
    state = installTextbooks(state);
    for (const g of GRADES) {
      state = installTextbooks(switchGrade(state, g));
      expect(validateLearning(state).lessons).toEqual(fullCatalog(g));
      expect(state.textbookRevision).toBe(TEXTBOOK_REVISION);
    }
    expect(parseBackup(JSON.stringify(state))).toEqual(state);
  });
  it('家长改过的上下册课文、教材名称及有效进度保留', () => {
    const old = createLearningState(4);
    for (const term of ['上册', '下册'] as Term[])
      old.lessons.find((l) => l.id === old.progress[term].chinese)!.title = `我的${term}课文`;
    old.books.chinese = '学校的自编教材';
    const next = installTextbooks(old);
    expect(next.books.chinese).toBe(old.books.chinese);
    for (const term of ['上册', '下册'] as Term[]) {
      expect(next.progress[term].chinese).toBe(old.progress[term].chinese);
      expect(next.lessons.find((l) => l.id === next.progress[term].chinese)!.title).toBe(
        `我的${term}课文`,
      );
    }
    expect(validateLearning(next)).toEqual(next);
  });
  it('缓存目录返回副本，家长编辑不污染下一次安装', () => {
    const catalog = fullCatalog(1);
    catalog[0].title = '临时修改';
    expect(fullCatalog(1)[0].title).toBe('天地人');
  });
  it('各册的英语起点和公开版本边界明确', () => {
    expect(textbookSource(1, '上册', 'english').name).toContain('山东版');
    expect(textbookSource(3, '下册', 'english').name).toContain('三年级起点');
    expect(textbookSource(6, '下册', 'english').edition).toContain('旧版');
    expect(fullCatalog(6).filter((l) => l.term === '下册' && l.subject === 'english')).toHaveLength(
      10,
    );
  });
});

describe('全册题目可用与英语干扰项', () => {
  it('全部课时逐知识点生成12道题，选项答案唯一、句子可排序', () => {
    for (const grade of GRADES)
      for (const lesson of fullCatalog(grade))
        for (const skill of lesson.skills)
          for (let i = 0; i < 12; i++) {
            const q = makeQuestion(lesson, skill, i, () => 0.4);
            expect(q.prompt, lesson.id).not.toBe('');
            expect(q.answer, lesson.id).not.toBe('');
            if (q.kind === 'choice') {
              expect(
                q.options.filter((o) => o.value === q.answer),
                lesson.id,
              ).toHaveLength(1);
              expect(new Set(q.options.map((o) => o.label)).size, lesson.id).toBe(q.options.length);
              expect(q.options.length, lesson.id).toBeGreaterThanOrEqual(2);
            }
            if (q.kind === 'order')
              expect(q.tiles!.slice().sort()).toEqual(q.answer.split('|').sort());
          }
  });
  it('英语释义使用小学语境，避免通用词典错误首义', () => {
    const words = fullCatalog(1)
      .filter((l) => l.subject === 'english')
      .flatMap((l) => l.words);
    expect(words.find((w) => w.text === 'mum')!.clue).toBe('妈妈');
    expect(words.find((w) => w.text === 'cat')!.clue).toBe('猫');
    for (const g of GRADES)
      for (const l of fullCatalog(g).filter((l) => l.subject === 'english'))
        for (const w of l.words)
          expect(w.clue).not.toMatch(/恶妇|笨蛋|坏蛋|相位编码|白痴|遗传素质/);
  });
});
