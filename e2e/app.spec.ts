import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import { createLearningState } from '../src/curriculum';
import { TEXTBOOK_REVISION } from '../src/textbooks';

// Regression fixtures intentionally retain parent-customized v1.1 example courses.
// Real textbook initialization and migration are exercised separately in textbooks.spec.ts.
test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /今天也要快乐学习/ })).toBeVisible();
  await page.evaluate(
    async (learning) => {
      await new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('qingdao-knowledge-island-v1', 1);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('state', 'readwrite');
          tx.objectStore('state').put(learning, 'learning');
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => reject(tx.error);
        };
        request.onerror = () => reject(request.error);
      });
    },
    { ...createLearningState(), textbookRevision: TEXTBOOK_REVISION },
  );
});

const evidence = 'docs/evidence';
async function shot(page: Page, name: string) {
  await mkdir(evidence, { recursive: true });
  await page.screenshot({ path: `${evidence}/${name}.png`, fullPage: true });
}
async function open(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /今天也要快乐学习/ })).toBeVisible();
}
async function explore(page: Page, subject: '语文' | '数学' | '英语', id?: string) {
  await page.getByRole('button', { name: '课程探险', exact: true }).click();
  await page.getByRole('button', { name: `${subject}小岛`, exact: true }).click();
  if (id) {
    await page.getByRole('combobox', { name: `${subject}当前课时` }).selectOption(id);
    await expect(page.getByRole('combobox', { name: `${subject}当前课时` })).toHaveValue(id);
  }
  await page.getByRole('button', { name: '开始本轮探险' }).click();
}
async function check(page: Page) {
  await page.getByRole('button', { name: '检查我的答案' }).click();
}
async function exit(page: Page) {
  await page.getByRole('button', { name: '结束本轮' }).click();
  await page.getByRole('button', { name: '确认结束' }).click();
}

test('首页与完整语文闯关：错误提示、五题奖励、报告、刷新恢复', async ({ page }) => {
  await open(page);
  await shot(page, '01-home-desktop');
  await page.getByRole('button', { name: '开始语文探险' }).click();
  const words = ['海', '山', '花', '鸟', '海'];
  for (let i = 0; i < 5; i++) {
    await expect(page.getByRole('heading', { name: '汉字救援队' })).toBeVisible();
    if (i === 0) {
      await page.getByRole('button', { name: '花', exact: true }).click();
      await check(page);
      await expect(page.getByRole('status').filter({ hasText: '再想一想' })).toBeVisible();
      await page.getByRole('button', { name: '给我一点提示' }).click();
    }
    await page.getByRole('button', { name: words[i], exact: true }).click();
    await check(page);
    await expect(page.getByRole('status').filter({ hasText: '做到了' })).toBeVisible();
    if (i === 0) await shot(page, '02-chinese-feedback');
    await page.getByRole('button', { name: i === 4 ? '收获本轮星星' : '下一个任务' }).click();
  }
  await expect(page.getByRole('heading', { name: '太棒了，完成本轮探险！' })).toBeVisible();
  await expect(page.locator('.earned-stars')).toContainText('13');
  await page.getByRole('button', { name: '看看我的成长' }).click();
  await expect(page.locator('.report-stats')).toContainText('13');
  await expect(page.locator('.skill-row')).toContainText('80%');
  await shot(page, '03-growth-report');
  await page.reload();
  await page.getByRole('button', { name: '我的成长', exact: true }).click();
  await expect(page.locator('.report-stats')).toContainText('13');
  await expect(page.locator('.recent-records>div')).toHaveCount(5);
});

test('语文句子排序使用真实词语车厢，提示后正确完成', async ({ page }) => {
  await open(page);
  await explore(page, '语文', 'chinese-上册-2');
  await expect(page.getByRole('heading', { name: '句子小火车' })).toBeVisible();
  await check(page);
  await expect(page.getByRole('status').filter({ hasText: '先完成操作' })).toBeVisible();
  await page.getByRole('button', { name: '给我一点提示' }).click();
  const sentence = createLearningState().lessons.find((l) => l.id === 'chinese-上册-2')!
    .sentences[0];
  for (const word of sentence) await page.getByRole('button', { name: word, exact: true }).click();
  await check(page);
  await expect(page.getByRole('status').filter({ hasText: '获得 2 颗星星' })).toBeVisible();
  await shot(page, '04-sentence-train');
});

