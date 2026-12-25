import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { pinyinTask } from '../src/pinyin';
import { createLearningState } from '../src/curriculum';
import { fullCatalog, installTextbooks } from '../src/textbooks';

async function open(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /今天也要快乐学习/ })).toBeVisible();
  await page.getByRole('combobox', { name: '当前年级' }).selectOption('1');
  await expect(page.getByRole('region', { name: '使用教材与来源' })).toContainText('14个拼音课时');
}
async function select(page: Page, id: string) {
  await page.getByRole('button', { name: '课程探险', exact: true }).click();
  await page.getByRole('combobox', { name: '语文当前课时' }).selectOption(id);
  await page.getByRole('button', { name: '开始本轮探险' }).click();
  await expect(page.getByRole('heading', { name: '拼音小邮差' })).toBeVisible();
}
async function screenshot(page: Page, name: string) {
  await mkdir('docs/pinyin-evidence', { recursive: true });
  await page.screenshot({ path: `docs/pinyin-evidence/${name}.png`, fullPage: true });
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

test('拼音五题闯关含错误提示、四声、完成奖励和刷新保存', async ({ page }) => {
  await open(page);
  const lesson = fullCatalog(1).find((l) => l.title === 'a o e')!;
  await select(page, lesson.id);
  await expect(page.getByRole('button', { name: '听一听', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '声母', exact: true }).click();
  await page.getByRole('button', { name: '检查我的答案' }).click();
  await expect(page.getByRole('status').filter({ hasText: '再想一想' })).toBeVisible();
  await page.getByRole('button', { name: '给我一点提示' }).click();
  for (let i = 0; i < 5; i++) {
    const q = pinyinTask(lesson, i);
    await expect(page.locator('.game-prompt')).toHaveText(q.prompt);
    await page.getByRole('button', { name: q.answer, exact: true }).click();
    await page.getByRole('button', { name: '检查我的答案' }).click();
    await expect(page.getByRole('status').filter({ hasText: '做到了' })).toBeVisible();
    if (i === 3) await screenshot(page, '01-tone-game');
    await page.getByRole('button', { name: i === 4 ? '收获本轮星星' : '下一个任务' }).click();
  }
  await expect(page.getByRole('heading', { name: '太棒了，完成本轮探险！' })).toBeVisible();
  const state = await readLearning(page);
  expect(state.attempts).toHaveLength(5);
  expect(state.attempts[0]).toMatchObject({ skill: 'pinyin', stars: 1, hinted: true, retries: 1 });
  expect(state.attempts.reduce((n: number, a: any) => n + a.stars, 0)).toBe(13);
  await page.reload();
  await expect(page.getByRole('heading', { name: /今天也要快乐学习/ })).toBeVisible();
  expect((await readLearning(page)).progress.上册.chinese).toBe(lesson.id);
  await page.getByRole('button', { name: '我的成长', exact: true }).click();
  await expect(page.locator('.skill-report')).toContainText('拼音闯关');
  await screenshot(page, '02-pinyin-report');
});

test('整体认读音节与声母拼读使用对应课时，手机无横向溢出', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  for (const title of ['b p m f', 'i u ü', 'z c s', 'zh ch sh r', 'ie üe er', 'ang eng ing ong']) {
    const lesson = fullCatalog(1).find((l) => l.title === title)!;
    await select(page, lesson.id);
    for (let i = 0; i < 2; i++) {
      const q = pinyinTask(lesson, i);
      await expect(page.locator('.game-prompt')).toHaveText(q.prompt);
      await page.getByRole('button', { name: q.answer, exact: true }).click();
      await page.getByRole('button', { name: '检查我的答案' }).click();
      await expect(page.getByRole('status').filter({ hasText: '做到了' })).toBeVisible();
      if (i === 0) await page.getByRole('button', { name: '下一个任务' }).click();
    }
    if (title === 'zh ch sh r') await screenshot(page, '03-whole-syllable-mobile');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.getByRole('button', { name: '结束本轮' }).click();
    await page.getByRole('button', { name: '确认结束' }).click();
  }
});

test('v1.3浏览器数据库升级保留家长修改、删除、学习进度和累计计时', async ({ page }) => {
  await open(page);
  const old = installTextbooks(createLearningState(1));
  old.textbookRevision = 'qingdao-all-books-2026-v2';
  old.lessons = old.lessons.map((l) =>
    l.skills.includes('pinyin') ? { ...l, skills: ['sentences'] } : l,
  );
  old.lessons.find((l) => l.title === 'b p m f')!.title = '家长保留的课时';
  old.lessons = old.lessons.filter((l) => l.title !== 'j q x');
  old.progress.上册.chinese = 'book-g1-cn-上册-u2-1';
  await page.evaluate(
    (learning) =>
      new Promise<void>((resolve, reject) => {
        const r = indexedDB.open('qingdao-knowledge-island-v1', 1);
        r.onsuccess = () => {
          const db = r.result,
            tx = db.transaction('state', 'readwrite'),
            store = tx.objectStore('state');
          store.put(learning, 'learning');
          const get = store.get('health');
          get.onsuccess = () =>
            store.put({ ...get.result, usedMs: 123000, lastSeen: Date.now() }, 'health');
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
  const next = await readLearning(page);
  expect(next.lessons).toHaveLength(old.lessons.length);
  expect(next.lessons.filter((l: any) => l.skills.includes('pinyin'))).toHaveLength(12);
  expect(next.lessons.find((l: any) => l.title === '家长保留的课时').skills).toEqual(['sentences']);
  expect(next.lessons.some((l: any) => l.title === 'j q x')).toBe(false);
  await expect(page.locator('.health-bar')).toContainText('02:');
  await select(page, old.progress.上册.chinese);
  await screenshot(page, '04-migrated-game');
});
