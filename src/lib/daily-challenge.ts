import { generateQuestionWith, seededRng, type Question, type Difficulty } from "./game";

const DAILY_KEY = "mathmatch_daily";

export interface DailyChallengeState {
  date: string;
  completed: boolean;
  score: number;
  total: number;
  bestScore: number;
  streak: number;
  lastCompletedDate: string | null;
}

function getTodayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function dateSeed(dateStr: string): number {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) || 1;
}

export function getDailyQuestions(): { questions: Question[]; difficulty: Difficulty[] } {
  const difficulties: Difficulty[] = ["easy", "easy", "medium", "medium", "hard"];
  const rng = seededRng(dateSeed(getTodayStr()));
  const used = new Set<string>();
  const questions: Question[] = difficulties.map(d => {
    let q: Question;
    let attempts = 0;
    do {
      q = generateQuestionWith(d, rng);
      attempts++;
    } while (used.has(q.text) && attempts < 50);
    used.add(q.text);
    return q;
  });
  return { questions, difficulty: difficulties };
}

export function getDailyChallengeState(): DailyChallengeState {
  const today = getTodayStr();
  try {
    const raw = JSON.parse(localStorage.getItem(DAILY_KEY) || "{}");
    if (raw.date === today) {
      return raw as DailyChallengeState;
    }
    // New day — check if yesterday was completed for streak
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);
    const streak = raw.lastCompletedDate === yesterdayStr ? (raw.streak || 0) : 0;

    return {
      date: today,
      completed: false,
      score: 0,
      total: 5,
      bestScore: raw.bestScore || 0,
      streak,
      lastCompletedDate: raw.lastCompletedDate || null,
    };
  } catch {
    return { date: today, completed: false, score: 0, total: 5, bestScore: 0, streak: 0, lastCompletedDate: null };
  }
}

export function completeDailyChallenge(score: number) {
  const today = getTodayStr();
  const prev = getDailyChallengeState();
  const newStreak = prev.streak + 1;
  const state: DailyChallengeState = {
    date: today,
    completed: true,
    score,
    total: 5,
    bestScore: Math.max(prev.bestScore, score),
    streak: newStreak,
    lastCompletedDate: today,
  };
  localStorage.setItem(DAILY_KEY, JSON.stringify(state));
  return state;
}

export function getTimeUntilNextChallenge(): { hours: number; minutes: number; seconds: number } {
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  const diff = tomorrow.getTime() - now.getTime();
  return {
    hours: Math.floor(diff / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

export function getDailyBonusCoins(score: number, streak: number): number {
  const base = score * 10;
  const streakBonus = Math.min(streak, 7) * 5;
  const perfectBonus = score === 5 ? 25 : 0;
  return base + streakBonus + perfectBonus;
}
