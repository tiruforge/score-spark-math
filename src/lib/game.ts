export type Difficulty = "easy" | "medium" | "hard";

export interface Question {
  text: string;
  answer: number;
  options: number[];
}

export interface GameState {
  score: number;
  lives: number;
  currentQuestion: number;
  totalQuestions: number;
  difficulty: Difficulty;
}

export interface ScoreEntry {
  score: number;
  difficulty: Difficulty;
  date: string;
  totalQuestions: number;
}

// ---------- RNG helpers ----------
type RNG = () => number;

const defaultRng: RNG = Math.random;

function randR(rng: RNG, min: number, max: number) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pickR<T>(rng: RNG, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffleR<T>(rng: RNG, arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Mulberry32 — deterministic seeded RNG for daily challenge
export function seededRng(seed: number): RNG {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- Question generators ----------
function generateEasyQ(rng: RNG): Question {
  const isAdd = rng() > 0.5;
  if (isAdd) {
    let a = randR(rng, 1, 99);
    let b = randR(rng, 1, 99);
    while (a + b >= 200) { a = randR(rng, 1, 99); b = randR(rng, 1, 99); }
    return buildQ(rng, `${a} + ${b}`, a + b);
  }
  const a = randR(rng, 10, 99);
  const b = randR(rng, 1, a);
  return buildQ(rng, `${a} − ${b}`, a - b);
}

function generateMediumQ(rng: RNG): Question {
  const isMul = rng() > 0.5;
  if (isMul) {
    const a = randR(rng, 2, 15);
    const b = randR(rng, 2, 15);
    return buildQ(rng, `${a} × ${b}`, a * b);
  }
  const answer = randR(rng, 2, 20);
  const divisor = randR(rng, 2, 12);
  const dividend = answer * divisor;
  return buildQ(rng, `${dividend} ÷ ${divisor}`, answer);
}

function generateHardQ(rng: RNG): Question {
  // Brutal hard: large multi-step, powers, roots, mixed percent + arithmetic
  const kind = randR(rng, 0, 6);

  // 1) Big multiplication: 2-digit × 2-digit
  if (kind === 0) {
    const a = randR(rng, 12, 39);
    const b = randR(rng, 12, 29);
    return buildQ(rng, `${a} × ${b}`, a * b);
  }

  // 2) Power + add/sub: base^exp ± n
  if (kind === 1) {
    const base = randR(rng, 4, 13);
    const exp = randR(rng, 2, 3);
    const add = randR(rng, 17, 99);
    const sign = rng() > 0.5 ? 1 : -1;
    const val = Math.pow(base, exp) + sign * add;
    return buildQ(rng, `${base}^${exp} ${sign > 0 ? "+" : "−"} ${add}`, val);
  }

  // 3) Square root of perfect square (large)
  if (kind === 2) {
    const root = randR(rng, 11, 25);
    return buildQ(rng, `√${root * root}`, root);
  }

  // 4) Tricky percent of awkward number + add
  if (kind === 3) {
    const percent = pickR(rng, [12, 15, 18, 35, 45, 65, 85]);
    const num = pickR(rng, [40, 60, 80, 120, 140, 160, 180, 220, 240]);
    const add = randR(rng, 13, 87);
    const base = (percent * num) / 100;
    if (!Number.isInteger(base)) return generateHardQ(rng);
    return buildQ(rng, `${percent}% of ${num} + ${add}`, base + add);
  }

  // 5) Order of operations: a × b + c × d
  if (kind === 4) {
    const a = randR(rng, 6, 14);
    const b = randR(rng, 4, 12);
    const c = randR(rng, 6, 14);
    const d = randR(rng, 4, 12);
    return buildQ(rng, `${a} × ${b} + ${c} × ${d}`, a * b + c * d);
  }

  // 6) Large division with remainder-free quotient
  if (kind === 5) {
    const divisor = randR(rng, 11, 19);
    const quotient = randR(rng, 11, 29);
    return buildQ(rng, `${divisor * quotient} ÷ ${divisor}`, quotient);
  }

  // 7) Nested: (a + b) × c − d
  const a = randR(rng, 13, 39);
  const b = randR(rng, 13, 39);
  const c = randR(rng, 3, 9);
  const d = randR(rng, 11, 49);
  return buildQ(rng, `(${a} + ${b}) × ${c} − ${d}`, (a + b) * c - d);
}

function buildQ(rng: RNG, text: string, answer: number): Question {
  return { text, answer, options: generateOptions(rng, answer) };
}

function generateOptions(rng: RNG, correct: number): number[] {
  const opts = new Set<number>([correct]);
  const span = Math.max(6, Math.round(Math.abs(correct) * 0.12));
  let guard = 0;
  while (opts.size < 4 && guard++ < 100) {
    const offset = randR(rng, 1, span);
    const wrong = correct + (rng() > 0.5 ? offset : -offset);
    if (wrong !== correct && wrong >= 0) opts.add(wrong);
  }
  let fill = 1;
  while (opts.size < 4) {
    const candidate = correct + fill;
    if (!opts.has(candidate) && candidate >= 0) opts.add(candidate);
    fill++;
  }
  return shuffleR(rng, [...opts]);
}

export function generateQuestionWith(difficulty: Difficulty, rng: RNG): Question {
  switch (difficulty) {
    case "easy": return generateEasyQ(rng);
    case "medium": return generateMediumQ(rng);
    case "hard": return generateHardQ(rng);
  }
}

// ---------- Recent history (no-repeat in last 30) ----------
const HISTORY_LIMIT = 30;
let recentQuestions: string[] = [];

export function resetRecentHistory() {
  recentQuestions = [];
}

function pushHistory(text: string) {
  recentQuestions.push(text);
  if (recentQuestions.length > HISTORY_LIMIT) recentQuestions.shift();
}

export function generateQuestion(difficulty: Difficulty): Question {
  let q: Question;
  let attempts = 0;
  do {
    q = generateQuestionWith(difficulty, defaultRng);
    attempts++;
  } while (recentQuestions.includes(q.text) && attempts < 50);
  pushHistory(q.text);
  return q;
}

export const TIMER_OPTIONS = [5, 8, 10, 15, 20] as const;
export const DEFAULT_TIMER = 15;

export function getTimerDuration(_difficulty: Difficulty): number {
  return getSettings().timerSeconds;
}

const SCORES_KEY = "mathmatch_scores";
const SETTINGS_KEY = "mathmatch_settings";

export function saveScore(entry: ScoreEntry) {
  const scores = getScores();
  scores.push(entry);
  scores.sort((a, b) => b.score - a.score);
  localStorage.setItem(SCORES_KEY, JSON.stringify(scores.slice(0, 50)));
}

export function getScores(): ScoreEntry[] {
  try {
    return JSON.parse(localStorage.getItem(SCORES_KEY) || "[]");
  } catch { return []; }
}

export interface Settings {
  soundEnabled: boolean;
  questionsPerRound: number;
  timerSeconds: number;
}

export function getSettings(): Settings {
  try {
    return { soundEnabled: true, questionsPerRound: 10, timerSeconds: DEFAULT_TIMER, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") };
  } catch { return { soundEnabled: true, questionsPerRound: 10, timerSeconds: DEFAULT_TIMER }; }
}

export function saveSettings(s: Settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}