test('数学购物计算正确保存；切换课时后乘法题不超范围', async ({ page }) => {
  await open(page);
  await explore(page, '数学');
  await expect(page.getByRole('heading', { name: '海边水果铺' })).toBeVisible();
  const prompt = await page.locator('.game-prompt').innerText(),
    nums = [...prompt.matchAll(/\d+/g)].map((v) => Number(v[0]));
  await page.getByRole('spinbutton', { name: '苹果数量' }).fill(String(nums[0] + nums[1]));
  await check(page);
  await expect(page.getByRole('status').filter({ hasText: '做到了' })).toBeVisible();
  await shot(page, '05-math-shop');
  await exit(page);
  await explore(page, '数学', 'math-上册-2');
  await expect(page.getByRole('heading', { name: '海边订单站' })).toBeVisible();
  await expect(page.locator('.game-top')).toContainText('乘法');
});

test('数学平均分：不均匀操作提示，逐个分配后通过', async ({ page }) => {
  await open(page);
  await explore(page, '数学', 'math-上册-3');
  const prompt = await page.locator('.game-prompt').innerText(),
    nums = [...prompt.matchAll(/\d+/g)].map((v) => Number(v[0]));
  const [total, groups] = nums;
  await page.getByRole('button', { name: '给小兔 1 一根', exact: true }).click();
  await check(page);
  await expect(page.getByRole('status').filter({ hasText: '每只兔子一样多吗' })).toBeVisible();
  await page.getByRole('button', { name: '从小兔 1 拿回一根', exact: true }).click();
  for (let i = 1; i <= groups; i++)
    for (let n = 0; n < total / groups; n++)
      await page.getByRole('button', { name: `给小兔 ${i} 一根`, exact: true }).click();
  await expect(page.locator('.carrot-pool')).toContainText('还剩 0 根');
  await check(page);
  await expect(page.getByRole('status').filter({ hasText: '做到了' })).toBeVisible();
  await shot(page, '06-math-divide');
});

test('英语听词具有本地语音/文字反馈，基础对话可完成', async ({ page }) => {
  await open(page);
  await explore(page, '英语');
  await page.getByRole('button', { name: '听一听', exact: true }).click();
  await expect(page.locator('.voice-note')).toBeVisible();
  await page.getByRole('button', { name: '猫', exact: true }).click();
  await check(page);
  await expect(page.getByRole('status').filter({ hasText: 'cat 的意思是' })).toBeVisible();
  await shot(page, '07-english-listen');
  await exit(page);
  await explore(page, '英语', 'english-上册-5');
  await page.getByRole('button', { name: '妈妈', exact: true }).click();
  await check(page);
  await page.getByRole('button', { name: '下一个任务' }).click();
  await expect(page.getByRole('heading', { name: '对话小剧场' })).toBeVisible();
  await page.getByRole('button', { name: "I'm fine, thank you.", exact: true }).click();
  await check(page);
  await expect(page.getByRole('status').filter({ hasText: '做到了' })).toBeVisible();
});

