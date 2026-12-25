import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { createLearningState, makeQuestion, GRADES } from '../src/curriculum';

async function open(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /今天也要快乐学习/ })).toBeVisible();
}
async function screenshot(page: Page, name: string) {
  await mkdir('docs/evidence', { recursive: true });
  await page.screenshot({ path: `docs/evidence/${name}.png`, fullPage: true });
}
async function select(page: Page, subject: string, id: string) {
  await page.getByRole('button', { name: '课程探险', exact: true }).click();
  await page.getByRole('button', { name: `${subject}小岛`, exact: true }).click();
  await page.getByRole('combobox', { name: `${subject}当前课时` }).selectOption(id);
}
async function readLearning(page: Page) {
  return page.evaluate(
    () =>
      new Promise<any>((resolve, reject) => {
        const r = indexedDB.open('qingdao-knowledge-island-v1', 1);
        r.onsuccess = () => {
          const db = r.result,
            tx = db.transaction('state', 'readonly');
          const get = tx.objectStore('state').get('learning');
          get.onsuccess = () => resolve(get.result);
          get.onerror = () => reject(get.error);
          tx.oncomplete = () => db.close();
        };
        r.onerror = () => reject(r.error);
      }),
  );
}

test('真实初始化：三科版本与来源可见，课时完整，切换年级和下册显示真实教材', async ({ page }) => {
  await open(page);
  const info = page.getByRole('region', { name: '使用教材与来源' });
  // section aria-label yields a named region.
  await expect(info).toContainText('统编人教版');
  await expect(info).toContainText('六三制');
  await expect(info).toContainText('山东版');
  await expect(info.getByRole('link')).toHaveCount(3);
  await screenshot(page, '17-textbook-home');
  const state = await readLearning(page);
  expect(state.lessons.filter((l: any) => l.term === '上册')).toHaveLength(53);
  await select(page, '语文', 'book-g2-cn-u3-1');
  await expect(page.getByRole('combobox', { name: '语文当前课时' })).toContainText('彩虹');
  await expect(page.getByRole('combobox', { name: '语文当前课时' }).locator('option')).toHaveCount(
    36,
  );
  await screenshot(page, '18-textbook-chinese-catalog');
  await page.getByRole('combobox', { name: '当前学期' }).selectOption('下册');
  await expect(page.getByRole('region', { name: '使用教材与来源' })).toContainText('2年级下册');
  await page.getByRole('combobox', { name: '当前年级' }).selectOption('6');
  await expect(page.getByRole('region', { name: '使用教材与来源' })).toContainText('6年级');
  await page.getByRole('combobox', { name: '当前年级' }).selectOption('2');
  await page.getByRole('combobox', { name: '当前学期' }).selectOption('上册');
  await page.getByRole('button', { name: '课程探险', exact: true }).click();
  await expect(page.getByRole('combobox', { name: '语文当前课时' })).toHaveValue('book-g2-cn-u3-1');
});

test('教材语文题可完成五个任务并保存成绩', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: '开始语文探险' }).click();
  for (let i = 0; i < 5; i++) {
    if (i % 2 === 0) await page.getByRole('button', { name: '塘', exact: true }).click();
    else
      for (const token of ['小蝌蚪', '在池塘里', '游泳'])
        await page.getByRole('button', { name: token, exact: true }).click();
    await page.getByRole('button', { name: '检查我的答案' }).click();
    await expect(page.getByRole('status').filter({ hasText: '做到了' })).toBeVisible();
    if (i === 0) await screenshot(page, '19-textbook-chinese-game');
    await page.getByRole('button', { name: i === 4 ? '收获本轮星星' : '下一个任务' }).click();
  }
  await expect(page.getByRole('heading', { name: '太棒了，完成本轮探险！' })).toBeVisible();
  expect((await readLearning(page)).attempts).toHaveLength(5);
});

test('数学分类和英语新词按对应教材可作答', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: '开始数学探险' }).click();
  await expect(page.getByRole('heading', { name: '小岛整理师' })).toBeVisible();
  await page.getByRole('button', { name: '桃子', exact: true }).click();
  await page.getByRole('button', { name: '检查我的答案' }).click();
  await expect(page.getByRole('status').filter({ hasText: '做到了' })).toBeVisible();
  await screenshot(page, '20-textbook-math-classify');
  await page.getByRole('button', { name: '结束本轮' }).click();
  await page.getByRole('button', { name: '确认结束' }).click();
  await select(page, '英语', 'book-g2-en-3');
  await expect(page.getByRole('region', { name: '使用教材与来源' })).toContainText('65 个词汇');
  await page.getByRole('button', { name: '开始本轮探险' }).click();
  await page.getByRole('button', { name: '给我一点提示' }).click();
  const feedback = await page.locator('.hint-box').innerText();
  const meaning = feedback.match(/「(.+?)」/)![1];
  await page.getByRole('button', { name: meaning, exact: true }).click();
  await page.getByRole('button', { name: '检查我的答案' }).click();
  await expect(page.getByRole('status').filter({ hasText: '做到了' })).toBeVisible();
  await expect(page.locator('.choices button')).toHaveCount(4);
  await screenshot(page, '21-textbook-english-game');
});

