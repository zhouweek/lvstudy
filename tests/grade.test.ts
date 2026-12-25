import { describe, expect, it } from 'vitest';
import { createLearningState, GRADES, makeQuestion } from '../src/curriculum';
import {
  appendAttempt,
  currentAttempts,
  getScope,
  parseBackup,
  skillReport,
  switchGrade,
  validateLearning,
} from '../src/core';

describe('年级切换与旧数据兼容', () => {
  it('一至六年级都有可用的上下册三科目录', () => {
    for (const grade of GRADES) {
      const s = createLearningState(grade);
      expect(validateLearning(s)).toEqual(s);
      for (const term of ['上册', '下册'] as const)
        for (const subject of ['chinese', 'math', 'english'] as const) {
          s.term = term;
          const scope = getScope(s, subject, 'sync');
          expect(scope).toHaveLength(1);
          expect(scope[0].grade).toBe(grade);
          for (const skill of scope[0].skills)
            expect(makeQuestion(scope[0], skill, 0).grade).toBe(grade);
        }
    }
  });
  it('切回年级恢复上下册、三科进度、目录编辑及确认状态', () => {
    const s = createLearningState();
    s.term = '下册';
    s.progress.上册.math = 'math-上册-2';
    s.progress.下册.chinese = 'chinese-下册-3';
    s.lessons[0].title = '旧课本课程';
    s.confirmed = true;
    let next = switchGrade(s, 6);
    expect(next.grade).toBe(6);
    expect(next.term).toBe('上册');
    expect(next.confirmed).toBe(false);
    next.progress.上册.math = 'g6-math-上册-2';
    next = switchGrade(next, 2);
    expect(next.term).toBe('下册');
    expect(next.progress).toEqual(s.progress);
    expect(next.lessons[0].title).toBe('旧课本课程');
    expect(next.confirmed).toBe(true);
    expect(switchGrade(next, 6).progress.上册.math).toBe('g6-math-上册-2');
  });
  it('同年级切换无副作用，非法年级拒绝', () => {
    const s = createLearningState();
    expect(switchGrade(s, 2)).toBe(s);
    expect(() => switchGrade(s, 7 as 6)).toThrow('年级');
  });
  it('成绩与星星按当前年级分开统计', () => {
    let s = createLearningState();
    const q = makeQuestion(s.lessons[0], 'characters', 0);
    s = appendAttempt(s, q, 'grade2', 0, false, 1000);
    s = switchGrade(s, 1);
    expect(currentAttempts(s)).toHaveLength(0);
    expect(skillReport(s)).toEqual([]);
    s = appendAttempt(s, makeQuestion(s.lessons[0], 'characters', 0), 'grade1', 1, false, 2000);
    expect(currentAttempts(s)[0].stars).toBe(1);
    expect(currentAttempts(switchGrade(s, 2))[0].stars).toBe(3);
    expect(s.attempts).toHaveLength(2);
    expect(() => appendAttempt(s, q, 'stale', 0, false, 3000)).toThrow('年级');
  });
  it('旧v1备份自动归入二年级且记录不会丢失', () => {
    const s = createLearningState();
    const q = makeQuestion(s.lessons[0], 'characters', 0);
    const legacy = JSON.parse(JSON.stringify(appendAttempt(s, q, 'old', 0, false, 1000)));
    delete legacy.grade;
    delete legacy.profiles;
    legacy.lessons.forEach((l: { grade?: number }) => delete l.grade);
    legacy.attempts.forEach((a: { grade?: number }) => delete a.grade);
    const migrated = parseBackup(JSON.stringify(legacy));
    expect(migrated.grade).toBe(2);
    expect(migrated.attempts[0].grade).toBe(2);
    expect(migrated.attempts[0].stars).toBe(3);
    expect(migrated.progress).toEqual(s.progress);
  });
  it('多次切换的档案可以完整导出导入', () => {
    let s = createLearningState();
    for (const g of GRADES) s = switchGrade(s, g);
    expect(parseBackup(JSON.stringify(s))).toEqual(s);
    expect(Object.keys(s.profiles)).toHaveLength(5);
  });
  it('非法和嵌套档案拒绝，不能把错误年级的课时混入', () => {
    const s = switchGrade(createLearningState(), 6);
    s.profiles[2]!.lessons[0].grade = 1;
    expect(() => validateLearning(s)).toThrow('年级');
    const value = JSON.parse(JSON.stringify(switchGrade(createLearningState(), 6)));
    value.profiles[2].profiles = {};
    expect(() => validateLearning(value)).toThrow('未知字段');
  });
  it('高年级加减法范围提高且一年级不含乘除法', () => {
    const g1 = createLearningState(1),
      g6 = createLearningState(6);
    expect(
      g1.lessons
        .filter((l) => l.subject === 'math')
        .every((l) => !l.skills.includes('multiply') && !l.skills.includes('divide')),
    ).toBe(true);
    expect(
      Number(
        makeQuestion(
          g6.lessons.find((l) => l.subject === 'math')!,
          'add',
          0,
          () => 0.4,
        ).answer,
      ),
    ).toBeGreaterThan(100);
  });
});
