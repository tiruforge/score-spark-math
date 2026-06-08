import type { Difficulty } from "./game";

export interface LevelConfig {
  level: number;
  stage: number;
  questionsCount: number;
  timerDuration: number;
  numberRange: { min: number; max: number };
  coinsReward: number;
  operandsCount: number;
}

export function getCurrentMonthYear(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export const TOTAL_LEVELS = 40;
export const MAX_STAGES = 3;
export const MONTHLY_COMPLETION_BONUS: Record<Difficulty, number> = {
  easy: 100,
  medium: 200,
  hard: 300,
};

export function getStageOperandsCount(stage: number): number {
  // Stage 1: 2 numbers, Stage 2: 3 numbers, Stage 3: 4 numbers
  return Math.min(2 + (stage - 1), 4);
}

export function getLevelConfig(difficulty: Difficulty, level: number, stage: number = 1): LevelConfig {
  const bases: Record<Difficulty, { questions: number; timer: number; minNum: number; maxNum: number; coins: number }> = {
    easy: { questions: 5, timer: 15, minNum: 1, maxNum: 20, coins: 5 },
    medium: { questions: 5, timer: 20, minNum: 2, maxNum: 12, coins: 10 },
    hard: { questions: 5, timer: 30, minNum: 2, maxNum: 10, coins: 15 },
  };

  const b = bases[difficulty];
  const progress = (level - 1) / 39;

  const questionsCount = Math.round(b.questions + progress * 10);
  // Stage adds a small time bonus per extra operand to keep it fair
  const operandsCount = getStageOperandsCount(stage);
  const stageTimeBonus = (operandsCount - 2) * 3;
  const timerDuration = Math.max(5, Math.round(b.timer * (1 - progress * 0.6)) + stageTimeBonus);

  const rangeGrowth = Math.round(progress * b.maxNum * 2);
  const numberRange = { min: b.minNum, max: b.maxNum + rangeGrowth };

  // Stage multiplier on coins
  const stageMul = 1 + (stage - 1) * 0.5;
  const coinsReward = Math.round(b.coins * (1 + progress * 0.5) * stageMul);

  return { level, stage, questionsCount, timerDuration, numberRange, coinsReward, operandsCount };
}

// Storage helpers
const LEVEL_PROGRESS_KEY = "mathmatch_level_progress";

export function getProgressKey(difficulty: Difficulty, stage: number, monthYear: string) {
  const stageSuffix = stage > 1 ? `_s${stage}` : "";
  return `${difficulty}_${monthYear}${stageSuffix}`;
}

export function getCompletedLevels(difficulty: Difficulty, stage: number, monthYear: string): Set<number> {
  try {
    const data = JSON.parse(localStorage.getItem(LEVEL_PROGRESS_KEY) || "{}");
    return new Set(data[getProgressKey(difficulty, stage, monthYear)] || []);
  } catch {
    return new Set();
  }
}

export function isStageUnlocked(difficulty: Difficulty, stage: number, monthYear: string): boolean {
  if (stage <= 1) return true;
  const prev = getCompletedLevels(difficulty, stage - 1, monthYear);
  return prev.size >= TOTAL_LEVELS;
}

import { type Question } from "./game";

function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function generateOptions(correct: number): number[] {
  const opts = new Set<number>([correct]);
  let guard = 0;
  while (opts.size < 4 && guard++ < 100) {
    const offset = rand(1, Math.max(5, Math.abs(Math.floor(correct * 0.3))));
    const wrong = correct + (Math.random() > 0.5 ? offset : -offset);
    if (wrong !== correct && wrong >= 0) opts.add(wrong);
  }
  let fill = 1;
  while (opts.size < 4) {
    const c = correct + fill;
    if (!opts.has(c) && c >= 0) opts.add(c);
    fill++;
  }
  return shuffle([...opts]);
}

function makeQ(text: string, answer: number): Question {
  return { text, answer, options: generateOptions(answer) };
}

const HISTORY_LIMIT = 30;
let levelHistory: string[] = [];

export function resetLevelHistory() {
  levelHistory = [];
}

function multiOperandEasy(config: LevelConfig): Question {
  const { min, max } = config.numberRange;
  const n = config.operandsCount;
  // Mix of + and - keeping result non-negative
  const nums = Array.from({ length: n }, () => rand(min, max));
  const ops: ("+" | "-")[] = [];
  let answer = nums[0];
  let text = `${nums[0]}`;
  for (let i = 1; i < n; i++) {
    const allowMinus = answer - nums[i] >= 0;
    const op: "+" | "-" = allowMinus && Math.random() > 0.5 ? "-" : "+";
    ops.push(op);
    answer = op === "+" ? answer + nums[i] : answer - nums[i];
    text += ` ${op === "-" ? "−" : "+"} ${nums[i]}`;
  }
  return makeQ(text, answer);
}

function multiOperandMedium(config: LevelConfig): Question {
  const { min, max } = config.numberRange;
  const n = config.operandsCount;
  // Chain of multiplications, or mul + division that stays whole
  if (n === 2) {
    const isMul = Math.random() > 0.5;
    if (isMul) {
      const a = rand(min, max);
      const b = rand(min, max);
      return makeQ(`${a} × ${b}`, a * b);
    }
    const divisor = rand(2, 12);
    const ans = rand(2, 20);
    return makeQ(`${divisor * ans} ÷ ${divisor}`, ans);
  }
  // n >= 3: chain of multiplications with smaller numbers
  const smallMax = Math.min(max, 9);
  const nums = Array.from({ length: n }, () => rand(Math.max(2, min), smallMax));
  const answer = nums.reduce((a, b) => a * b, 1);
  return makeQ(nums.join(" × "), answer);
}

function multiOperandHard(config: LevelConfig): Question {
  const n = config.operandsCount;
  if (n === 2) {
    const isPower = Math.random() > 0.5;
    if (isPower) {
      const base = rand(2, 9);
      const exp = rand(2, 3);
      return makeQ(`${base}^${exp}`, Math.pow(base, exp));
    }
    const percent = [10, 20, 25, 50, 75][rand(0, 4)];
    const num = [20, 40, 60, 80, 100, 120, 150, 200][rand(0, 7)];
    return makeQ(`${percent}% of ${num}`, (percent * num) / 100);
  }
  // n >= 3: combine power/percent with an extra add or subtract
  const base = rand(2, 7);
  const exp = 2;
  const baseVal = Math.pow(base, exp);
  const extras = Array.from({ length: n - 1 }, () => rand(2, 20));
  let answer = baseVal;
  let text = `${base}^${exp}`;
  for (const e of extras) {
    const op: "+" | "-" = answer - e >= 0 && Math.random() > 0.5 ? "-" : "+";
    answer = op === "+" ? answer + e : answer - e;
    text += ` ${op === "-" ? "−" : "+"} ${e}`;
  }
  return makeQ(text, answer);
}

function genOnce(difficulty: Difficulty, config: LevelConfig): Question {
  if (difficulty === "easy") return multiOperandEasy(config);
  if (difficulty === "medium") return multiOperandMedium(config);
  return multiOperandHard(config);
}

export function generateLevelQuestion(difficulty: Difficulty, config: LevelConfig): Question {
  let q: Question;
  let attempts = 0;
  do {
    q = genOnce(difficulty, config);
    attempts++;
  } while (levelHistory.includes(q.text) && attempts < 50);
  levelHistory.push(q.text);
  if (levelHistory.length > HISTORY_LIMIT) levelHistory.shift();
  return q;
}
