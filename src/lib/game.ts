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

function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateEasyQuestion(): Question {
  const isAdd = Math.random() > 0.5;
  const a = rand(1, 50);
  const b = rand(1, 50);
  if (isAdd) {
    return makeQuestion(`${a} + ${b}`, a + b);
  }
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  return makeQuestion(`${big} − ${small}`, big - small);
}

function generateMediumQuestion(): Question {
  const isMul = Math.random() > 0.5;
  if (isMul) {
    const a = rand(2, 12);
    const b = rand(2, 12);
    return makeQuestion(`${a} × ${b}`, a * b);
  }
  const b = rand(2, 12);
  const answer = rand(2, 12);
  const a = b * answer;
  return makeQuestion(`${a} ÷ ${b}`, answer);
}

function generateHardQuestion(): Question {
  const isPower = Math.random() > 0.5;
  if (isPower) {
    const base = rand(2, 10);
    const exp = rand(2, 3);
    return makeQuestion(`${base}^${exp}`, Math.pow(base, exp));
  }
  const percent = [10, 20, 25, 50, 75][rand(0, 4)];
  const num = rand(2, 20) * 10;
  return makeQuestion(`${percent}% of ${num}`, (percent / 100) * num);
}

function makeQuestion(text: string, answer: number): Question {
  const options = generateOptions(answer);
  return { text, answer, options };
}

function generateOptions(correct: number): number[] {
  const opts = new Set<number>([correct]);
  while (opts.size < 4) {
    const offset = rand(1, Math.max(5, Math.abs(Math.floor(correct * 0.3))));
    const wrong = correct + (Math.random() > 0.5 ? offset : -offset);
    if (wrong !== correct && wrong >= 0) opts.add(wrong);
  }
  return shuffle([...opts]);
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateQuestion(difficulty: Difficulty): Question {
  switch (difficulty) {
    case "easy": return generateEasyQuestion();
    case "medium": return generateMediumQuestion();
    case "hard": return generateHardQuestion();
  }
}

export function getTimerDuration(difficulty: Difficulty): number {
  switch (difficulty) {
    case "easy": return 15;
    case "medium": return 20;
    case "hard": return 30;
  }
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
}

export function getSettings(): Settings {
  try {
    return { soundEnabled: true, questionsPerRound: 10, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") };
  } catch { return { soundEnabled: true, questionsPerRound: 10 }; }
}

export function saveSettings(s: Settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}
