import { describe, expect, it } from 'vitest';
import {
  appendAttempt,
  advanceHealth,
  assess,
  clearLearningRecords,
  createHealth,
  finishRest,
  getScope,
  parseBackup,
  REST_MS,
  skillReport,
  startRest,
  validateLearning,
} from '../src/core';
import { buildRound, createLearningState, makeQuestion } from '../src/curriculum';

describe('教材、进度与题目', () => {
  it('内置上下册三科示例数据全部通过校验', () => {
    const state = createLearningState();
    expect(validateLearning(state)).toEqual(state);
    expect(state.lessons).toHaveLength(36);
    expect(state.confirmed).toBe(false);
  });
  it('同步范围只包含当前课时，不涉及未来课时', () => {
    const s = createLearningState();
    s.progress.上册.math = 'math-上册-2';
    expect(getScope(s, 'math', 'sync').map((l) => l.id)).toEqual(['math-上册-2']);
  });
  it('复习范围只包含已学内容', () => {
    const s = createLearningState();
    s.progress.上册.math = 'math-上册-2';
    expect(getScope(s, 'math', 'review').map((l) => l.id)).toEqual([
      'math-上册-0',
      'math-上册-1',
      'math-上册-2',
    ]);
  });
  it('上下册进度互不影响，切换学科也独立', () => {
    const s = createLearningState();
    s.progress.上册.math = 'math-上册-3';
    s.term = '下册';
    expect(getScope(s, 'math', 'sync')[0].id).toBe('math-下册-0');
    expect(getScope(s, 'chinese', 'sync')[0].id).toBe('chinese-下册-0');
  });
  it('无效进度不能默认为第一课', () => {
    const s = createLearningState();
    s.progress.上册.math = 'missing';
    expect(() => getScope(s, 'math', 'sync')).toThrow('学习进度无效');
  });
  it('所有课时的所有知识点都能产生可评判题目', () => {
    for (const l of createLearningState().lessons)
      for (const skill of l.skills)
        for (let i = 0; i < 5; i++) {
          const q = makeQuestion(l, skill, i, () => 0.4);
          expect(q.answer).not.toBe('');
          expect(assess(q, q.answer)).toBe(true);
          expect(assess(q, 'wrong')).toBe(false);
          if (q.kind === 'choice') {
            expect(q.options.filter((o) => o.value === q.answer)).toHaveLength(1);
            expect(new Set(q.options.map((o) => o.value)).size).toBe(q.options.length);
          }
          if (q.kind === 'divide') expect(Number(q.answer) * q.groups!).toBe(q.total);
          if (q.skill === 'money')
            expect(Number(q.answer)).toBe(q.paid! - q.unitPrice! * q.quantity!);
        }
  });
  it('每轮 5 题且不超出作用域', () => {
    const scope = getScope(createLearningState(), 'english', 'sync'),
      round = buildRound(scope);
    expect(round).toHaveLength(5);
    expect(round.every((q) => q.lessonId === scope[0].id && q.subject === 'english')).toBe(true);
  });
  it('空范围不能开始游戏', () => expect(() => buildRound([])).toThrow());
});

describe('学习记录与奖励', () => {
  const q = makeQuestion(createLearningState().lessons[0], 'characters', 0, () => 0.4);
  it('首次独立完成获得 3 星', () => {
    const s = appendAttempt(createLearningState(), q, 'r1', 0, false, 1000);
    expect(s.attempts[0]).toMatchObject({ stars: 3, independent: true });
  });
  it('使用提示后完成记录为 2 星，不能声称独立掌握', () => {
    const s = appendAttempt(createLearningState(), q, 'r1', 0, true, 1000);
    expect(s.attempts[0]).toMatchObject({ stars: 2, independent: false });
  });
  it('重试后完成记录为 1 星', () => {
    const s = appendAttempt(createLearningState(), q, 'r1', 2, false, 1000);
    expect(s.attempts[0]).toMatchObject({ stars: 1, independent: false, retries: 2 });
  });
  it('重复提交同一任务不会重复记分', () => {
    const s = appendAttempt(createLearningState(), q, 'r1', 0, false, 1000);
    expect(appendAttempt(s, q, 'r1', 0, false, 1001).attempts).toHaveLength(1);
  });
  it('报告统计独立正确率和样本量', () => {
    let s = appendAttempt(createLearningState(), q, 'r1', 0, false, 1000);
    s = appendAttempt(s, q, 'r2', 1, true, 1001);
    expect(skillReport(s)[0]).toMatchObject({ total: 2, independent: 1, rate: 0.5 });
  });
  it('清除记录保留教材、设置与进度', () => {
    const s = appendAttempt(createLearningState(), q, 'r1', 0, false, 1000);
    const clean = clearLearningRecords(s);
    expect(clean.attempts).toEqual([]);
    expect(clean.progress).toEqual(s.progress);
    expect(clean.lessons).toEqual(s.lessons);
  });
});

