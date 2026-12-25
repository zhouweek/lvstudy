import { test as base, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Keep test website state in an owned temporary profile. macOS WebKit can still
// attempt to initialise OS-level caches; report sandbox restrictions separately.
const test = base.extend({
  browser: [
    async ({ playwright }, use) => {
      const profile = await mkdtemp(join(tmpdir(), 'lvstudy-ipad-webkit-'));
      const persistent = await playwright.webkit.launchPersistentContext(profile, {
        headless: true,
      });
      try {
        await use(persistent.browser()!);
      } finally {
        await persistent.close();
        await rm(profile, { recursive: true, force: true });
      }
    },
    { scope: 'worker' },
  ],
});

// Headless WebKit cannot open the real iPad OS keyboard. This test-only viewport
// fixture emits the same browser events, without adding any product test switches.
async function viewportFixture(page: Page) {
  await page.addInitScript(() => {
    const viewport = new (class extends EventTarget {
      mockHeight: number | null = null;
      offsetTop = 0;
      scale = 1;
      get height() {
        return this.mockHeight ?? window.innerHeight;
      }
      get width() {
        return window.innerWidth;
      }
    })();
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    (window as any).setKeyboardViewport = (value: {
      height: number | null;
      top?: number;
      scale?: number;
    }) => {
      viewport.mockHeight = value.height;
      viewport.offsetTop = value.top ?? 0;
      viewport.scale = value.scale ?? 1;
      viewport.dispatchEvent(new Event('resize'));
    };
  });
}
async function open(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /今天也要快乐学习/ })).toBeVisible();
}
async function keyboard(page: Page, height: number | null, top = 0, scale = 1) {
  await page.evaluate((value) => (window as any).setKeyboardViewport(value), {
    height,
    top,
    scale,
  });
}
async function shot(page: Page, name: string, height?: number) {
  await mkdir('docs/ipad-evidence', { recursive: true });
  await page.screenshot({
    path: `docs/ipad-evidence/${name}.png`,
    ...(height
      ? { clip: { x: 0, y: 0, width: page.viewportSize()!.width, height } }
      : { fullPage: true }),
  });
}

