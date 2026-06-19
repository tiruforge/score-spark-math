import type { Difficulty } from "./game";

export interface LevelConfig {
  level: number;
  questionsCount: number;
  timerDuration: number;
  numberRange: { min: number; max: number };
  coinsReward: number;
}

export function getCurrentMonthYear(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export const TIER_LEVELS = 40;
export const TOTAL_LEVELS = 80; // Tier 1: 1-40 (two-number), Tier 2: 41-80 (three-number)
export const MONTHLY_COMPLETION_BONUS: Record<Difficulty, number> = {
  easy: 100,
  medium: 200,
  hard: 300,
};

export function isTier2(level: number): boolean {
  return level > TIER_LEVELS;
}

export function getLevelConfig(difficulty: Difficulty, level: number): LevelConfig {
  // Base values per difficulty
  const bases: Record<Difficulty, { questions: number; timer: number; minNum: number; maxNum: number; coins: number }> = {
    easy: { questions: 5, timer: 15, minNum: 1, maxNum: 20, coins: 5 },
    medium: { questions: 5, timer: 20, minNum: 2, maxNum: 12, coins: 10 },
    hard: { questions: 5, timer: 30, minNum: 2, maxNum: 10, coins: 15 },
  };

  const b = bases[difficulty];
  const tier2 = isTier2(level);

  // Progress within the current tier (0..1)
  const tierLevel = tier2 ? level - TIER_LEVELS : level;
  const progress = (tierLevel - 1) / (TIER_LEVELS - 1);

  // Questions: 5 → 15
  const questionsCount = Math.round(b.questions + progress * 10);

  // Timer: tier 2 gets +5s base (three numbers take longer to read), still shrinks
  const baseTimer = tier2 ? b.timer + 5 : b.timer;
  const timerDuration = Math.round(baseTimer * (1 - progress * 0.6));

  // Number range grows; tier 2 starts wider
  const rangeGrowth = Math.round(progress * b.maxNum * 2);
  const numberRange = {
    min: b.minNum,
    max: b.maxNum + rangeGrowth,
  };

  // Coins: tier 2 doubles the reward to honour the extra challenge
  const tierMultiplier = tier2 ? 2 : 1;
  const coinsReward = Math.round(b.coins * (1 + progress * 0.5) * tierMultiplier);

  return { level, questionsCount, timerDuration, numberRange, coinsReward };
}

// Generate a question with custom number ranges for levels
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
  while (opts.size < 4) {
    const offset = rand(1, Math.max(5, Math.abs(Math.floor(correct * 0.3))));
    const wrong = correct + (Math.random() > 0.5 ? offset : -offset);
    if (wrong !== correct && wrong >= 0) opts.add(wrong);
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

function genOnce(difficulty: Difficulty, config: LevelConfig): Question {
  const { min, max } = config.numberRange;
  const tier2 = isTier2(config.level);

  if (tier2) {
    // Three-number calculations
    if (difficulty === "easy") {
      const a = rand(min, max);
      const b = rand(min, max);
      const c = rand(min, max);
      const kind = rand(0, 2);
      if (kind === 0) return makeQ(`${a} + ${b} + ${c}`, a + b + c);
      if (kind === 1) {
        const big = a + b;
        return makeQ(`${big} − ${c}`, big - c);
      }
      return makeQ(`${a} + ${b} − ${Math.min(c, a + b)}`, a + b - Math.min(c, a + b));
    }

    if (difficulty === "medium") {
      const a = rand(2, Math.max(6, Math.floor(max / 2)));
      const b = rand(2, Math.max(6, Math.floor(max / 2)));
      const c = rand(min, max);
      const kind = rand(0, 2);
      if (kind === 0) return makeQ(`${a} × ${b} + ${c}`, a * b + c);
      if (kind === 1) return makeQ(`${a} × ${b} − ${c}`, a * b - c);
      // (a + b) × c
      const aa = rand(2, 9);
      const bb = rand(2, 9);
      const cc = rand(2, 6);
      return makeQ(`(${aa} + ${bb}) × ${cc}`, (aa + bb) * cc);
    }

    // Hard tier 2
    const kind = rand(0, 2);
    if (kind === 0) {
      const a = rand(2, 9);
      const b = rand(2, 9);
      const c = rand(2, 9);
      return makeQ(`${a} × ${b} × ${c}`, a * b * c);
    }
    if (kind === 1) {
      const base = rand(2, 6);
      const exp = rand(2, 3);
      const add = rand(min, max);
      return makeQ(`${base}^${exp} + ${add}`, Math.pow(base, exp) + add);
    }
    const percent = [10, 20, 25, 50][rand(0, 3)];
    const num = [40, 80, 100, 120, 200][rand(0, 4)];
    const add = rand(min, max);
    return makeQ(`${percent}% of ${num} + ${add}`, (percent * num) / 100 + add);
  }

  if (difficulty === "easy") {
    const isAdd = Math.random() > 0.5;
    const a = rand(min, max);
    const b = rand(min, max);
    if (isAdd) return makeQ(`${a} + ${b}`, a + b);
    const big = Math.max(a, b);
    const small = Math.min(a, b);
    return makeQ(`${big} − ${small}`, big - small);
  }

  if (difficulty === "medium") {
    const isMul = Math.random() > 0.5;
    if (isMul) {
      const a = rand(min, max);
      const b = rand(min, max);
      return makeQ(`${a} × ${b}`, a * b);
    }
    const b2 = rand(2, 12);
    const answer = rand(2, 20);
    return makeQ(`${b2 * answer} ÷ ${b2}`, answer);
  }

  // Hard (tier 1) — brutal
  const kind = rand(0, 4);
  if (kind === 0) {
    const a = rand(12, 39);
    const b = rand(12, 29);
    return makeQ(`${a} × ${b}`, a * b);
  }
  if (kind === 1) {
    const base = rand(4, 13);
    const exp = rand(2, 3);
    const add = rand(17, 99);
    return makeQ(`${base}^${exp} + ${add}`, Math.pow(base, exp) + add);
  }
  if (kind === 2) {
    const root = rand(11, 25);
    return makeQ(`√${root * root}`, root);
  }
  if (kind === 3) {
    const a = rand(6, 14);
    const b = rand(4, 12);
    const c = rand(6, 14);
    const d = rand(4, 12);
    return makeQ(`${a} × ${b} + ${c} × ${d}`, a * b + c * d);
  }
  const a = rand(13, 39);
  const b = rand(13, 39);
  const c = rand(3, 9);
  const d = rand(11, 49);
  return makeQ(`(${a} + ${b}) × ${c} − ${d}`, (a + b) * c - d);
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
