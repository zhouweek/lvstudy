import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  closeDatabase,
  DB_NAME,
  heartbeat,
  loadState,
  transact,
  updateHealth,
  updateLearning,
} from '../src/db';
import { createHealth, parseBackup, startRest, switchGrade } from '../src/core';
import { createLearningState } from '../src/curriculum';

afterEach(async () => {
  vi.restoreAllMocks();
  await closeDatabase();
  await new Promise<void>((resolve, reject) => {
    const r = indexedDB.deleteDatabase(DB_NAME);
    r.onsuccess = () => resolve();
    r.onerror = () => reject(r.error);
  });
});
describe('IndexedDB 持久化与事务', () => {
  it('切换年级与重开保留各年级进度，不重置计时', async () => {
    await loadState();
    await updateHealth((h) => ({ ...h, usedMs: 90000 }));
    await updateLearning((s) =>
      switchGrade(
        { ...s, progress: { ...s.progress, 上册: { ...s.progress.上册, math: 'book-g2-math-3' } } },
        6,
      ),
    );
    await closeDatabase();
    const s = await loadState();
    expect(s.learning.grade).toBe(6);
    expect(s.health.usedMs).toBe(90000);
    await updateLearning((s) => switchGrade(s, 2));
    expect((await loadState()).learning.progress.上册.math).toBe('book-g2-math-3');
  });
  it('已保存的旧版二年级数据库原地迁移，健康状态不变', async () => {
    await loadState();
    const old = JSON.parse(JSON.stringify(createLearningState()));
    delete old.grade;
    delete old.profiles;
    old.lessons.forEach((l: { grade?: number }) => delete l.grade);
    await closeDatabase();
    await new Promise<void>((resolve, reject) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onsuccess = () => {
        const db = r.result,
          tx = db.transaction('state', 'readwrite');
        tx.objectStore('state').put(old, 'learning');
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onabort = () => reject(tx.error);
      };
    });
    const restored = await loadState();
    expect(restored.learning.grade).toBe(2);
    expect(restored.learning.lessons).toHaveLength(106);
    expect(restored.learning.progress.下册).toEqual({
      chinese: 'book-g2-cn-下册-u1-1',
      math: 'book-g2-math-下册-1',
      english: 'book-g2-en-下册-1',
    });
    expect(restored.learning.progress.上册.math).toBe('book-g2-math-1');
    expect(
      restored.learning.lessons.filter((l) => l.subject === 'chinese' && l.term === '上册'),
    ).toHaveLength(36);
  });
  it('首次运行自动初始化，关闭数据库后重新打开仍保存进度', async () => {
    const s = await loadState();
    expect(s.learning.name).toBe('小探险家');
    await updateLearning((l) => ({
      ...l,
      name: '小海鸥',
      progress: { ...l.progress, 上册: { ...l.progress.上册, math: 'book-g2-math-3' } },
    }));
    await closeDatabase();
    const restored = await loadState();
    expect(restored.learning.name).toBe('小海鸥');
    expect(restored.learning.progress.上册.math).toBe('book-g2-math-3');
  });
  it('非法保存会回滚而不是覆盖原数据', async () => {
    await loadState();
    await expect(updateLearning((l) => ({ ...l, name: '' }))).rejects.toThrow();
    expect((await loadState()).learning.name).toBe('小探险家');
  });
  it('模拟配额写入失败时事务回滚并明确失败', async () => {
    await loadState();
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    await expect(updateLearning((l) => ({ ...l, name: '不该写入' }))).rejects.toThrow();
    expect((await loadState()).learning.name).toBe('小探险家');
  });
  it('多标签并发事务不会丢失更新', async () => {
    await loadState();
    await Promise.all([
      updateLearning((l) => ({ ...l, name: `${l.name}甲` })),
      updateLearning((l) => ({ ...l, name: `${l.name}乙` })),
    ]);
    expect((await loadState()).learning.name).toBe('小探险家甲乙');
  });
  it('重开数据库保留休息截止时间', async () => {
    await loadState();
    await updateHealth((h) => startRest(h, Date.now()));
    const before = await loadState();
    await closeDatabase();
    expect((await loadState()).health.breakUntil).toBe(before.health.breakUntil);
  });
  it('导入学习备份不改变防沉迷状态', async () => {
    const s = await loadState();
    await updateHealth((h) => ({ ...h, usedMs: 100000 }));
    const before = (await loadState()).health;
    const backup = parseBackup(JSON.stringify({ ...s.learning, name: '导入昵称' }));
    await updateLearning(() => backup);
    const after = await loadState();
    expect(after.learning.name).toBe('导入昵称');
    expect(after.health).toEqual(before);
  });
  it('多标签并发心跳只累计一次', async () => {
    const now = Date.now();
    await loadState();
    await updateHealth(() => createHealth(now));
    await Promise.all([heartbeat(now + 1000, true), heartbeat(now + 1000, true)]);
    expect((await loadState()).health.usedMs).toBe(1000);
  });
  it('学习与健康写入在一个事务中一起回滚', async () => {
    await loadState();
    await expect(
      transact((s) => ({
        learning: { ...s.learning, name: '会回滚' },
        health: { ...s.health, usedMs: -1 },
      })),
    ).rejects.toThrow();
    expect((await loadState()).learning.name).toBe('小探险家');
  });
  it('已有损坏数据不会被静默初始化覆盖', async () => {
    await loadState();
    await closeDatabase();
    const raw = { version: 99, name: '原始异常数据' };
    await new Promise<void>((resolve, reject) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onsuccess = () => {
        const db = r.result,
          tx = db.transaction('state', 'readwrite');
        tx.objectStore('state').put(raw, 'learning');
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onabort = () => reject(tx.error);
      };
    });
    await expect(loadState()).rejects.toThrow('版本');
    const original = await new Promise<unknown>((resolve, reject) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onsuccess = () => {
        const db = r.result,
          tx = db.transaction('state', 'readonly'),
          get = tx.objectStore('state').get('learning');
        get.onsuccess = () => resolve(get.result);
        get.onerror = () => reject(get.error);
        tx.oncomplete = () => db.close();
      };
    });
    expect(original).toEqual(raw);
  });
});
