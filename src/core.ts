import { createLearningState, GRADES, SKILLS, SUBJECTS } from './curriculum';
import type {
  Attempt,
  Grade,
  GradeProfile,
  HealthState,
  LearningState,
  Lesson,
  Mode,
  Question,
  Skill,
  Subject,
  Term,
} from './types';

export const REST_MS = 5 * 60 * 1000;
export const MAX_BACKUP_BYTES = 4 * 1024 * 1024;
const TERMS: Term[] = ['上册', '下册'];
const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
function need(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
const text = (v: unknown, max = 100): v is string =>
  typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const number = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

export function validateLearning(value: unknown): LearningState {
  need(isObject(value), '备份内容必须是一个对象。');
  need(value.version === 1, '不支持这个备份版本，请使用本应用导出的 v1 备份。');
  const grade = value.grade === undefined ? 2 : value.grade;
  need(GRADES.includes(grade as Grade), '年级只能选择一至六年级。');
  need(text(value.name, 20), '昵称需要 1～20 个字符。');
  need(TERMS.includes(value.term as Term), '学期必须是上册或下册。');
  need(
    [15, 20, 30].includes(value.limitMinutes as number),
    '连续学习时长只能是 15、20 或 30 分钟。',
  );
  need(typeof value.confirmed === 'boolean', '缺少教材确认状态。');
  need(
    value.textbookRevision === undefined || text(value.textbookRevision, 60),
    '教材数据版本不正确。',
  );
  need(
    isObject(value.books) &&
      SUBJECTS.every((s) => text((value.books as Record<string, unknown>)[s], 100)),
    '请填写三科教材名称。',
  );
  need(
    Array.isArray(value.lessons) && value.lessons.length > 0 && value.lessons.length <= 600,
    '课时目录需包含 1～600 个课时。',
  );
  const ids = new Set<string>();
  for (const l of value.lessons) {
    need(isObject(l) && text(l.id, 100) && !ids.has(l.id), '课时 ID 缺失或重复。');
    ids.add(l.id);
    need(l.grade === undefined || l.grade === grade, '课时所属年级与当前目录不一致。');
    need(
      SUBJECTS.includes(l.subject as Subject) && TERMS.includes(l.term as Term),
      '课时学科或学期不正确。',
    );
    need(text(l.title, 60) && text(l.unit, 40), '单元与课时名称不能为空或过长。');
    const allowed = SKILLS[l.subject as Subject];
    need(
      Array.isArray(l.skills) &&
        l.skills.length > 0 &&
        l.skills.every((s) => allowed.includes(s)) &&
        new Set(l.skills).size === l.skills.length,
      '课时知识点为空、重复或不属于该学科。',
    );
    need(Array.isArray(l.words) && l.words.length <= 100, '字词列表格式不正确。');
    const words = new Set<string>();
    for (const w of l.words) {
      need(
        isObject(w) &&
          text(w.text, 40) &&
          text(w.clue, 60) &&
          text(w.icon, 20) &&
          !words.has(w.text),
        '字词内容、读音/释义、图标不能为空，字词不能重复。',
      );
      words.add(w.text);
    }
    if (l.skills.includes('characters') || l.skills.includes('words'))
      need(l.words.length >= 2, '识字/听词课时至少需要两个不同的字词。');
    if (l.skills.includes('characters'))
      need(
        new Set(l.words.map((w) => w.clue)).size === l.words.length,
        '同一识字关卡请使用不同读音，避免多个正确选项。',
      );
    need(Array.isArray(l.sentences) && l.sentences.length <= 100, '句子列表格式不正确。');
    for (const s of l.sentences)
      need(
        Array.isArray(s) && s.length >= 2 && s.length <= 8 && s.every((v) => text(v, 40)),
        '每个句子需要 2～8 个非空词语片段。',
      );
    if (l.skills.includes('sentences'))
      need(l.sentences.length > 0, '句子排序课时至少需要一个句子。');
  }
  need(isObject(value.progress), '缺少学习进度。');
  for (const term of TERMS) {
    const p = value.progress[term];
    need(isObject(p), '缺少某个学期的学习进度。');
    for (const subject of SUBJECTS)
      need(
        value.lessons.some((l) => l.id === p[subject] && l.subject === subject && l.term === term),
        '学习进度必须指向该学科、该学期的有效课时。',
      );
  }
  need(
    Array.isArray(value.attempts) && value.attempts.length <= 5000,
    '学习记录格式错误或超过 5000 条。',
  );
  const attempts = new Set<string>();
  for (const a of value.attempts) {
    need(isObject(a) && text(a.id, 200) && !attempts.has(a.id), '学习记录 ID 缺失或重复。');
    attempts.add(a.id);
    need(
      a.grade === undefined || GRADES.includes(a.grade as Grade),
      '学习记录的年级必须为一至六年级。',
    );
    need(
      text(a.lessonId, 100) &&
        SUBJECTS.includes(a.subject as Subject) &&
        SKILLS[a.subject as Subject].includes(a.skill as Skill),
      '学习记录关联信息不正确。',
    );
    need(
      number(a.at) && number(a.retries, 0, 1000) && Number.isInteger(a.retries),
      '学习记录时间或重试次数不正确。',
    );
    need(
      typeof a.hinted === 'boolean' &&
        typeof a.independent === 'boolean' &&
        number(a.stars, 1, 3) &&
        Number.isInteger(a.stars),
      '学习记录成绩不正确。',
    );
    need(
      a.independent === (!a.hinted && a.retries === 0) &&
        a.stars === (a.independent ? 3 : a.retries === 0 ? 2 : 1),
      '学习记录独立完成与星星数不一致。',
    );
  }
  const profiles: Partial<Record<Grade, GradeProfile>> = {};
  if (value.profiles !== undefined) {
    need(isObject(value.profiles), '各年级档案格式不正确。');
    for (const [key, profile] of Object.entries(value.profiles)) {
      const g = Number(key) as Grade;
      need(
        String(g) === key && GRADES.includes(g) && g !== grade && isObject(profile),
        '年级档案重复或年级不合法。',
      );
      need(
        Object.keys(profile).every((k) =>
          ['term', 'books', 'confirmed', 'lessons', 'progress', 'textbookRevision'].includes(k),
        ),
        '年级档案包含未知字段。',
      );
      const normalized = validateLearning({
        version: 1,
        name: value.name,
        limitMinutes: value.limitMinutes,
        ...profile,
        grade: g,
        profiles: {},
        attempts: [],
      });
      profiles[g] = gradeProfile(normalized);
    }
  }
  // Missing grade fields belong to the original grade-two release, not the newly selected grade.
  return structuredClone({
    version: 1,
    textbookRevision: value.textbookRevision,
    grade,
    profiles,
    name: value.name.trim(),
    term: value.term,
    limitMinutes: value.limitMinutes,
    books: value.books,
    confirmed: value.confirmed,
    lessons: value.lessons.map((l) => ({ ...l, grade })),
    progress: value.progress,
    attempts: value.attempts.map((a) => ({ ...a, grade: a.grade ?? 2 })),
  }) as LearningState;
}

export function gradeProfile(state: LearningState): GradeProfile {
  return structuredClone({
    textbookRevision: state.textbookRevision,
    term: state.term,
    books: state.books,
    confirmed: state.confirmed,
    lessons: state.lessons,
    progress: state.progress,
  });
}
export function switchGrade(state: LearningState, grade: Grade): LearningState {
  if (!GRADES.includes(grade)) throw new Error('年级只能选择一至六年级。');
  if (state.grade === grade) return state;
  const target = state.profiles[grade] || gradeProfile(createLearningState(grade));
  const profiles = { ...state.profiles, [state.grade]: gradeProfile(state) };
  delete profiles[grade];
  return { ...state, ...structuredClone(target), grade, profiles };
}
export function currentAttempts(state: LearningState): Attempt[] {
  return state.attempts.filter((a) => a.grade === state.grade);
}

export function parseBackup(raw: string): LearningState {
  need(new TextEncoder().encode(raw).length <= MAX_BACKUP_BYTES, '备份超过 4 MB，无法导入。');
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error('无法读取 JSON 文件，请选择本应用导出的备份。');
  }
  return validateLearning(value);
}
export function getLessons(state: LearningState, subject: Subject): Lesson[] {
  return state.lessons.filter((l) => l.term === state.term && l.subject === subject);
}
export function getScope(state: LearningState, subject: Subject, mode: Mode): Lesson[] {
  const lessons = getLessons(state, subject);
  const index = lessons.findIndex((l) => l.id === state.progress[state.term][subject]);
  if (index < 0) throw new Error('学习进度无效，请在家长设置中重新选择。');
  return mode === 'sync' ? [lessons[index]] : lessons.slice(0, index + 1);
}
export function assess(question: Question, answer: string): boolean {
  return answer === question.answer;
}
export function appendAttempt(
  state: LearningState,
  question: Question,
  id: string,
  retries: number,
  hinted: boolean,
  at: number,
): LearningState {
  if (question.grade !== state.grade) throw new Error('题目不属于当前年级，请重新开始探险。');
  if (state.attempts.some((a) => a.id === id)) return state;
  const independent = retries === 0 && !hinted;
  const attempt: Attempt = {
    id,
    grade: question.grade,
    lessonId: question.lessonId,
    subject: question.subject,
    skill: question.skill,
    at,
    retries,
    hinted,
    independent,
    stars: independent ? 3 : retries === 0 ? 2 : 1,
  };
  return { ...state, attempts: [...state.attempts, attempt].slice(-5000) };
}
export function skillReport(state: LearningState) {
  return SUBJECTS.flatMap((subject) =>
    SKILLS[subject].map((skill) => {
      const samples = currentAttempts(state).filter(
        (a) => a.subject === subject && a.skill === skill,
      );
      const independent = samples.filter((a) => a.independent).length;
      return {
        subject,
        skill,
        total: samples.length,
        independent,
        rate: samples.length ? independent / samples.length : 0,
      };
    }),
  ).filter((r) => r.total > 0);
}
export function localDay(now: number): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function createHealth(now: number): HealthState {
  return { version: 1, usedMs: 0, lastSeen: now, breakUntil: 0, day: localDay(now), dailyMs: 0 };
}
export function validateHealth(value: unknown): HealthState {
  need(
    isObject(value) &&
      value.version === 1 &&
      number(value.usedMs) &&
      number(value.lastSeen) &&
      number(value.breakUntil) &&
      number(value.dailyMs) &&
      text(value.day, 20),
    '本地计时数据异常，请检查浏览器存储，勿直接覆盖原数据。',
  );
  return value as unknown as HealthState;
}
export function advanceHealth(
  previous: HealthState,
  now: number,
  active: boolean,
  limitMinutes: number,
): HealthState {
  // Never move time backwards. A rollback cannot shorten an existing rest.
  const clock = Math.max(now, previous.lastSeen);
  const day = localDay(clock);
  let h = { ...previous, day, dailyMs: day === previous.day ? previous.dailyMs : 0 };
  if (h.breakUntil > 0) return h;
  if (!active) return h;
  const gap = clock - previous.lastSeen;
  if (gap >= REST_MS) h = { ...h, usedMs: 0, lastSeen: clock };
  else {
    // A shared heartbeat is counted once even when two visible tabs tick together.
    const delta = Math.min(gap, 5000);
    h.usedMs += delta;
    h.dailyMs += delta;
    h.lastSeen = clock;
  }
  if (h.usedMs >= limitMinutes * 60000) h.breakUntil = clock + REST_MS;
  return h;
}
export function startRest(previous: HealthState, now: number): HealthState {
  if (previous.breakUntil > 0) return previous;
  const clock = Math.max(now, previous.lastSeen);
  return { ...previous, lastSeen: clock, breakUntil: clock + REST_MS };
}
export function finishRest(previous: HealthState, now: number): HealthState {
  if (!previous.breakUntil || now < previous.breakUntil || now < previous.lastSeen)
    throw new Error('休息还没有结束，请再等一会儿。');
  return {
    ...previous,
    usedMs: 0,
    lastSeen: now,
    breakUntil: 0,
    day: localDay(now),
    dailyMs: localDay(now) === previous.day ? previous.dailyMs : 0,
  };
}
export function clearLearningRecords(state: LearningState): LearningState {
  return { ...state, attempts: [] };
}
export const initialLearning = createLearningState;