test('iPad横竖屏和分屏布局，旋转保留未保存输入', async ({ page }) => {
  await open(page);
  for (const [width, height] of [
    [834, 1194],
    [1194, 834],
    [768, 1024],
    [1024, 768],
    [1024, 1366],
    [1366, 1024],
    [600, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await expect(page.getByRole('button', { name: '课程探险', exact: true })).toBeVisible();
    const sidebar = await page.locator('.sidebar').boundingBox();
    expect(sidebar!.width).toBe(width <= 1024 ? width : 200);
    if (width === 834 || width === 1194) await shot(page, `01-home-${width}x${height}`);
  }
  await page.setViewportSize({ width: 834, height: 1194 });
  await page.getByRole('button', { name: '家长设置', exact: true }).click();
  const nickname = page.getByRole('textbox', { name: '孩子的昵称' });
  await nickname.fill('平板小探险家');
  await page.setViewportSize({ width: 1194, height: 834 });
  await expect(nickname).toHaveValue('平板小探险家');
  await page.getByRole('button', { name: '保存全部设置', exact: true }).click();
  await expect(page.locator('.save-success')).toContainText('设置已保存到本地');
});

test('键盘缩小可视区域时输入避让，快捷保存和关闭后计时栏恢复', async ({ page }) => {
  await viewportFixture(page);
  await open(page);
  await page.getByRole('button', { name: '家长设置', exact: true }).click();
  const title = page.getByRole('textbox', { name: '课时名称', exact: true });
  await title.fill('小蝌蚪找妈妈（平板练习）');
  expect(await title.evaluate((e) => getComputedStyle(e).fontSize)).toBe('16px');
  await keyboard(page, 600);
  await expect(page.locator('html')).toHaveAttribute('data-keyboard-open', 'true');
  await expect(page.locator('.health-bar')).toBeHidden();
  const toolbar = page.getByRole('toolbar', { name: '输入操作' });
  await expect(toolbar).toBeVisible();
  await expect
    .poll(async () => (await title.boundingBox())!.y + (await title.boundingBox())!.height)
    .toBeLessThanOrEqual(501);
  const box = await toolbar.boundingBox();
  expect(box!.y + box!.height).toBeLessThanOrEqual(600);
  await shot(page, '02-keyboard-title', 600);
  await page.getByRole('button', { name: '保存设置', exact: true }).click();
  await expect(page.locator('.save-success')).toContainText('设置已保存到本地');
  await page.getByRole('button', { name: '完成输入', exact: true }).click();
  await keyboard(page, null);
  await expect(page.locator('html')).toHaveAttribute('data-keyboard-open', 'false');
  await expect(page.locator('.health-bar')).toBeVisible();
  await expect(toolbar).toBeHidden();
  await page.reload();
  await expect(page.getByRole('heading', { name: /今天也要快乐学习/ })).toBeVisible();
  await page.getByRole('button', { name: '家长设置', exact: true }).click();
  await expect(title).toHaveValue('小蝌蚪找妈妈（平板练习）');
});

test('长文本输入和键盘打开时旋转，可视区域与工具栏保持一致', async ({ page }) => {
  await viewportFixture(page);
  await open(page);
  await page.getByRole('button', { name: '家长设置', exact: true }).click();
  const editor = page.getByRole('textbox', { name: '句子排序素材' });
  await editor.fill('妈妈 | 陪我 | 学拼音\n我 | 认真 | 写作业');
  await keyboard(page, 320);
  await expect(page.locator('html')).toHaveAttribute('data-keyboard-open', 'true');
  expect((await editor.boundingBox())!.height).toBeLessThanOrEqual(140);
  await expect.poll(async () => (await editor.boundingBox())!.y).toBeGreaterThanOrEqual(23);
  await expect
    .poll(async () => {
      const r = (await editor.boundingBox())!;
      return r.y + r.height;
    })
    .toBeLessThanOrEqual(221);
  await shot(page, '03-short-viewport-editor', 320);
  await page.setViewportSize({ width: 1194, height: 834 });
  await keyboard(page, 380);
  const toolbar = page.getByRole('toolbar', { name: '输入操作' });
  await expect(toolbar).toBeVisible();
  const bounds = await toolbar.boundingBox();
  expect(bounds!.x).toBe(212);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(380);
  await expect(editor).toHaveValue('妈妈 | 陪我 | 学拼音\n我 | 认真 | 写作业');
  await page.getByRole('button', { name: '完成输入', exact: true }).click();
  await keyboard(page, null);
  await expect(page.locator('.health-bar')).toBeVisible();
});

test('硬件键盘和捏合缩放不误判为软键盘', async ({ page }) => {
  await viewportFixture(page);
  await open(page);
  await page.getByRole('button', { name: '家长设置', exact: true }).click();
  await page.getByRole('textbox', { name: '孩子的昵称' }).fill('实体键盘');
  await expect(page.locator('html')).toHaveAttribute('data-keyboard-open', 'false');
  await keyboard(page, 600, 0, 1.5);
  await expect(page.locator('html')).toHaveAttribute('data-keyboard-open', 'false');
  await expect(page.getByRole('toolbar', { name: '输入操作' })).toBeHidden();
  await expect(page.locator('.health-bar')).toBeVisible();
});

test('短可视区域中的休息弹窗完整可见，刷新保持锁定', async ({ page }) => {
  await viewportFixture(page);
  await open(page);
  await keyboard(page, 360);
  await page.getByRole('button', { name: '休息一下', exact: true }).click();
  const modal = page.getByRole('dialog');
  await expect(modal).toBeVisible();
  const bounds = await modal.boundingBox();
  expect(bounds!.y).toBeGreaterThanOrEqual(15);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(345);
  await shot(page, '04-rest-small-viewport', 360);
  await page.reload();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('iPad桌面网站模式仍识别触摸设备并提供键盘避让', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 834, height: 1194 },
    hasTouch: true,
    isMobile: false,
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15',
  });
  const page = await context.newPage();
  try {
    await viewportFixture(page);
    await page.goto(process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:4173');
    await expect(page.getByRole('heading', { name: /今天也要快乐学习/ })).toBeVisible();
    await page.getByRole('button', { name: '家长设置', exact: true }).click();
    await page.getByRole('textbox', { name: '孩子的昵称' }).fill('桌面模式');
    await keyboard(page, 600);
    await expect(page.locator('html')).toHaveAttribute('data-keyboard-open', 'true');
    await expect(page.getByRole('toolbar', { name: '输入操作' })).toBeVisible();
  } finally {
    await context.close();
  }
});
