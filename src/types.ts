export type Subject = 'chinese' | 'math' | 'english';
export type Grade = 1 | 2 | 3 | 4 | 5 | 6;
export type Term = '上册' | '下册';
export type Mode = 'sync' | 'review';
export type Skill =
  | 'characters'
  | 'sentences'
  | 'pinyin'
  | 'add'
  | 'subtract'
  | 'multiply'
  | 'divide'
  | 'money'
  | 'length'
  | 'clock'
  | 'classify'
  | 'shapeCount'
  | 'enumerate'
  | 'concept'
  | 'words'
  | 'dialogue';
export interface Word {
  text: string;
  clue: string;
  icon: string;
}
export interface Lesson {
  id: string;
  grade: Grade;
  subject: Subject;
  term: Term;
  unit: string;
  title: string;
  skills: Skill[];
  words: Word[];
  sentences: string[][];
}
export interface Attempt {
  id: string;
  grade: Grade;
  lessonId: string;
  subject: Subject;
  skill: Skill;
  at: number;
  retries: number;
  hinted: boolean;
  independent: boolean;
  stars: number;
}
export interface GradeProfile {
  textbookRevision?: string;
  term: Term;
  books: Record<Subject, string>;
  confirmed: boolean;
  lessons: Lesson[];
  progress: Record<Term, Record<Subject, string>>;
}
export interface LearningState extends GradeProfile {
  version: 1;
  grade: Grade;
  profiles: Partial<Record<Grade, GradeProfile>>;
  name: string;
  limitMinutes: number;
  attempts: Attempt[];
}
export interface HealthState {
  version: 1;
  usedMs: number;
  lastSeen: number;
  breakUntil: number;
  day: string;
  dailyMs: number;
}
export interface Question {
  id: string;
  grade: Grade;
  lessonId: string;
  subject: Subject;
  skill: Skill;
  kind: 'choice' | 'order' | 'shop' | 'divide';
  title: string;
  scene: string;
  prompt: string;
  hint: string;
  explanation: string;
  options: { value: string; label: string; icon?: string }[];
  answer: string;
  tiles?: string[];
  speech?: string;
  total?: number;
  groups?: number;
  unitPrice?: number;
  quantity?: number;
  paid?: number;
}
