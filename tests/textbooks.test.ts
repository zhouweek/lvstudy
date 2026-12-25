import { describe, expect, it } from 'vitest';
import { createLearningState, makeQuestion } from '../src/curriculum';
import { gradeProfile, parseBackup, switchGrade, validateLearning } from '../src/core';
import {
  installTextbooks,
  sourcedLessons,
  fullCatalog,
  TEXTBOOK_REVISION,
  TEXTBOOKS,
} from '../src/textbooks';

describe('二年级上册真实教材目录与原有数据迁移', () => {
  it('三科目录数量、版本、关键课文与65个词汇准确', () => {
    const lessons = sourcedLessons();
    expect(lessons.filter((l) => l.subject === 'chinese')).toHaveLength(36);
    expect(lessons.filter((l) => l.subject === 'math')).toHaveLength(11);
    const english = lessons.filter((l) => l.subject === 'english');
    expect(english).toHaveLength(6);
    expect(english.map((l) => l.words.length)).toEqual([13, 14, 11, 10, 11, 6]);
    expect(lessons.some((l) => l.title === '彩虹')).toBe(true);
    expect(lessons.some((l) => l.title === '快乐的小河')).toBe(true);
    expect(english.map((l) => l.title)).toEqual([
      'Feelings',
      'Yummy, yummy food!',
      'Weather',
      'Seasons',
      'Clothes',
      'Happy holiday!',
    ]);
    expect(TEXTBOOKS.math.name).toContain('六三制');
    expect(TEXTBOOKS.english.name).toContain('山东版');
    expect(validateLearning(installTextbooks(createLearningState())).lessons).toHaveLength(106);
  });
  it('字段顺序不同的旧备份仍替换未修改样例，保留成绩并填充下册', () => {
    const old = createLearningState();
    const raw = JSON.parse(JSON.stringify(old));
    delete raw.grade;
    delete raw.profiles;
    raw.lessons.forEach((l: { grade?: number }) => delete l.grade);
    const normalized = validateLearning(raw);
    normalized.attempts = [
      {
        id: 'old-result',
        grade: 2,
        lessonId: 'chinese-上册-0',
        subject: 'chinese',
        skill: 'characters',
        at: 100,
        retries: 0,
        hinted: false,
        independent: true,
        stars: 3,
      },
    ];
    const installed = installTextbooks(normalized);
    expect(installed.lessons).toHaveLength(106);
    expect(installed.lessons.filter((l) => l.term === '下册')).toEqual(
      fullCatalog(2).filter((l) => l.term === '下册'),
    );
    expect(installed.attempts).toEqual(normalized.attempts);
    expect(installed.progress.上册).toEqual({
      chinese: 'book-g2-cn-u1-1',
      math: 'book-g2-math-1',
      english: 'book-g2-en-1',
    });
  });
  it('家长改过的样例、自定义课时、教材名与选中进度全部保留', () => {
    const old = createLearningState();
    const edited = old.lessons.find((l) => l.id === old.progress.上册.chinese)!;
    edited.title = '家长自己的课文';
    const custom = { ...structuredClone(edited), id: 'parent-only' };
    old.lessons.push(custom);
    old.books.chinese = '学校自编读本';
    const installed = installTextbooks(old);
    expect(installed.lessons.find((l) => l.id === edited.id)).toEqual(edited);
    expect(installed.lessons.find((l) => l.id === custom.id)).toEqual(custom);
    expect(installed.books.chinese).toBe('学校自编读本');
    expect(installed.progress.上册.chinese).toBe(edited.id);
    expect(validateLearning(installed)).toEqual(installed);
  });
  it('重复加载不重装已修改或删除的教材课时，导入导出保持数据', () => {
    const state = installTextbooks(createLearningState());
    state.lessons[0].title = '妈妈改过的标题';
    state.lessons = state.lessons.filter((l) => l.id !== 'book-g2-en-6');
    expect(installTextbooks(state)).toEqual(state);
    expect(installTextbooks(parseBackup(JSON.stringify(state)))).toEqual(state);
    expect(state.textbookRevision).toBe(TEXTBOOK_REVISION);
  });
  it('二年级在非当前档案中也升级，其他年级保持独立', () => {
    const gradeSix = createLearningState(6);
    gradeSix.profiles[2] = gradeProfile(createLearningState());
    const installed = installTextbooks(gradeSix);
    expect(installed.lessons).toEqual(fullCatalog(6));
    expect(installed.books.math).toContain('六三制');
    expect(installed.profiles[2]!.lessons).toHaveLength(106);
    const back = switchGrade(validateLearning(installed), 2);
    expect(back.textbookRevision).toBe(TEXTBOOK_REVISION);
    expect(validateLearning(switchGrade(back, 6)).lessons).toEqual(fullCatalog(6));
  });
  it('所有教材练习均能生成，词汇题至多四个选项且只有一个正确答案', () => {
    for (const lesson of sourcedLessons()) {
      for (const skill of lesson.skills) {
        for (let i = 0; i < 12; i++) {
          const q = makeQuestion(lesson, skill, i, () => 0.4);
          expect(q.prompt).not.toBe('');
          expect(q.answer).not.toBe('');
          if (q.kind === 'choice')
            expect(q.options.filter((o) => o.value === q.answer)).toHaveLength(1);
          if (skill === 'words') {
            expect(q.options.length).toBeLessThanOrEqual(4);
            expect(lesson.words.some((w) => w.text === q.speech)).toBe(true);
          }
        }
      }
    }
  });
});
