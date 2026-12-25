import { test, expect } from '@playwright/test';
import { createLearningState } from '../src/curriculum';
import { installTextbooks } from '../src/textbooks';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const viewport = new class extends EventTarget {
      mockHeight: number | null = null;
      offsetTop = 0;
      scale = 1;
      get height() { return this.mockHeight ?? innerHeight; }
      get width() { return innerWidth; }
    }();
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    (window as any).setInputViewport = (height: number | null) => {
      viewport.mockHeight = height;
      viewport.offsetTop = height === null ? 0 : 80;
      viewport.dispatchEvent(new Event('resize'));
      viewport.dispatchEvent(new Event('scroll'));
    };
  });
});

test('触控数值输入在可视区域平移后可检查，成绩正常保存', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /今天也要快乐学习/ })).toBeVisible();
  const state = installTextbooks(createLearningState());
  const lesson = state.lessons.find((l) => l.id === state.progress.上册.math)!;
  lesson.title = '家长加法练习';
  lesson.skills = ['add'];
  await page.evaluate((learning) => new Promise<void>((resolve, reject) => {
    const r = indexedDB.open('qingdao-knowledge-island-v1', 1);
    r.onsuccess = () => {
      const db = r.result, tx = db.transaction('state', 'readwrite');
      tx.objectStore('state').put(learning, 'learning');
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => reject(tx.error);
    };
  }), state);
  await page.reload();
  await page.getByRole('button', { name: '开始数学探险' }).click();
  const prompt = await page.locator('.game-prompt').innerText();
  const values = [...prompt.matchAll(/\d+/g)].map((v) => Number(v[0]));
  const input = page.getByRole('spinbutton', { name: '苹果数量' });
  await input.fill(String(values[0] + values[1]));
  await page.evaluate(() => (window as any).setInputViewport(600));
  await expect(page.locator('html')).toHaveAttribute('data-keyboard-open', 'true');
  const toolbar = page.getByRole('toolbar', { name: '输入操作' });
  await expect(toolbar).toBeVisible();
  await expect.poll(async () => { const r = (await input.boundingBox())!; return r.y + r.height; }).toBeLessThanOrEqual(581);
  const rect = (await toolbar.boundingBox())!;
  expect(rect.y + rect.height).toBeLessThanOrEqual(680);
  await page.getByRole('button', { name: '检查答案', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: '做到了' })).toBeVisible();
});

test('窄分屏的触控输入与导航不横向溢出，完成输入恢复底栏', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /今天也要快乐学习/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: '家长设置', exact: true }).click();
  const input = page.getByRole('textbox', { name: '孩子的昵称' });
  await input.fill('窄分屏输入');
  expect(await input.evaluate((e) => getComputedStyle(e).fontSize)).toBe('16px');
  await page.evaluate(() => (window as any).setInputViewport(400));
  await expect(page.locator('html')).toHaveAttribute('data-keyboard-open', 'true');
  await page.getByRole('button', { name: '完成输入', exact: true }).click();
  await page.evaluate(() => (window as any).setInputViewport(null));
  await expect(page.locator('.health-bar')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(input).toHaveValue('窄分屏输入');
});