test('家长设置保存、教材编辑与确认，刷新恢复，导出JSON可读取', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: '家长设置', exact: true }).click();
  await page.getByRole('textbox', { name: '孩子的昵称' }).fill('小海鸥');
  await page.getByRole('combobox', { name: '连续使用时长' }).selectOption('15');
  await page.getByRole('combobox', { name: '数学 · 当前课时' }).selectOption('math-上册-2');
  await page.getByRole('textbox', { name: '单元名称', exact: true }).fill('第一单元');
  await page.getByRole('textbox', { name: '课时名称', exact: true }).fill('第1课 海边识字');
  await page.getByRole('checkbox', { name: /我已核对/ }).check();
  await page.getByRole('button', { name: '保存全部设置' }).click();
  await expect(page.getByRole('status').filter({ hasText: '设置已保存到本地' })).toBeVisible();
  await shot(page, '08-parent-settings');
  await page.reload();
  await expect(page.getByRole('heading', { name: /小海鸥，今天/ })).toBeVisible();
  await expect(page.locator('.health-bar')).toContainText('/ 15 分钟');
  await page.getByRole('button', { name: '家长设置', exact: true }).click();
  await expect(page.getByRole('textbox', { name: '课时名称', exact: true })).toHaveValue(
    '第1课 海边识字',
  );
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出学习备份' }).click();
  const download = await downloaded;
  const path = await download.path();
  const backup = JSON.parse(await readFile(path!, 'utf8'));
  expect(backup.name).toBe('小海鸥');
  expect(backup.limitMinutes).toBe(15);
  expect(backup.progress.上册.math).toBe('math-上册-2');
  expect(backup).not.toHaveProperty('health');
});

