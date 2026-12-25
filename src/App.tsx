import { useCallback, useEffect, useRef, useState } from 'react';
import {
  appendAttempt,
  clearLearningRecords,
  finishRest,
  getLessons,
  getScope,
  localDay,
  MAX_BACKUP_BYTES,
  parseBackup,
  skillReport,
  startRest,
  advanceHealth,
  switchGrade,
  currentAttempts,
} from './core';
import {
  buildRound,
  createLearningState,
  SKILL_LABEL,
  SUBJECTS,
  SUBJECT_LABEL,
  GRADES,
  GRADE_LABEL,
} from './curriculum';
import { heartbeat, loadState, transact, updateHealth, updateLearning } from './db';
import type { Snapshot } from './db';
import { Game } from './Game';
import { Harbor, Icon, Ring, SubjectArt } from './Icons';
import { Modal } from './Modal';
import { Parent } from './Parent';
import { TextbookInfo } from './TextbookInfo';
import { useViewport } from './useViewport';
import type { Grade, HealthState, LearningState, Mode, Question, Subject } from './types';

type Page = 'home' | 'explore' | 'report' | 'parent';
const minutes = (ms: number) => Math.floor(ms / 60000);
const time = (ms: number) =>
  `${String(Math.floor(Math.max(0, ms) / 60000)).padStart(2, '0')}:${String(Math.floor(Math.max(0, ms) / 1000) % 60).padStart(2, '0')}`;
const NAV: { id: Page; title: string; icon: string }[] = [
  { id: 'home', title: '我的小岛', icon: 'home' },
  { id: 'explore', title: '课程探险', icon: 'compass' },
  { id: 'report', title: '我的成长', icon: 'chart' },
  { id: 'parent', title: '家长设置', icon: 'settings' },
];

