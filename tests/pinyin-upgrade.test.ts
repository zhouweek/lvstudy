import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { createLearningState } from '../src/curriculum';
import { gradeProfile, parseBackup, switchGrade, validateLearning } from '../src/core';
import { fullCatalog, installTextbooks, TEXTBOOK_REVISION } from '../src/textbooks';
import { closeDatabase, DB_NAME, loadState, transact } from '../src/db';
import type { Grade } from '../src/types';

function previous(grade: Grade = 1) {
  const state = installTextbooks(createLearningState(grade));
  state.textbookRevision = 'qingdao-all-books-2026-v2';
  state.confirmed = true;
  state.lessons = state.lessons.map((l) =>
    l.skills.includes('pinyin') ? { ...l, skills: ['sentences'] } : l,
  );
  return state;
}

afterEach(async () => {
  await closeDatabase();
  await new Promise<void>((resolve, reject) => {
    const r = indexedDB.deleteDatabase(DB_NAME);
    r.onsuccess = () => resolve();
    r.onerror = () => reject(r.error);
  });
});

describe('拼音目录的兼容升级', () => {
  it('新安装有14个拼音课时，其他教材目录数量不变', () => {
    const next = installTextbooks(createLearningState(1));
    expect(next.lessons).toHaveLength(110);
    expect(next.lessons.filter((l) => l.skills.includes('pinyin'))).toHaveLength(14);
    expect(next.lessons.find((l) => l.title === 'a o e')!.id).toBe('book-g1-cn-上册-u2-1');
    expect(validateLearning(next)).toEqual(next);
  });
  it('v1.3仅升级原始拼音课时，成绩、进度、教材名和删除项保留', () => {
    const old = previous();
    old.progress.上册.chinese = 'book-g1-cn-上册-u2-1';
    old.lessons.find((l) => l.title === 'b p m f')!.title = '家长改过的拼音';
    const deleted = old.lessons.find((l) => l.title === 'j q x')!.id;
    old.lessons = old.lessons.filter((l) => l.id !== deleted);
    old.books.chinese = '学校自编语文';
    old.attempts = [
      {
        id: 'old-score',
        grade: 1,
        lessonId: old.progress.上册.chinese,
        subject: 'chinese',
        skill: 'sentences',
        at: 100,
        hinted: false,
        retries: 0,
        independent: true,
        stars: 3,
      },
    ];
    const next = installTextbooks(old);
    expect(next.lessons).toHaveLength(old.lessons.length);
    expect(next.lessons.filter((l) => l.skills.includes('pinyin'))).toHaveLength(12);
    expect(next.lessons.find((l) => l.title === '家长改过的拼音')!.skills).toEqual(['sentences']);
    expect(next.lessons.some((l) => l.id === deleted)).toBe(false);
    expect(next.progress).toEqual(old.progress);
    expect(next.attempts).toEqual(old.attempts);
    expect(next.books).toEqual(old.books);
    expect(next.confirmed).toBe(false);
    expect(next.textbookRevision).toBe(TEXTBOOK_REVISION);
    expect(installTextbooks(parseBackup(JSON.stringify(next)))).toEqual(next);
  });
  it('家长修改过的句子素材也保留，重复刷新不恢复删除', () => {
    const old = previous();
    const edited = old.lessons.find((l) => l.title === 'a o e')!;
    edited.sentences = [['妈妈', '陪我', '练习拼音']];
    const next = installTextbooks(old);
    expect(next.lessons.find((l) => l.id === edited.id)).toEqual(edited);
    next.lessons = next.lessons.filter((l) => l.title !== 'g k h');
    expect(installTextbooks(next)).toEqual(next);
  });
  it('未在当前年级的一年级档案也升级，二年级删除项不被恢复', () => {
    let old = previous(2);
    old.lessons = old.lessons.filter((l) => l.id !== 'book-g2-en-6');
    old.profiles[1] = gradeProfile(previous());
    const next = installTextbooks(old);
    expect(next.lessons).toEqual(old.lessons);
    expect(next.confirmed).toBe(true);
    expect(next.profiles[1]!.lessons.filter((l) => l.skills.includes('pinyin'))).toHaveLength(14);
    expect(validateLearning(switchGrade(next, 1)).lessons).toEqual(fullCatalog(1));
  });
  it('原地保存升级时健康状态不变，新拼音成绩备份可导入', async () => {
    const initial = await loadState();
    const old = previous();
    const health = { ...initial.health, usedMs: 45000 };
    const snapshot = await transact(() => ({ learning: old, health }));
    expect(snapshot.learning.lessons.filter((l) => l.skills.includes('pinyin'))).toHaveLength(14);
    expect(snapshot.health).toEqual(health);
    const reread = await loadState();
    expect(reread).toEqual(snapshot);
    expect(parseBackup(JSON.stringify(reread.learning))).toEqual(reread.learning);
  });
});