describe('备份校验与异常边界', () => {
  it('导出数据可无损导入', () => {
    const s = createLearningState();
    expect(parseBackup(JSON.stringify(s))).toEqual(s);
  });
  it('非法 JSON 明确拒绝', () => expect(() => parseBackup('{')).toThrow('无法读取 JSON'));
  it('未知版本拒绝', () => {
    const s = { ...createLearningState(), version: 2 };
    expect(() => validateLearning(s)).toThrow('版本');
  });
  it('超过 4 MB 拒绝', () =>
    expect(() => parseBackup(' '.repeat(4 * 1024 * 1024 + 1))).toThrow('4 MB'));
  it('错误学科与跨学期进度拒绝', () => {
    const s = createLearningState();
    s.progress.上册.math = 'math-下册-0';
    expect(() => validateLearning(s)).toThrow('学习进度');
  });
  it('不能导入 60 分钟时长', () => {
    const s = createLearningState();
    s.limitMinutes = 60;
    expect(() => validateLearning(s)).toThrow('时长');
  });
  it('空课时名称拒绝', () => {
    const s = createLearningState();
    s.lessons[0].title = ' ';
    expect(() => validateLearning(s)).toThrow('名称');
  });
  it('重复课时 ID 拒绝', () => {
    const s = createLearningState();
    s.lessons[1].id = s.lessons[0].id;
    expect(() => validateLearning(s)).toThrow('ID');
  });
  it('非法知识点拒绝', () => {
    const s = createLearningState();
    s.lessons[0].skills = ['multiply'];
    expect(() => validateLearning(s)).toThrow('知识点');
  });
  it('同音干扰项与单选项题库拒绝', () => {
    const s = createLearningState();
    s.lessons[0].words[1].clue = s.lessons[0].words[0].clue;
    expect(() => validateLearning(s)).toThrow('不同读音');
    s.lessons[0].words = [s.lessons[0].words[0]];
    expect(() => validateLearning(s)).toThrow('至少');
  });
  it('句子排序不能缺少素材', () => {
    const s = createLearningState();
    const l = s.lessons.find((l) => l.skills.includes('sentences'))!;
    l.sentences = [];
    expect(() => validateLearning(s)).toThrow('至少');
  });
  it('伪造独立完成成绩拒绝', () => {
    const q = makeQuestion(createLearningState().lessons[0], 'characters', 0);
    const s = appendAttempt(createLearningState(), q, 'r', 1, true, 1000);
    s.attempts[0].independent = true;
    expect(() => validateLearning(s)).toThrow('不一致');
  });
  it('备份携带的防沉迷字段不会进入学习状态', () => {
    const s = { ...createLearningState(), health: { usedMs: 0 }, breakUntil: 0 };
    expect(validateLearning(s)).not.toHaveProperty('health');
    expect(validateLearning(s)).not.toHaveProperty('breakUntil');
  });
});

describe('防沉迷状态机（模拟时间，不是真实等待）', () => {
  const start = new Date('2026-12-24T10:00:00+08:00').getTime();
  it('29 分 59 秒不锁定，30 分钟恰好锁定', () => {
    let h = createHealth(start);
    for (let i = 1; i <= 1799; i++) h = advanceHealth(h, start + i * 1000, true, 30);
    expect(h.usedMs).toBe(1799000);
    expect(h.breakUntil).toBe(0);
    h = advanceHealth(h, start + 1800000, true, 30);
    expect(h.breakUntil).toBe(start + 1800000 + REST_MS);
  });
  it('刷新时保留累计时间', () => {
    const h = { ...createHealth(start), usedMs: 100000 };
    const restored = JSON.parse(JSON.stringify(h));
    expect(advanceHealth(restored, start + 1000, true, 30).usedMs).toBe(101000);
  });
  it('两个标签页同一秒心跳只累计一次', () => {
    const h = advanceHealth(createHealth(start), start + 1000, true, 30);
    expect(advanceHealth(h, start + 1000, true, 30).usedMs).toBe(1000);
  });
  it('后台不累计，短暂离开不会清零', () => {
    const h = { ...createHealth(start), usedMs: 100000 };
    expect(advanceHealth(h, start + 20000, false, 30).usedMs).toBe(100000);
    expect(advanceHealth(h, start + 20000, true, 30).usedMs).toBeGreaterThanOrEqual(100000);
  });
  it('连续离开满 5 分钟可以开始新一轮', () => {
    const h = { ...createHealth(start), usedMs: 100000 };
    expect(advanceHealth(h, start + REST_MS, true, 30).usedMs).toBe(0);
  });
  it('提前休息保存截止时刻，期间不能重复延长或跳过', () => {
    const h = startRest(createHealth(start), start);
    expect(h.breakUntil).toBe(start + REST_MS);
    expect(startRest(h, start + 2000)).toEqual(h);
    expect(() => finishRest(h, start + REST_MS - 1)).toThrow('没有结束');
  });
  it('休息结束后明确继续才能重置累计值', () => {
    const h = startRest({ ...createHealth(start), usedMs: 1800000 }, start);
    const waiting = advanceHealth(h, start + REST_MS, true, 30);
    expect(waiting.usedMs).toBe(1800000);
    expect(waiting.breakUntil).not.toBe(0);
    expect(finishRest(waiting, start + REST_MS)).toMatchObject({ usedMs: 0, breakUntil: 0 });
  });
  it('系统时间回拨不能减少休息期限或计时', () => {
    const h = startRest(createHealth(start), start);
    expect(advanceHealth(h, start - 3600000, true, 30)).toEqual(h);
    expect(() => finishRest(h, start - 1)).toThrow();
  });
  it('15 分钟配置在相应边界锁定', () => {
    const h = { ...createHealth(start), usedMs: 899000 };
    expect(advanceHealth(h, start + 1000, true, 15).breakUntil).toBe(start + 1000 + REST_MS);
  });
  it('跨日只重置今日时长，不清连续使用时间', () => {
    const t = new Date('2026-12-24T23:59:59').getTime();
    const h = { ...createHealth(t), usedMs: 50000, dailyMs: 40000 };
    const next = advanceHealth(h, t + 2000, true, 30);
    expect(next.usedMs).toBe(52000);
    expect(next.dailyMs).toBe(2000);
  });
});
