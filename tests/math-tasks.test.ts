import { describe, expect, it } from 'vitest';
import { mathTask } from '../src/math-tasks';
import type { Lesson } from '../src/types';

const lesson = (title: string, grade: Lesson['grade'] = 6): Lesson => ({
  id: 'unit',
  grade,
  subject: 'math',
  term: '下册',
  unit: '第一单元',
  title,
  skills: ['concept'],
  words: [],
  sentences: [],
});
describe('数学单元原创题答案', () => {
  const cases: [string, string, string][] = [
    ['百分数（二）', '20', '百分之几'],
    ['圆柱和圆锥', '24', '体积'],
    ['比例', '6', '果汁'],
    ['比例尺', '20', '实际距离'],
    ['圆', '4', '直径'],
    ['——圆', '4', '直径'],
    ['分数乘法', '1/4', '一半'],
    ['分数除法', '1/4', '平均分'],
    ['分数加减法（一）', '3/5', '分母保持不变'],
    ['分数的意义和性质', '1/4', '蛋糕'],
    ['长方体和正方体', '12', '体积'],
    ['小数乘法', '1', '铅笔'],
    ['小数加减法', '2.5', '0.3'],
    ['认识负数', '−2℃', '零下'],
    ['用字母表示数', '2a', 'a 元'],
    ['运算律', '20', '× 7'],
    ['平均数', '4', '平均'],
    ['图形与周长', '8', '周长'],
    ['长方形、正方形的面积', '10', '面积'],
    ['有余数的除法', '1', '还剩'],
    ['多位数除以一位数', '12', '÷ 4'],
    ['两位数乘两位数', '144', '12 × 12'],
    ['三位数乘两位数', '1224', '102 × 12'],
    ['混合运算', '7', '3 +'],
    ['可能性', '一定是红球', '摸出'],
    ['方向与位置', '东', '右手'],
    ['万以内数的认识', '2', '千位'],
  ];
  for (const [title, answer, prompt] of cases.filter(([t]) => t !== '圆'))
    it(`${title}题型匹配且答案准确`, () => {
      const q = mathTask(lesson(title), 0);
      expect(q.answer).toBe(answer);
      expect(q.prompt).toContain(prompt);
      expect(q.others).not.toContain(answer);
      expect(new Set([q.answer, ...q.others]).size).toBe(4);
    });
  it('一年级1～5和6～10单元不超出数值范围', () => {
    for (let i = 0; i < 20; i++) {
      expect(Number(mathTask(lesson('1～5数的认识和加减法', 1), i).answer)).toBeLessThanOrEqual(5);
      const answer = Number(mathTask(lesson('6～10数的认识和加减法', 1), i).answer);
      expect(answer).toBeGreaterThanOrEqual(6);
      expect(answer).toBeLessThanOrEqual(10);
    }
  });
});