test('真实旧数据原地更新：家长自定义、成绩与计时保留，重复刷新不增加课时', async ({ page }) => {
  await open(page);
  const old = createLearningState();
  old.lessons[0].title = '家长保留课文';
  old.attempts = [
    {
      id: 'legacy-score',
      grade: 2,
      lessonId: old.lessons[0].id,
      subject: 'chinese',
      skill: 'characters',
      at: Date.now(),
      retries: 0,
      hinted: false,
      independent: true,
      stars: 3,
    },
  ];
  await page.evaluate(
    async (learning) =>
      new Promise<void>((resolve, reject) => {
        const r = indexedDB.open('qingdao-knowledge-island-v1', 1);
        r.onsuccess = () => {
          const db = r.result,
            tx = db.transaction('state', 'readwrite'),
            store = tx.objectStore('state');
          store.put(learning, 'learning');
          const h = store.get('health');
          h.onsuccess = () =>
            store.put({ ...h.result, usedMs: 123000, lastSeen: Date.now() }, 'health');
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
    old,
  );
  await page.reload();
  await expect(page.getByRole('heading', { name: /今天也要快乐学习/ })).toBeVisible();
  const state = await readLearning(page);
  expect(state.lessons).toHaveLength(107);
  expect(state.lessons.find((l: any) => l.id === 'chinese-上册-0').title).toBe('家长保留课文');
  expect(state.attempts[0].id).toBe('legacy-score');
  await expect(page.locator('.health-bar')).toContainText('2');
  await page.reload();
  await expect(page.getByRole('heading', { name: /今天也要快乐学习/ })).toBeVisible();
  expect((await readLearning(page)).lessons).toHaveLength(107);
});

test('手机页面的教材说明、家长目录和来源链接可见且无横向溢出', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await expect(page.getByRole('region', { name: '使用教材与来源' })).toContainText('外研社');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await screenshot(page, '22-textbook-mobile');
  await page.getByRole('button', { name: '家长设置', exact: true }).click();
  await expect(
    page.getByRole('combobox', { name: '语文 · 当前课时' }).locator('option'),
  ).toHaveCount(36);
  await expect(page.getByRole('textbox', { name: '课时名称', exact: true })).toHaveValue(
    '小蝌蚪找妈妈',
  );
  await screenshot(page, '23-textbook-parent');
});

for (const grade of GRADES)
  for (const term of ['上册', '下册']) {
    test(`${grade}年级${term}三科教材来源、目录及游戏实测`, async ({ page }) => {
      await open(page);
      await page.getByRole('combobox', { name: '当前年级' }).selectOption(String(grade));
      await page.getByRole('combobox', { name: '当前学期' }).selectOption(term);
      const info = page.getByRole('region', { name: '使用教材与来源' });
      await expect(info).toContainText(`${grade}年级${term}`);
      await expect(info.getByRole('link')).toHaveCount(3);
      await expect(info).not.toContainText('尚未按真实教材填充');
      if (grade === 6 && term === '下册') await expect(info).toContainText('现行旧版');
      await screenshot(page, `all-books-g${grade}-${term}-home`);
      for (const [subject, label] of [
        ['chinese', '语文'],
        ['math', '数学'],
        ['english', '英语'],
      ]) {
        const state = await readLearning(page);
        if (term === '上册') await writeFile(`docs/catalog-g${grade}.json`, JSON.stringify(state.lessons, null, 2));
        const l = state.lessons.find((v: any) => v.id === state.progress[term][subject]);
        await page.getByRole('button', { name: `开始${label}探险` }).click();
        const q = makeQuestion(l, l.skills[0], 0, () => 0.4);
        if (q.kind === 'order') {
          for (const token of q.answer.split('|'))
            await page.getByRole('button', { name: token, exact: true }).click();
        } else if (subject === 'english') {
          await page.getByRole('button', { name: '给我一点提示' }).click();
          const hint = await page.locator('.hint-box').innerText();
          const meaning = hint.match(/意思是「(.+?)」/)![1];
          await page.getByRole('button', { name: meaning, exact: true }).click();
        } else {
          await page.getByRole('button', { name: q.answer, exact: true }).click();
        }
        await page.getByRole('button', { name: '检查我的答案' }).click();
        await expect(page.getByRole('status').filter({ hasText: '做到了' })).toBeVisible();
        if (subject === 'math') await screenshot(page, `all-books-g${grade}-${term}-math`);
        await page.getByRole('button', { name: '结束本轮' }).click();
        await page.getByRole('button', { name: '确认结束' }).click();
      }
      expect((await readLearning(page)).attempts).toHaveLength(3);
    });
  }
