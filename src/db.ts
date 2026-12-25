import {
  advanceHealth,
  createHealth,
  initialLearning,
  validateHealth,
  validateLearning,
} from './core';
import type { HealthState, LearningState } from './types';
import { installTextbooks } from './textbooks';

export const DB_NAME = 'qingdao-knowledge-island-v1';
const STORE = 'state';
let dbPromise: Promise<IDBDatabase> | undefined;
function open(): Promise<IDBDatabase> {
  if (!dbPromise)
    dbPromise = new Promise((resolve, reject) => {
      if (!globalThis.indexedDB) {
        reject(new Error('浏览器不支持 IndexedDB，请使用最新版 Chrome、Edge 或 Safari。'));
        return;
      }
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = undefined;
        };
        resolve(db);
      };
      request.onerror = () => {
        dbPromise = undefined;
        reject(new Error('无法打开本地数据库，请检查浏览器存储权限。'));
      };
      request.onblocked = () => {
        dbPromise = undefined;
        reject(new Error('数据库升级被其他页面阻止，请关闭本应用的其他标签页后重试。'));
      };
    });
  return dbPromise;
}
export interface Snapshot {
  learning: LearningState;
  health: HealthState;
}

export async function transact(
  update: (snapshot: Snapshot) => Snapshot = (s) => s,
): Promise<Snapshot> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const learningRequest = store.get('learning'),
      healthRequest = store.get('health');
    let result: Snapshot | undefined, error: Error | undefined;
    const run = () => {
      if (
        learningRequest.readyState !== 'done' ||
        healthRequest.readyState !== 'done' ||
        result ||
        error
      )
        return;
      try {
        const snapshot = {
          learning:
            learningRequest.result === undefined
              ? initialLearning()
              : validateLearning(learningRequest.result),
          health:
            healthRequest.result === undefined
              ? createHealth(Date.now())
              : validateHealth(healthRequest.result),
        };
        snapshot.learning = installTextbooks(snapshot.learning);
        result = update(snapshot);
        result.learning = validateLearning(installTextbooks(result.learning));
        result.health = validateHealth(result.health);
        // Both writes belong to one transaction; UI only acknowledges after commit.
        store.put(result.learning, 'learning');
        store.put(result.health, 'health');
      } catch (e) {
        error = e instanceof Error ? e : new Error('数据更新失败。');
        tx.abort();
      }
    };
    learningRequest.onsuccess = run;
    healthRequest.onsuccess = run;
    tx.oncomplete = () => {
      if (result) resolve(result);
      else reject(new Error('本地事务未完成。'));
    };
    tx.onabort = () =>
      reject(
        error || new Error('保存失败，原数据未被覆盖。请检查存储权限与磁盘空间，并及时导出备份。'),
      );
    tx.onerror = () => {
      /* onabort supplies the final failure */
    };
  });
}
export const loadState = () => transact();
export const updateLearning = (fn: (state: LearningState) => LearningState) =>
  transact((s) => ({ ...s, learning: fn(s.learning) }));
export const updateHealth = (fn: (state: HealthState) => HealthState) =>
  transact((s) => ({ ...s, health: fn(s.health) }));
export const heartbeat = (now: number, active: boolean) =>
  transact((s) => ({
    ...s,
    health: advanceHealth(s.health, now, active, s.learning.limitMinutes),
  }));
export async function closeDatabase(): Promise<void> {
  if (dbPromise) {
    (await dbPromise).close();
    dbPromise = undefined;
  }
}