test('非法导入不覆盖，合法导入经确认生效，清除前可取消', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: '家长设置', exact: true }).click();
  const input = page.getByLabel('选择学习备份文件');
  await input.setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{'),
  });
  await expect(page.getByRole('status').filter({ hasText: '无法读取 JSON 文件' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: '孩子的昵称' })).toHaveValue('小探险家');
  const backup = { ...createLearningState(), name: '备份海鸥' };
  await input.setInputFiles({
    name: 'valid.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await expect(page.getByRole('dialog', { name: '确认导入学习备份？' })).toBeVisible();
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await expect(page.getByRole('textbox', { name: '孩子的昵称' })).toHaveValue('小探险家');
  await input.setInputFiles({
    name: 'valid.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await page.getByRole('button', { name: '备份当前数据并导入' }).click();
  await expect(page.getByRole('status').filter({ hasText: '备份已导入' })).toBeVisible();
  await page.getByRole('button', { name: '我的小岛', exact: true }).click();
  await expect(page.getByRole('heading', { name: /备份海鸥，今天/ })).toBeVisible();
  await page.getByRole('button', { name: '家长设置', exact: true }).click();
  await page.getByRole('button', { name: '清除学习记录', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '清除所有学习记录？' })).toBeVisible();
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('跨标签更新同步；主动休息会锁定另一标签且刷新不取消', async ({ page, context }) => {
  await open(page);
  const other = await context.newPage();
  await open(other);
  await other.getByRole('button', { name: '家长设置', exact: true }).click();
  await other.getByRole('textbox', { name: '孩子的昵称' }).fill('同步小海鸥');
  await other.getByRole('button', { name: '保存全部设置' }).click();
  await expect(page.getByRole('heading', { name: /同步小海鸥，今天/ })).toBeVisible();
  await other.getByRole('button', { name: '现在休息', exact: false }).click();
  await expect(other.getByRole('dialog', { name: '让眼睛放个小假吧' })).toBeVisible();
  await expect(page.getByRole('dialog', { name: '让眼睛放个小假吧' })).toBeVisible();
  await expect(page.getByRole('button', { name: '休息结束后才能继续' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('dialog', { name: '让眼睛放个小假吧' })).toBeVisible();
  await shot(page, '09-rest-lock');
});

test('浏览器模拟时间验证30分钟边界与5分钟后继续，无产品加速入口', async ({ page }) => {
  const now = new Date('2026-12-24T10:00:00+08:00');
  await page.clock.install({ time: now });
  await open(page);
  // Seed only the isolated test browser's persisted health. The product has no test hook.
  await page.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('qingdao-knowledge-island-v1', 1);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction('state', 'readwrite');
        const store = tx.objectStore('state');
        const get = store.get('health');
        get.onsuccess = () =>
          store.put(
            { ...get.result, usedMs: 1799000, lastSeen: Date.now(), breakUntil: 0 },
            'health',
          );
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onabort = () => reject(tx.error);
      };
      request.onerror = () => reject(request.error);
    });
  });
  await page.clock.runFor(1000);
  await expect(page.getByRole('dialog', { name: '让眼睛放个小假吧' })).toBeVisible();
  await expect(page.getByRole('button', { name: '休息结束后才能继续' })).toBeDisabled();
  await page.reload();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.clock.fastForward(300000);
  await expect(page.getByRole('button', { name: '休息好了，继续探险' })).toBeEnabled();
  await page.getByRole('button', { name: '休息好了，继续探险' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.health-bar')).toContainText('00:00');
});

test('手机和平板布局无横向溢出，大按钮可实际操作', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await shot(page, '10-home-mobile');
  await explore(page, '数学', 'math-上册-3');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('button', { name: '给小兔 1 一根', exact: true }).click();
  await shot(page, '11-game-mobile');
  await page.setViewportSize({ width: 820, height: 1180 });
  await exit(page);
  await page.getByRole('button', { name: '我的小岛', exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await shot(page, '12-home-tablet');
});

test('成品浏览器运行不请求外部站点，无页面异常', async ({ page, baseURL }) => {
  const external: string[] = [],
    errors: string[] = [];
  const siteOrigin = new URL(baseURL!).origin;
  page.on('request', (req) => {
    if (new URL(req.url()).origin !== siteOrigin) external.push(req.url());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await explore(page, '数学');
  await exit(page);
  await page.getByRole('button', { name: '家长设置', exact: true }).click();
  await expect(page.getByRole('button', { name: '保存全部设置' })).toBeVisible();
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test('课时新增、排序、删除与学习数据重置均保存且需确认', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: '家长设置', exact: true }).click();
  await page.getByRole('button', { name: '＋ 新增课时', exact: true }).click();
  await page.getByRole('textbox', { name: '课时名称', exact: true }).fill('自定义识字课');
  await page.getByRole('button', { name: '向前移', exact: true }).click();
  await page.getByRole('button', { name: '保存全部设置' }).click();
  await expect(page.getByRole('status').filter({ hasText: '设置已保存到本地' })).toBeVisible();
  await page
    .getByRole('combobox', { name: '编辑课时', exact: true })
    .selectOption({ label: '自定义单元 7 · 自定义识字课' });
  await expect(page.locator('.lesson-order-controls')).toContainText('课时顺序 6 / 7');
  await page.getByRole('button', { name: '删除此课时', exact: true }).click();
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await page.getByRole('button', { name: '删除此课时', exact: true }).click();
  await page.getByRole('button', { name: '确认删除课时', exact: true }).click();
  await page.getByRole('button', { name: '保存全部设置' }).click();
  await expect(
    page.getByRole('combobox', { name: '编辑课时', exact: true }).locator('option'),
  ).toHaveCount(6);
  await page.getByRole('textbox', { name: '孩子的昵称' }).fill('将被重置');
  await page.getByRole('button', { name: '保存全部设置' }).click();
  await page.getByRole('button', { name: '重置全部学习数据', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '重置全部学习数据？' })).toBeVisible();
  await page.getByRole('button', { name: '确认重置', exact: true }).click();
  await expect(page.getByRole('textbox', { name: '孩子的昵称' })).toHaveValue('小探险家');
});

test('数学测量图示与尺子刻度一致，按终点减起点作答', async ({ page }) => {
  await open(page);
  await explore(page, '数学', 'math-上册-4');
  const prompt = await page.locator('.game-prompt').innerText();
  const [from, to] = [...prompt.matchAll(/\d+/g)].map((v) => Number(v[0]));
  const wood = await page.locator('.wood').boundingBox();
  const first = await page.locator('.ruler>span').nth(from).boundingBox();
  const last = await page.locator('.ruler>span').nth(to).boundingBox();
  expect(Math.abs(wood!.x - (first!.x + first!.width / 2))).toBeLessThan(2);
  expect(Math.abs(wood!.x + wood!.width - (last!.x + last!.width / 2))).toBeLessThan(2);
  await page.getByRole('button', { name: String(to - from), exact: true }).click();
  await check(page);
  await expect(page.getByRole('status').filter({ hasText: '做到了' })).toBeVisible();
  await shot(page, '13-math-ruler');
});

test('一至六年级选择器实际切换，刷新保留所选年级，游戏中禁用', async ({ page }) => {
  await open(page);
  const picker = page.getByRole('combobox', { name: '当前年级', exact: true });
  await expect(picker.locator('option')).toHaveCount(6);
  for (const g of [1, 2, 3, 4, 5, 6]) {
    await picker.selectOption(String(g));
    await expect(picker).toHaveValue(String(g));
    await expect(page.locator('.hero-tag')).toContainText(
      ['', '一年级', '二年级', '三年级', '四年级', '五年级', '六年级'][g],
    );
  }
  await page.reload();
  await expect(picker).toHaveValue('6');
  await shot(page, '14-grade-six-home');
  await page.getByRole('button', { name: '开始数学探险' }).click();
  await expect(picker).toBeDisabled();
  await expect(page.locator('.game-prompt')).toContainText('一张纸的 1/2 取一半');
  await page.getByRole('button', { name: '1/4', exact: true }).click();
  await check(page);
  await expect(page.getByRole('status').filter({ hasText: '做到了' })).toBeVisible();
  await exit(page);
  await picker.selectOption('2');
  await page.getByRole('button', { name: '我的成长', exact: true }).click();
  await expect(page.locator('.report-stats')).toContainText('0');
  await expect(page.locator('.recent-records')).toHaveCount(0);
});

test('不同年级保留独立学期、三科进度和已编辑教材', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: '家长设置', exact: true }).click();
  await page.getByRole('combobox', { name: '学习学期', exact: true }).selectOption('下册');
  await page.getByRole('combobox', { name: '数学 · 当前课时' }).selectOption('math-下册-2');
  await page.getByRole('textbox', { name: '课时名称', exact: true }).fill('二年级保留课时');
  await page.getByRole('button', { name: '保存全部设置' }).click();
  await expect(page.getByRole('status').filter({ hasText: '设置已保存' })).toBeVisible();
  await page.getByRole('combobox', { name: '当前年级', exact: true }).selectOption('1');
  await expect(page.getByRole('combobox', { name: '学习学期', exact: true })).toHaveValue('上册');
  await page.getByRole('textbox', { name: '课时名称', exact: true }).fill('一年级保留课时');
  await page.getByRole('button', { name: '保存全部设置' }).click();
  await expect(page.getByRole('status').filter({ hasText: '设置已保存' })).toBeVisible();
  await page.getByRole('combobox', { name: '当前年级', exact: true }).selectOption('2');
  await expect(page.getByRole('combobox', { name: '学习学期', exact: true })).toHaveValue('下册');
  await expect(page.getByRole('combobox', { name: '数学 · 当前课时' })).toHaveValue('math-下册-2');
  await expect(page.getByRole('textbox', { name: '课时名称', exact: true })).toHaveValue(
    '二年级保留课时',
  );
  await page.getByRole('combobox', { name: '当前年级', exact: true }).selectOption('1');
  await expect(page.getByRole('textbox', { name: '课时名称', exact: true })).toHaveValue(
    '一年级保留课时',
  );
});

test('手机年级切换无横向溢出，跨标签切换中止旧年级任务', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await page.getByRole('combobox', { name: '当前年级', exact: true }).selectOption('1');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await shot(page, '15-grade-one-mobile');
  await page.getByRole('button', { name: '开始语文探险' }).click();
  const other = await context.newPage();
  await open(other);
  await other.getByRole('combobox', { name: '当前年级', exact: true }).selectOption('5');
  await expect(page.getByRole('combobox', { name: '当前年级', exact: true })).toHaveValue('5');
  await expect(page.locator('.game-page')).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: '当前年级', exact: true })).toBeEnabled();
});
