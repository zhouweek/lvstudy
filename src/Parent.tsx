import { useEffect, useState } from 'react';
import { getLessons, validateLearning } from './core';
import { SKILLS, SKILL_LABEL, SUBJECTS, SUBJECT_LABEL, GRADE_LABEL } from './curriculum';
import { Icon } from './Icons';
import { Modal } from './Modal';
import { TextbookInfo } from './TextbookInfo';
import { finishInput } from './useViewport';
import type { LearningState, Lesson, Subject } from './types';

export function Parent({
  state,
  onSave,
  onExport,
  onImport,
  onClear,
  onReset,
}: {
  state: LearningState;
  onSave: (draft: LearningState) => Promise<LearningState>;
  onExport: () => void;
  onImport: (file: File) => void;
  onClear: () => void;
  onReset: () => void;
}) {
  const [draft, setDraft] = useState(() => structuredClone(state)),
    [subject, setSubject] = useState<Subject>('chinese');
  const [lessonId, setLessonId] = useState(state.progress[state.term].chinese);
  const [message, setMessage] = useState(''),
    [saving, setSaving] = useState(false);
  const [deleteLesson, setDeleteLesson] = useState(false);
  const lessons = getLessons(draft, subject),
    lesson = lessons.find((l) => l.id === lessonId) || lessons[0];
  const [wordText, setWordText] = useState<string | null>(null),
    [sentenceText, setSentenceText] = useState<string | null>(null);
  useEffect(() => {
    setDraft(structuredClone(state));
    setLessonId(state.progress[state.term][subject]);
    setWordText(null);
    setSentenceText(null);
  }, [state]);
  const replaceLesson = (patch: Partial<Lesson>) =>
    setDraft((d) => ({
      ...d,
      confirmed: false,
      lessons: d.lessons.map((l) => (l.id === lesson.id ? { ...l, ...patch } : l)),
    }));
  const wordsValue =
    wordText ?? lesson.words.map((w) => `${w.text} | ${w.clue} | ${w.icon}`).join('\n');
  const sentenceValue = sentenceText ?? lesson.sentences.map((s) => s.join(' | ')).join('\n');
  const commitEditor = (): LearningState => {
    const next = structuredClone(draft);
    const edited = next.lessons.find((l) => l.id === lesson.id)!;
    if (wordText !== null)
      edited.words = wordText
        .split('\n')
        .filter((v) => v.trim())
        .map((line) => {
          const parts = line.split('|').map((s) => s.trim());
          if (parts.length !== 3)
            throw new Error('字词每行填写：字词 | 读音或中文释义 | 图标，例如 海 | hǎi | 🌊');
          return { text: parts[0], clue: parts[1], icon: parts[2] };
        });
    if (sentenceText !== null)
      edited.sentences = sentenceText
        .split('\n')
        .filter((v) => v.trim())
        .map((line) => line.split('|').map((s) => s.trim()));
    return next;
  };
  const switchEditor = (fn: (next: LearningState) => void) => {
    try {
      const next = commitEditor();
      setDraft(next);
      setWordText(null);
      setSentenceText(null);
      fn(next);
      setMessage('');
    } catch (e) {
      setMessage((e as Error).message);
    }
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const next = validateLearning(commitEditor());
      const saved = await onSave(next);
      setDraft(structuredClone(saved));
      setWordText(null);
      setSentenceText(null);
      setMessage('设置已保存到本地。游戏将按新的进度与目录生成。');
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const addLesson = () =>
    switchEditor((next) => {
      const item = {
        ...structuredClone(lesson),
        id: crypto.randomUUID(),
        unit: `自定义单元 ${lessons.length + 1}`,
        title: '新课时',
      };
      setDraft({ ...next, confirmed: false, lessons: [...next.lessons, item] });
      setLessonId(item.id);
    });
  const moveLesson = (delta: number) =>
    switchEditor((next) => {
      const list = getLessons(next, subject),
        position = list.findIndex((l) => l.id === lesson.id);
      const target = list[position + delta];
      if (!target) return;
      const copy = [...next.lessons],
        fromIndex = copy.findIndex((l) => l.id === lesson.id),
        toIndex = copy.findIndex((l) => l.id === target.id);
      [copy[fromIndex], copy[toIndex]] = [copy[toIndex], copy[fromIndex]];
      setDraft({ ...next, confirmed: false, lessons: copy });
    });
  return (
    <section className="parent-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">PARENT CORNER</p>
          <h1>陪孩子，按自己的节奏学</h1>
          <p>
            正在编辑{GRADE_LABEL[draft.grade]}
            的教材与进度。切换年级请使用页面右上角；保存后再切换。所有数据留在这台设备上。
          </p>
        </div>
        <span className="pill">
          <Icon name="shield" size={16} /> 单机 · 本地保存
        </span>
      </div>
      <TextbookInfo state={draft} />
      <form onSubmit={save}>
        <div className="parent-grid">
          <section className="panel">
            <h2>
              <Icon name="settings" /> 基本设置
            </h2>
            <label>
              孩子的昵称
              <input
                maxLength={20}
                required
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              />
            </label>
            <label>
              学习学期
              <select
                value={draft.term}
                onChange={(e) =>
                  switchEditor((next) => {
                    const term = e.target.value as LearningState['term'];
                    setDraft({ ...next, term });
                    setLessonId(next.progress[term][subject]);
                  })
                }
              >
                <option>上册</option>
                <option>下册</option>
              </select>
            </label>
            <label>
              连续使用时长
              <select
                value={draft.limitMinutes}
                onChange={(e) => setDraft((d) => ({ ...d, limitMinutes: Number(e.target.value) }))}
              >
                <option value="15">15 分钟</option>
                <option value="20">20 分钟</option>
                <option value="30">30 分钟（默认）</option>
              </select>
            </label>
            <p className="field-note">达到时限后暂停游戏，休息 5 分钟。刷新、换学科不会清零。</p>
          </section>
          <section className="panel">
            <h2>
              <Icon name="book" /> 三科学习进度
            </h2>
            <p className="field-note">选择老师当前教到的课时。复习模式只涉及此课及以前的内容。</p>
            {SUBJECTS.map((s) => (
              <label key={s}>
                {SUBJECT_LABEL[s]} · 当前课时
                <select
                  value={draft.progress[draft.term][s]}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      progress: {
                        ...d.progress,
                        [d.term]: { ...d.progress[d.term], [s]: e.target.value },
                      },
                    }))
                  }
                >
                  {getLessons(draft, s).map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.unit} · {l.title}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </section>
        </div>
        <section className="panel curriculum-panel">
          <div className="section-heading">
            <div>
              <h2>教材与课时目录</h2>
              <p>
                一至六年级上下册目录已填充，游戏为原创基础练习。请按实际课本核对版本、单元、课时、知识点和字词，再勾选确认。
              </p>
            </div>
            <span className={`pill ${draft.confirmed ? 'verified' : 'sample'}`}>
              {draft.confirmed ? '家长已核对' : '教材目录 · 待核对'}
            </span>
          </div>
          <div className="book-fields">
            {SUBJECTS.map((s) => (
              <label key={s}>
                {SUBJECT_LABEL[s]}教材名称
                <input
                  maxLength={100}
                  required
                  value={draft.books[s]}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      confirmed: false,
                      books: { ...d.books, [s]: e.target.value },
                    }))
                  }
                />
              </label>
            ))}
          </div>
          <div className="editor-toolbar">
            <label>
              编辑学科
              <select
                value={subject}
                onChange={(e) =>
                  switchEditor((next) => {
                    const s = e.target.value as Subject;
                    setSubject(s);
                    setLessonId(next.progress[next.term][s]);
                  })
                }
              >
                {SUBJECTS.map((s) => (
                  <option value={s} key={s}>
                    {SUBJECT_LABEL[s]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              编辑课时
              <select
                value={lesson.id}
                onChange={(e) => switchEditor(() => setLessonId(e.target.value))}
              >
                {lessons.map((l) => (
                  <option value={l.id} key={l.id}>
                    {l.unit} · {l.title}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="secondary" onClick={addLesson}>
              ＋ 新增课时
            </button>
          </div>
          <div className="lesson-order-controls">
            <span>
              课时顺序 {lessons.findIndex((l) => l.id === lesson.id) + 1} / {lessons.length}
            </span>
            <button
              type="button"
              className="text-button"
              disabled={lessons[0].id === lesson.id}
              onClick={() => moveLesson(-1)}
            >
              向前移
            </button>
            <button
              type="button"
              className="text-button"
              disabled={lessons[lessons.length - 1].id === lesson.id}
              onClick={() => moveLesson(1)}
            >
              向后移
            </button>
            <button
              type="button"
              className="danger-text"
              disabled={lessons.length <= 1}
              onClick={() => setDeleteLesson(true)}
            >
              删除此课时
            </button>
          </div>
          <div className="editor-grid">
            <label>
              单元名称
              <input
                maxLength={40}
                required
                value={lesson.unit}
                onChange={(e) => replaceLesson({ unit: e.target.value })}
              />
            </label>
            <label>
              课时名称
              <input
                maxLength={60}
                required
                value={lesson.title}
                onChange={(e) => replaceLesson({ title: e.target.value })}
              />
            </label>
          </div>
          <fieldset>
            <legend>此课学习的知识点</legend>
            <div className="skill-checkboxes">
              {SKILLS[subject].map((skill) => (
                <label key={skill}>
                  <input
                    type="checkbox"
                    checked={lesson.skills.includes(skill)}
                    onChange={(e) =>
                      replaceLesson({
                        skills: e.target.checked
                          ? [...lesson.skills, skill]
                          : lesson.skills.filter((s) => s !== skill),
                      })
                    }
                  />
                  {SKILL_LABEL[skill]}
                </label>
              ))}
            </div>
          </fieldset>
          {subject !== 'math' && (
            <div className="editor-grid">
              <label>
                字词与读音 / 释义
                <textarea
                  rows={6}
                  value={wordsValue}
                  onChange={(e) => {
                    setWordText(e.target.value);
                    setDraft((d) => ({ ...d, confirmed: false }));
                  }}
                />
                <span className="field-note">
                  每行：字词 | 拼音或中文释义 | 图标
                  <br />
                  语文：海 | hǎi | 🌊
                  <br />
                  英语：cat | 猫 | 🐱
                </span>
              </label>
              {subject === 'chinese' && (
                <label>
                  句子排序素材
                  <textarea
                    rows={6}
                    value={sentenceValue}
                    onChange={(e) => {
                      setSentenceText(e.target.value);
                      setDraft((d) => ({ ...d, confirmed: false }));
                    }}
                  />
                  <span className="field-note">
                    每行一个句子，用 | 分隔词语：
                    <br />
                    小鸟 | 在树上 | 唱歌
                  </span>
                </label>
              )}
            </div>
          )}
          <label className="confirm-checkbox">
            <input
              type="checkbox"
              checked={draft.confirmed}
              onChange={(e) => setDraft((d) => ({ ...d, confirmed: e.target.checked }))}
            />{' '}
            我已核对当前上下册目录与孩子实际教材，并确认知识点和字词适合当前进度。
          </label>
          <p className="field-note">
            数学题围绕选定知识点生成；英语对话为内置基础句型。语文不自动生成整篇课文的阅读题。
            拼音闯关根据 a o e、b p m f 等课时标题设置练习；自定义标题无法识别时练习基础单韵母。
          </p>
        </section>
        <div className="save-row">
          <p
            role="status"
            className={message.startsWith('设置已') ? 'save-success' : 'save-message'}
          >
            {message || '调整完成后，点击保存才会生效。'}
          </p>
          <button className="primary" type="submit" disabled={saving}>
            {saving ? '正在保存…' : '保存全部设置'}
            <Icon name="check" />
          </button>
        </div>
        <div
          className="keyboard-toolbar"
          role="toolbar"
          aria-label="输入操作"
          onPointerDown={(e) => e.preventDefault()}
        >
          {message && (
            <span className="keyboard-message" role="status">
              {message}
            </span>
          )}
          <button className="secondary" type="button" onClick={finishInput}>
            完成输入
          </button>
          <button className="primary" type="submit" disabled={saving}>
            {saving ? '正在保存…' : '保存设置'}
          </button>
        </div>
      </form>
      <section className="panel backup-panel">
        <h2>
          <Icon name="shield" /> 本地数据与备份
        </h2>
        <p>
          数据保存在当前浏览器的 IndexedDB
          中，不会上传。更换浏览器、设备或清除站点数据后，需要导入备份恢复。
        </p>
        <div className="backup-actions">
          <button className="secondary" onClick={onExport}>
            <Icon name="download" />
            导出学习备份
          </button>
          <label className="secondary file-button">
            <Icon name="upload" />
            导入学习备份
            <input
              type="file"
              accept=".json,application/json"
              aria-label="选择学习备份文件"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImport(file);
                e.target.value = '';
              }}
            />
          </label>
          <button className="danger-text" onClick={onClear}>
            清除学习记录
          </button>
          <button className="danger-text" onClick={onReset}>
            重置全部学习数据
          </button>
        </div>
        <p className="field-note">
          导入、清除和重置学习数据都不会重置防沉迷计时。家长设置入口用于家庭协作，不提供身份认证；本地提醒无法抵抗清除浏览器数据或人为篡改。
        </p>
      </section>
      {deleteLesson && (
        <Modal title="删除这个课时？" onCancel={() => setDeleteLesson(false)}>
          <p>
            删除「{lesson.title}
            」后，可在保存前重新添加。已有答题记录保留；如果此课是当前进度，会改为此科第一课。点击「保存全部设置」后才会生效。
          </p>
          <div className="modal-actions">
            <button className="secondary" onClick={() => setDeleteLesson(false)}>
              取消
            </button>
            <button
              className="primary"
              onClick={() =>
                switchEditor((next) => {
                  const other = getLessons(next, subject).filter((l) => l.id !== lesson.id);
                  if (!other.length) return;
                  const progress = structuredClone(next.progress);
                  if (progress[next.term][subject] === lesson.id)
                    progress[next.term][subject] = other[0].id;
                  setDraft({
                    ...next,
                    confirmed: false,
                    progress,
                    lessons: next.lessons.filter((l) => l.id !== lesson.id),
                  });
                  setLessonId(other[0].id);
                  setDeleteLesson(false);
                })
              }
            >
              确认删除课时
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
