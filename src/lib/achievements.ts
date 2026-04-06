const ACHIEVEMENTS_KEY = "mathmatch_achievements";
const STATS_KEY = "mathmatch_stats";

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: "skill" | "streak" | "dedication" | "mastery";
  requirement: number;
  statKey: keyof PlayerStats;
}

export interface PlayerStats {
  totalGamesPlayed: number;
  totalCorrectAnswers: number;
  totalPerfectRounds: number;
  highestStreak: number;
  easyGamesCompleted: number;
  mediumGamesCompleted: number;
  hardGamesCompleted: number;
  dailyChallengesCompleted: number;
  totalCoins: number;
}

export interface UnlockedAchievement {
  id: string;
  unlockedAt: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  // Skill
  { id: "first_win", name: "First Victory", description: "Complete your first game", icon: "🏆", category: "skill", requirement: 1, statKey: "totalGamesPlayed" },
  { id: "ten_games", name: "Getting Started", description: "Play 10 games", icon: "🎮", category: "skill", requirement: 10, statKey: "totalGamesPlayed" },
  { id: "fifty_games", name: "Dedicated Player", description: "Play 50 games", icon: "🎯", category: "skill", requirement: 50, statKey: "totalGamesPlayed" },
  { id: "hundred_correct", name: "Century", description: "Get 100 correct answers", icon: "💯", category: "skill", requirement: 100, statKey: "totalCorrectAnswers" },

  // Streak
  { id: "streak_5", name: "On Fire", description: "Get a 5-answer streak", icon: "🔥", category: "streak", requirement: 5, statKey: "highestStreak" },
  { id: "streak_10", name: "Unstoppable", description: "Get a 10-answer streak", icon: "⚡", category: "streak", requirement: 10, statKey: "highestStreak" },

  // Mastery
  { id: "perfect_1", name: "Perfect Round", description: "Get a perfect score", icon: "⭐", category: "mastery", requirement: 1, statKey: "totalPerfectRounds" },
  { id: "perfect_5", name: "Perfectionist", description: "Get 5 perfect scores", icon: "🌟", category: "mastery", requirement: 5, statKey: "totalPerfectRounds" },
  { id: "easy_master", name: "Easy Master", description: "Complete 10 easy games", icon: "🟢", category: "mastery", requirement: 10, statKey: "easyGamesCompleted" },
  { id: "medium_master", name: "Medium Master", description: "Complete 10 medium games", icon: "🟣", category: "mastery", requirement: 10, statKey: "mediumGamesCompleted" },
  { id: "hard_master", name: "Hard Master", description: "Complete 10 hard games", icon: "🟠", category: "mastery", requirement: 10, statKey: "hardGamesCompleted" },

  // Dedication
  { id: "daily_1", name: "Daily Warrior", description: "Complete 1 daily challenge", icon: "📅", category: "dedication", requirement: 1, statKey: "dailyChallengesCompleted" },
  { id: "daily_7", name: "Weekly Champion", description: "Complete 7 daily challenges", icon: "🗓️", category: "dedication", requirement: 7, statKey: "dailyChallengesCompleted" },
  { id: "rich", name: "Coin Collector", description: "Earn 500 coins", icon: "💰", category: "dedication", requirement: 500, statKey: "totalCoins" },
];

export function getStats(): PlayerStats {
  try {
    return {
      totalGamesPlayed: 0, totalCorrectAnswers: 0, totalPerfectRounds: 0,
      highestStreak: 0, easyGamesCompleted: 0, mediumGamesCompleted: 0,
      hardGamesCompleted: 0, dailyChallengesCompleted: 0, totalCoins: 0,
      ...JSON.parse(localStorage.getItem(STATS_KEY) || "{}"),
    };
  } catch {
    return {
      totalGamesPlayed: 0, totalCorrectAnswers: 0, totalPerfectRounds: 0,
      highestStreak: 0, easyGamesCompleted: 0, mediumGamesCompleted: 0,
      hardGamesCompleted: 0, dailyChallengesCompleted: 0, totalCoins: 0,
    };
  }
}

export function updateStats(patch: Partial<PlayerStats>): PlayerStats {
  const current = getStats();
  const updated = { ...current };
  for (const [key, value] of Object.entries(patch)) {
    const k = key as keyof PlayerStats;
    if (k === "highestStreak") {
      updated[k] = Math.max(updated[k], value as number);
    } else {
      updated[k] = (updated[k] || 0) + (value as number);
    }
  }
  localStorage.setItem(STATS_KEY, JSON.stringify(updated));
  return updated;
}

export function getUnlockedAchievements(): UnlockedAchievement[] {
  try {
    return JSON.parse(localStorage.getItem(ACHIEVEMENTS_KEY) || "[]");
  } catch {
    return [];
  }
}

export function checkNewAchievements(stats: PlayerStats): Achievement[] {
  const unlocked = getUnlockedAchievements();
  const unlockedIds = new Set(unlocked.map(u => u.id));
  const newlyUnlocked: Achievement[] = [];

  for (const ach of ACHIEVEMENTS) {
    if (!unlockedIds.has(ach.id) && stats[ach.statKey] >= ach.requirement) {
      newlyUnlocked.push(ach);
      unlocked.push({ id: ach.id, unlockedAt: new Date().toISOString() });
    }
  }

  if (newlyUnlocked.length > 0) {
    localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(unlocked));
  }

  return newlyUnlocked;
}

export function addCoins(amount: number): number {
  const stats = getStats();
  stats.totalCoins += amount;
  localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  // Sync to database via secure RPC
  syncCoinsToDb(amount);
  return stats.totalCoins;
}

async function syncCoinsToDb(amount: number): Promise<void> {
  try {
    const { supabase } = await import("@/integrations/supabase/client");
    await supabase.rpc("add_user_coins", { p_amount: amount });
  } catch (e) {
    console.error("Failed to sync coins to DB:", e);
  }
}

export function getCoins(): number {
  return getStats().totalCoins;
}

export function resetLocalStats(): void {
  localStorage.removeItem(STATS_KEY);
  localStorage.removeItem(ACHIEVEMENTS_KEY);
  localStorage.removeItem("mathmatch_scores");
  localStorage.removeItem("mathmatch_daily");
}