export default function App() {
  useViewport();
  const [learning, setLearning] = useState<LearningState | null>(null),
    [health, setHealth] = useState<HealthState | null>(null);
  const [page, setPage] = useState<Page>('home'),
    [subject, setSubject] = useState<Subject>('chinese'),
    [mode, setMode] = useState<Mode>('sync');
  const [round, setRound] = useState<{ id: string; questions: Question[] } | null>(null),
    [complete, setComplete] = useState<number | null>(null);
  const [storageError, setStorageError] = useState(''),
    [toast, setToast] = useState(''),
    [clock, setClock] = useState(Date.now());
  const [confirm, setConfirm] = useState<'clear' | 'exit' | 'reset' | null>(null),
    [incoming, setIncoming] = useState<LearningState | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const selectedGrade = useRef<Grade | null>(null);
  const channel = useRef<BroadcastChannel | null>(null),
    ticking = useRef(false);
  const apply = useCallback((snap: Snapshot) => {
    if (selectedGrade.current !== null && selectedGrade.current !== snap.learning.grade) {
      setRound(null);
      setComplete(null);
    }
    selectedGrade.current = snap.learning.grade;
    setLearning((prev) =>
      prev && JSON.stringify(prev) === JSON.stringify(snap.learning) ? prev : snap.learning,
    );
    setHealth(snap.health);
    setStorageError('');
  }, []);
  const fail = useCallback(
    (e: unknown) => setStorageError(e instanceof Error ? e.message : '本地数据读写失败，请重试。'),
    [],
  );
  const reload = useCallback(async () => {
    try {
      apply(await loadState());
    } catch (e) {
      fail(e);
    }
  }, [apply, fail]);
  useEffect(() => {
    void reload();
  }, [reload]);
  useEffect(() => {
    if (!('BroadcastChannel' in window)) return;
    const c = new BroadcastChannel('qingdao-island-updates');
    channel.current = c;
    c.onmessage = () => void reload();
    return () => {
      c.close();
      channel.current = null;
    };
  }, [reload]);
  useEffect(() => {
    if (!learning) return;
    const tick = async () => {
      setClock(Date.now());
      if (ticking.current) return;
      ticking.current = true;
      try {
        apply(await heartbeat(Date.now(), document.visibilityState === 'visible'));
      } catch (e) {
        fail(e);
      } finally {
        ticking.current = false;
      }
    };
    const interval = window.setInterval(() => void tick(), 1000);
    document.addEventListener('visibilitychange', tick);
    void tick();
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [!!learning, apply, fail]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(''), 5000);
    return () => clearTimeout(id);
  }, [toast]);
  const save = async (fn: (state: LearningState) => LearningState) => {
    const snap = await updateLearning(fn);
    apply(snap);
    channel.current?.postMessage('changed');
    return snap.learning;
  };
  const start = async (s: Subject, selectedMode = mode, focusSkill?: Question['skill']) => {
    if (actionBusy || storageError) return;
    setActionBusy(true);
    try {
      const snap = await heartbeat(Date.now(), true);
      apply(snap);
      if (snap.health.breakUntil) return;
      let scope = getScope(snap.learning, s, selectedMode);
      if (focusSkill)
        scope = scope
          .filter((l) => l.skills.includes(focusSkill))
          .map((l) => ({ ...l, skills: [focusSkill] }));
      const questions = buildRound(scope);
      setSubject(s);
      setRound({ id: crypto.randomUUID(), questions });
      setComplete(null);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionBusy(false);
    }
  };
  const record = async (q: Question, retries: number, hinted: boolean) => {
    if (!round) throw new Error('本轮已结束。');
    const id = `${round.id}:${q.id}`;
    const snap = await transact((s) => {
      if (s.learning.grade !== q.grade) throw new Error('年级已在其他页面切换，请重新开始探险。');
      const h = advanceHealth(s.health, Date.now(), true, s.learning.limitMinutes);
      if (h.breakUntil) return { ...s, health: h };
      return { health: h, learning: appendAttempt(s.learning, q, id, retries, hinted, Date.now()) };
    });
    apply(snap);
    channel.current?.postMessage('changed');
    if (snap.health.breakUntil) throw new Error('到休息时间啦，休息结束后再完成这一题。');
    return snap.learning.attempts.find((a) => a.id === id)!.stars;
  };
  const exportBackup = (state = learning) => {
    if (!state) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }),
    );
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `青岛知识岛-学习备份-${localDay(Date.now())}.json`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setToast('已发起备份下载，请在浏览器下载列表中确认文件。');
  };
  const prepareImport = async (file: File) => {
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error('备份超过 4 MB，无法导入。');
      setIncoming(parseBackup(await file.text()));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const rest = async () => {
    try {
      apply(await updateHealth((h) => startRest(h, Date.now())));
      window.speechSynthesis?.cancel();
    } catch (e) {
      fail(e);
    }
  };
  const resume = async () => {
    try {
      apply(await updateHealth((h) => finishRest(h, Date.now())));
      setToast('休息完成，准备好再继续吧。');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const navigate = (p: Page) => {
    if (round) {
      setToast('请先完成或结束本轮，再切换页面。');
      return;
    }
    setPage(p);
    setComplete(null);
    window.scrollTo({ top: 0 });
  };
  if (!learning || !health)
    return (
      <div className="boot">
        <Icon name="leaf" size={44} />
        <h1>青岛知识岛</h1>
        <p>{storageError || '正在打开你的本地小岛…'}</p>
        {storageError && (
          <button className="primary" onClick={() => void reload()}>
            重新读取本地数据
          </button>
        )}
        <p className="field-note">请使用普通浏览窗口，并允许此站点保存数据。</p>
      </div>
    );
  const attempts = currentAttempts(learning);
  const totalStars = attempts.reduce((n, a) => n + a.stars, 0);
  const todayTasks = attempts.filter((a) => localDay(a.at) === localDay(clock)).length;
  const changeGrade = async (grade: Grade) => {
    if (round || actionBusy) return;
    setActionBusy(true);
    try {
      await save((prev) => switchGrade(prev, grade));
      setComplete(null);
      setToast(`已切换到${GRADE_LABEL[grade]}，原年级的教材与进度已保留。`);
    } catch (e) {
      fail(e);
    } finally {
      setActionBusy(false);
    }
  };
  const current = getLessons(learning, subject).find(
    (l) => l.id === learning.progress[learning.term][subject],
  )!;
  const reports = skillReport(learning),
    restRemaining = Math.max(0, health.breakUntil - Math.max(clock, health.lastSeen));
  const restLocked = health.breakUntil > 0;
  const progressChange = (s: Subject, id: string) =>
    void save((prev) => ({
      ...prev,
      progress: { ...prev.progress, [prev.term]: { ...prev.progress[prev.term], [s]: id } },
    }))
      .then(() => setToast('学习进度已保存。'))
      .catch(fail);

  const subjectCards = (
    <div className="subject-grid">
      {SUBJECTS.map((s) => {
        const lesson = getLessons(learning, s).find(
          (l) => l.id === learning.progress[learning.term][s],
        )!;
        const count = attempts.filter((a) => a.subject === s).length;
        return (
          <article key={s} className={`subject-card ${s}`}>
            <SubjectArt subject={s} />
            <div className="subject-body">
              <div className="subject-title">
                <h3>{SUBJECT_LABEL[s]}探险</h3>
                <span>
                  {s === 'chinese' ? '字里有世界' : s === 'math' ? '生活有答案' : '听见新朋友'}
                </span>
              </div>
              <p className="lesson-line">{lesson.title}</p>
              <p className="card-caption">教材：{learning.books[s]}</p>
              <p className="card-caption">{lesson.skills.map((k) => SKILL_LABEL[k]).join(' · ')}</p>
              <div className="subject-footer">
                <span>{count ? `已完成 ${count} 个任务` : '准备好出发了吗？'}</span>
                <button
                  aria-label={`开始${SUBJECT_LABEL[s]}探险`}
                  onClick={() => void start(s, 'sync')}
                  disabled={actionBusy || !!storageError}
                >
                  出发
                  <Icon name="arrow" size={18} />
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            navigate('home');
          }}
        >
          <span className="brand-symbol">
            <Icon name="leaf" size={27} />
          </span>
          <span>
            青岛知识岛<small>快乐学一点，每天进步一点</small>
          </span>
        </a>
        <div className="nav-caption">我的探险手册</div>
        <nav aria-label="主导航">
          {NAV.map((n) => (
            <button
              key={n.id}
              className={page === n.id && !round ? 'active' : ''}
              onClick={() => navigate(n.id)}
            >
              <Icon name={n.icon} />
              <span>{n.title}</span>
              {n.id === 'home' && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="side-rest">
            <span className="rest-leaf">🌿</span>
            <strong>眼睛也需要小假期</strong>
            <p>
              学一会儿，看看远处。
              <br />
              休息好了再出发。
            </p>
            <button onClick={() => void rest()}>
              现在休息 <Icon name="arrow" size={16} />
            </button>
          </div>
          <span className="local-note">
            <span /> 数据仅保存在本机
          </span>
          <small className="version">知识岛 v1.4.1 · 一至六年级</small>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <span className="breadcrumb">
            我的学习空间 <span>/</span>{' '}
            {round ? '探险进行中' : NAV.find((n) => n.id === page)?.title}
          </span>
          <div className="top-actions">
            <label className="grade-picker">
              <span className="sr-only">当前年级</span>
              <select
                aria-label="当前年级"
                value={learning.grade}
                disabled={!!round || actionBusy || !!storageError}
                onChange={(e) => void changeGrade(Number(e.target.value) as Grade)}
              >
                {GRADES.map((g) => (
                  <option value={g} key={g}>
                    {GRADE_LABEL[g]}
                  </option>
                ))}
              </select>
            </label>
            <label className="term-picker">
              <span className="sr-only">当前学期</span>
              <select
                value={learning.term}
                disabled={!!round || actionBusy}
                onChange={(e) => {
                  const term = e.currentTarget.value as LearningState['term'];
                  void save((p) => ({ ...p, term })).catch(fail);
                }}
              >
                <option>上册</option>
                <option>下册</option>
              </select>
            </label>
            <span className="avatar" aria-hidden="true">
              🐣
            </span>
            <span className="user-name">{learning.name}</span>
          </div>
        </header>
        <main id="main-content">
          {storageError && (
            <div className="storage-alert" role="alert">
              <span>{storageError} 游戏暂时暂停，请先恢复本地保存。</span>
              <button onClick={() => void reload()}>重试</button>
              <button onClick={() => exportBackup()}>导出当前备份</button>
            </div>
          )}
          {round ? (
            <Game
              questions={round.questions}
              onRecord={record}
              onExit={() => setConfirm('exit')}
              onComplete={(stars) => {
                setComplete(stars);
                setRound(null);
              }}
            />
          ) : complete !== null ? (
            <section className="completion panel">
              <span className="completion-emoji">🏝️</span>
              <p className="eyebrow">一段小探险，一份新收获</p>
              <h1>太棒了，完成本轮探险！</h1>
              <p>认真思考、勇敢重试，都值得一颗星星。</p>
              <div className="earned-stars">
                <Icon name="star" size={34} /> + {complete}
              </div>
              <p>5 个任务已保存到本地，可以去「我的成长」看看。</p>
              <div className="completion-actions">
                <button className="secondary" onClick={() => navigate('report')}>
                  看看我的成长
                </button>
                <button className="primary" onClick={() => navigate('home')}>
                  回到小岛
                  <Icon name="home" />
                </button>
                <button className="text-button" onClick={() => void rest()}>
                  先休息一会儿
                </button>
              </div>
            </section>
          ) : page === 'home' ? (
            <>
              <div className="welcome-line">
                <div>
                  <p className="eyebrow">HELLO, LITTLE EXPLORER</p>
                  <h1>{learning.name}，今天也要快乐学习呀！</h1>
                  <p>带上好奇心，一起发现知识里的小惊喜。</p>
                </div>
                <span className="date-label">
                  <Icon name="sun" size={18} />
                  {new Date(clock).toLocaleDateString('zh-CN', {
                    month: 'long',
                    day: 'numeric',
                    weekday: 'long',
                  })}
                </span>
              </div>
              <section className="hero">
                <div className="hero-copy">
                  <span className="hero-tag">
                    {GRADE_LABEL[learning.grade]} · {learning.term}学习之旅
                  </span>
                  <h2>
                    每一份好奇，
                    <br />
                    都能点亮一座小岛。
                  </h2>
                  <p>
                    听一听、想一想、动动小手，
                    <br />
                    把课本里的知识变成今天的冒险。
                  </p>
                  <button className="primary" onClick={() => navigate('explore')}>
                    开始今日探险
                    <Icon name="arrow" />
                  </button>
                </div>
                <Harbor />
              </section>
              <div className="stats-grid">
                <div className="stat">
                  <span className="stat-icon green">
                    <Icon name="clock" />
                  </span>
                  <div>
                    <span>今日学习</span>
                    <strong>
                      {minutes(health.dailyMs)}
                      <small> 分钟</small>
                    </strong>
                  </div>
                  <span className="stat-side">慢慢来，就很好</span>
                </div>
                <div className="stat">
                  <span className="stat-icon orange">
                    <Icon name="check" />
                  </span>
                  <div>
                    <span>今日完成</span>
                    <strong>
                      {todayTasks}
                      <small> 个任务</small>
                    </strong>
                  </div>
                  <span className="stat-side">每一步都算数</span>
                </div>
                <div className="stat">
                  <span className="stat-icon gold">
                    <Icon name="star" />
                  </span>
                  <div>
                    <span>我的星星</span>
                    <strong>
                      {totalStars}
                      <small> 颗</small>
                    </strong>
                  </div>
                  <span className="stat-side">认真努力的收获</span>
                </div>
              </div>
              <div className="section-heading">
                <div>
                  <h2>选择你的探险小岛</h2>
                  <p>跟着课堂进度，今天也学一点新知识。</p>
                </div>
                <button className="text-button" onClick={() => navigate('explore')}>
                  查看全部课程
                  <Icon name="arrow" size={17} />
                </button>
              </div>
              {subjectCards}
              <TextbookInfo state={learning} />
              <div className="home-bottom">
                <section className="panel journey-card">
                  <div className="section-heading">
                    <h2>一轮探险，五个小任务</h2>
                    <span className="pill">约 5～10 分钟</span>
                  </div>
                  <div className="journey-steps">
                    {['听懂任务', '动手尝试', '想想为什么', '换题练一练', '收获星星'].map(
                      (label, i) => (
                        <div key={label}>
                          <span>{i + 1}</span>
                          <strong>{label}</strong>
                        </div>
                      ),
                    )}
                  </div>
                  <p>答错也没关系，海鸥会给你提示。完成之后记得休息一下。</p>
                </section>
                <section className="panel curriculum-note">
                  <Icon name="book" size={28} />
                  <h3>{learning.confirmed ? '教材目录已由家长核对' : '先让家长核对课本哦'}</h3>
                  <p>
                    {learning.confirmed
                      ? '按家长确认的课时与知识点练习。学校进度变化时，可随时调整。'
                      : '当前已填入公开教材目录，请在家长设置中对照孩子实际课本确认版本与进度。'}
                  </p>
                  <button className="text-button" onClick={() => navigate('parent')}>
                    设置教材与进度
                    <Icon name="arrow" size={16} />
                  </button>
                </section>
              </div>
            </>
          ) : page === 'explore' ? (
            <section className="explore-page">
              <div className="page-heading">
                <div>
                  <p className="eyebrow">LET'S EXPLORE</p>
                  <h1>选一座小岛，开始探险</h1>
                  <p>每一轮 5 个小任务。按自己的速度，边玩边学。</p>
                </div>
                <span className={`pill ${learning.confirmed ? 'verified' : 'sample'}`}>
                  {learning.confirmed
                    ? '家长已核对目录'
                    : '已填教材目录 · 待家长核对'}
                </span>
              </div>
              <TextbookInfo state={learning} subject={subject} />
              <div className="explore-controls">
                <div className="subject-tabs" role="group" aria-label="选择学科">
                  {SUBJECTS.map((s) => (
                    <button
                      className={subject === s ? 'active' : ''}
                      aria-pressed={subject === s}
                      key={s}
                      onClick={() => setSubject(s)}
                    >
                      {SUBJECT_LABEL[s]}小岛
                    </button>
                  ))}
                </div>
                <div className="mode-switch" role="group" aria-label="练习模式">
                  <button
                    aria-pressed={mode === 'sync'}
                    className={mode === 'sync' ? 'active' : ''}
                    onClick={() => setMode('sync')}
                  >
                    同步练习
                  </button>
                  <button
                    aria-pressed={mode === 'review'}
                    className={mode === 'review' ? 'active' : ''}
                    onClick={() => setMode('review')}
                  >
                    已学复习
                  </button>
                </div>
              </div>
              <section className={`explore-intro ${subject}`}>
                <SubjectArt subject={subject} />
                <div>
                  <p className="eyebrow">
                    {SUBJECT_LABEL[subject]} · {mode === 'sync' ? '当前课时' : '已学范围'}
                  </p>
                  <h2>{current.title}</h2>
                  <p>{learning.books[subject]}</p>
                  <label>
                    老师目前教到
                    <select
                      aria-label={`${SUBJECT_LABEL[subject]}当前课时`}
                      value={current.id}
                      onChange={(e) => progressChange(subject, e.target.value)}
                    >
                      {getLessons(learning, subject).map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.unit} · {l.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="field-note">
                    {mode === 'sync'
                      ? '本轮只练当前课时的知识点。'
                      : '本轮复习从第一课到当前课时的知识点。'}
                  </p>
                </div>
                <button
                  className="primary"
                  disabled={actionBusy || !!storageError}
                  onClick={() => void start(subject)}
                >
                  {actionBusy ? '准备中…' : '开始本轮探险'}
                  <Icon name="arrow" />
                </button>
              </section>
              <div className="section-heading">
                <h2>我的课时路线</h2>
                <span className="field-note">更改目录请前往家长设置</span>
              </div>
              <div className="lesson-route">
                {getLessons(learning, subject).map((l, i, all) => {
                  const learned = i <= all.findIndex((v) => v.id === current.id);
                  const tasks = attempts.filter((a) => a.lessonId === l.id).length;
                  return (
                    <article
                      key={l.id}
                      className={`route-lesson ${l.id === current.id ? 'current' : ''} ${!learned ? 'future' : ''}`}
                    >
                      <span className="route-number">{i + 1}</span>
                      <div>
                        <span className="card-caption">{l.unit}</span>
                        <h3>{l.title}</h3>
                        <p>{l.skills.map((k) => SKILL_LABEL[k]).join(' · ')}</p>
                      </div>
                      <span className="route-status">
                        {l.id === current.id
                          ? '正在学习'
                          : learned
                            ? tasks
                              ? `完成 ${tasks} 题`
                              : '已学 · 可复习'
                            : '尚未学到'}
                      </span>
                      {learned && (
                        <button
                          className="text-button"
                          onClick={() => progressChange(subject, l.id)}
                          disabled={l.id === current.id}
                        >
                          设为当前课
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          ) : page === 'report' ? (
            <section className="report-page">
              <div className="page-heading">
                <div>
                  <p className="eyebrow">GROW A LITTLE EVERY DAY</p>
                  <h1>每一点进步，都值得被看见</h1>
                  <p>看看你收获的知识与星星，再给需要帮助的知识点一次机会。</p>
                </div>
                <button className="secondary" onClick={() => exportBackup()}>
                  <Icon name="download" />
                  导出备份
                </button>
              </div>
              <div className="report-stats">
                <section className="panel">
                  <Icon name="star" size={30} />
                  <strong>{totalStars}</strong>
                  <span>收获的星星</span>
                </section>
                <section className="panel">
                  <Icon name="check" size={30} />
                  <strong>{attempts.length}</strong>
                  <span>完成的小任务</span>
                </section>
                <section className="panel">
                  <Icon name="leaf" size={30} />
                  <strong>{attempts.filter((a) => a.independent).length}</strong>
                  <span>首次独立答对</span>
                </section>
              </div>
              <section className="panel">
                <h2>知识点练习记录</h2>
                <p className="field-note">
                  独立答对指第一次作答正确且未用提示。样本少时，仅表示本次表现。
                </p>
                {reports.length ? (
                  <div className="skill-report">
                    {reports.map((r) => (
                      <div key={r.skill} className="skill-row">
                        <div>
                          <strong>{SKILL_LABEL[r.skill]}</strong>
                          <span>
                            {SUBJECT_LABEL[r.subject]} · 练习 {r.total} 次
                          </span>
                        </div>
                        <div className="skill-bar">
                          <span style={{ width: `${r.rate * 100}%` }} />
                        </div>
                        <span>{Math.round(r.rate * 100)}% 独立答对</span>
                        <button
                          className="text-button"
                          onClick={() => void start(r.subject, 'review', r.skill)}
                          disabled={actionBusy}
                        >
                          再练一练
                          <Icon name="arrow" size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <span>🌱</span>
                    <h3>第一颗知识种子，等你来种</h3>
                    <p>完成一个探险任务，成长记录就会出现在这里。</p>
                    <button className="primary" onClick={() => navigate('explore')}>
                      去探险
                      <Icon name="arrow" />
                    </button>
                  </div>
                )}
              </section>
              <section className="panel badges-panel">
                <h2>我的成长徽章</h2>
                <div className="badge-grid">
                  {[
                    { n: 5, icon: '🌱', title: '好奇的种子' },
                    { n: 20, icon: '⛵', title: '勇敢的水手' },
                    { n: 50, icon: '🏝️', title: '知识岛守护者' },
                  ].map((b) => (
                    <div
                      className={`badge-item ${attempts.length >= b.n ? 'unlocked' : ''}`}
                      key={b.n}
                    >
                      <span>{b.icon}</span>
                      <strong>{b.title}</strong>
                      <small>{attempts.length >= b.n ? '已点亮' : `完成 ${b.n} 个任务点亮`}</small>
                    </div>
                  ))}
                </div>
              </section>
              {attempts.length > 0 && (
                <section className="panel">
                  <h2>最近的探险足迹</h2>
                  <div className="recent-records">
                    {attempts
                      .slice(-8)
                      .reverse()
                      .map((a) => (
                        <div key={a.id}>
                          <span className={`record-dot ${a.subject}`} />
                          <strong>{SKILL_LABEL[a.skill]}</strong>
                          <span>
                            {a.independent
                              ? '首次独立答对'
                              : a.hinted
                                ? '借助提示完成'
                                : '重试后完成'}
                          </span>
                          <span className="gold">{'★'.repeat(a.stars)}</span>
                          <time>{new Date(a.at).toLocaleDateString('zh-CN')}</time>
                        </div>
                      ))}
                  </div>
                </section>
              )}
            </section>
          ) : (
            <Parent
              state={learning}
              onSave={(draft) =>
                save((prev) => {
                  if (draft.grade !== prev.grade)
                    throw new Error('年级已在其他页面切换，请按当前年级重新编辑。');
                  return { ...draft, profiles: prev.profiles, attempts: prev.attempts };
                })
              }
              onExport={() => exportBackup()}
              onImport={(file) => void prepareImport(file)}
              onClear={() => setConfirm('clear')}
              onReset={() => setConfirm('reset')}
            />
          )}
          <footer className="app-footer">
            <span>好奇一点，进步一点。</span>
            <span>
              <Icon name="shield" size={14} />
              无广告 · 无账号 · 数据保存在本地
            </span>
          </footer>
        </main>
        <div className="health-bar">
          <div>
            <Icon name="clock" size={18} />
            <span>
              本轮已使用 <strong>{time(health.usedMs)}</strong> / {learning.limitMinutes} 分钟
            </span>
            <span className="health-track">
              <span
                style={{
                  width: `${Math.min(100, (health.usedMs / (learning.limitMinutes * 60000)) * 100)}%`,
                }}
              />
            </span>
          </div>
          <button onClick={() => void rest()}>
            休息一下 <Icon name="leaf" size={16} />
          </button>
        </div>
      </div>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      {confirm && (
        <Modal
          title={
            confirm === 'exit'
              ? '结束这轮探险吗？'
              : confirm === 'reset'
                ? '重置全部学习数据？'
                : '清除所有学习记录？'
          }
          onCancel={() => setConfirm(null)}
        >
          <p>
            {confirm === 'exit'
              ? '已完成任务的成绩已保存。未完成的任务下次会重新开始。'
              : confirm === 'reset'
                ? '昵称、教材目录、学习进度、设置与答题记录将恢复为内置教材目录与初始设置。防沉迷计时会保留，建议先导出备份。'
                : '星星、成长徽章和答题记录将清空。教材设置、学习进度和防沉迷计时会保留，建议先导出备份。'}
          </p>
          <div className="modal-actions">
            <button className="secondary" onClick={() => setConfirm(null)}>
              取消
            </button>
            {confirm !== 'exit' && (
              <button className="secondary" onClick={() => exportBackup()}>
                先导出备份
              </button>
            )}
            <button
              className="primary"
              disabled={actionBusy}
              onClick={async () => {
                if (confirm === 'exit') {
                  setRound(null);
                  setConfirm(null);
                  return;
                }
                setActionBusy(true);
                try {
                  await save(
                    confirm === 'reset' ? () => createLearningState() : clearLearningRecords,
                  );
                  setConfirm(null);
                  setToast(
                    confirm === 'reset'
                      ? '学习数据已重置，防沉迷计时已保留。'
                      : '学习记录已清除，教材进度与计时已保留。',
                  );
                } catch (e) {
                  fail(e);
                } finally {
                  setActionBusy(false);
                }
              }}
            >
              确认{confirm === 'exit' ? '结束' : confirm === 'reset' ? '重置' : '清除'}
            </button>
          </div>
        </Modal>
      )}
      {incoming && (
        <Modal title="确认导入学习备份？" onCancel={() => setIncoming(null)}>
          <p>
            备份中的昵称为「{incoming.name}」，包含 {incoming.attempts.length}{' '}
            条记录。导入将覆盖当前学习数据，防沉迷计时保持不变。
          </p>
          <p>确认后会先发起当前数据的备份下载，请保留下载文件。</p>
          <div className="modal-actions">
            <button className="secondary" onClick={() => setIncoming(null)}>
              取消
            </button>
            <button
              className="primary"
              disabled={actionBusy}
              onClick={async () => {
                setActionBusy(true);
                try {
                  exportBackup();
                  await save(() => incoming);
                  setIncoming(null);
                  setToast('备份已导入，防沉迷计时未改变。');
                } catch (e) {
                  fail(e);
                } finally {
                  setActionBusy(false);
                }
              }}
            >
              备份当前数据并导入
            </button>
          </div>
        </Modal>
      )}
      {restLocked && (
        <Modal title="让眼睛放个小假吧" locked>
          <span className="rest-illustration" aria-hidden="true">
            🌿
          </span>
          <p>
            {restRemaining > 0
              ? '学习很认真，休息也很重要。游戏已暂停，先离开屏幕 5 分钟。'
              : '休息完成啦！准备好了再继续。'}
          </p>
          <Ring value={(restRemaining / 300000) * 100}>
            <strong aria-live="off">{time(restRemaining)}</strong>
            <span>{restRemaining > 0 ? '休息倒计时' : '休息完成'}</span>
          </Ring>
          <div className="rest-tips">
            <span>👀 看看远处</span>
            <span>💧 喝一杯水</span>
            <span>🙆 伸个懒腰</span>
          </div>
          <p className="field-note">刷新或关闭页面不会取消休息，返回后仍会检查倒计时。</p>
          <button
            className="primary"
            disabled={restRemaining > 0 || !!storageError}
            onClick={() => void resume()}
          >
            {restRemaining > 0 ? '休息结束后才能继续' : '休息好了，继续探险'}
            <Icon name="arrow" />
          </button>
        </Modal>
      )}
    </div>
  );
}
