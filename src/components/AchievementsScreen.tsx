import { ArrowLeft, Lock, Coins } from "lucide-react";
import { ACHIEVEMENTS, getUnlockedAchievements, getStats, type Achievement } from "@/lib/achievements";
import { playClick } from "@/lib/sounds";
import { useState } from "react";

interface Props {
  onBack: () => void;
}

const categoryLabel: Record<Achievement["category"], string> = {
  skill: "Skill",
  streak: "Streak",
  dedication: "Dedication",
  mastery: "Mastery",
};

const categoryColors: Record<Achievement["category"], string> = {
  skill: "bg-primary/20 text-primary",
  streak: "bg-easy/20 text-easy",
  dedication: "bg-medium/20 text-medium",
  mastery: "bg-hard/20 text-hard",
};

type FilterType = "all" | Achievement["category"];

export default function AchievementsScreen({ onBack }: Props) {
  const [filter, setFilter] = useState<FilterType>("all");
  const unlocked = getUnlockedAchievements();
  const unlockedIds = new Set(unlocked.map(u => u.id));
  const stats = getStats();

  const tabs: { label: string; value: FilterType }[] = [
    { label: "All", value: "all" },
    { label: "Skill", value: "skill" },
    { label: "Streak", value: "streak" },
    { label: "Mastery", value: "mastery" },
    { label: "Dedication", value: "dedication" },
  ];

  const filtered = ACHIEVEMENTS.filter(a => filter === "all" || a.category === filter);
  const totalUnlocked = ACHIEVEMENTS.filter(a => unlockedIds.has(a.id)).length;

  return (
    <div className="flex flex-col min-h-screen px-4 py-6 max-w-md mx-auto">
      <div className="flex items-center gap-3 mb-4">
        <button onClick={onBack} className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="font-display text-2xl font-bold">Achievements</h2>
      </div>

      {/* Stats summary */}
      <div className="game-card p-4 mb-4 flex items-center justify-between animate-slide-up">
        <div className="text-center flex-1">
          <p className="font-display text-2xl font-bold">{totalUnlocked}/{ACHIEVEMENTS.length}</p>
          <p className="text-xs text-muted-foreground">Unlocked</p>
        </div>
        <div className="w-px h-10 bg-border" />
        <div className="text-center flex-1">
          <p className="font-display text-2xl font-bold">{stats.totalGamesPlayed}</p>
          <p className="text-xs text-muted-foreground">Games</p>
        </div>
        <div className="w-px h-10 bg-border" />
        <div className="text-center flex-1 flex flex-col items-center">
          <div className="flex items-center gap-1">
            <Coins className="w-4 h-4 text-hard" />
            <p className="font-display text-2xl font-bold">{stats.totalCoins}</p>
          </div>
          <p className="text-xs text-muted-foreground">Coins</p>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-4 overflow-x-auto">
        {tabs.map(t => (
          <button
            key={t.value}
            onClick={() => { playClick(); setFilter(t.value); }}
            className={`px-3 py-1.5 rounded-xl font-display text-sm font-semibold whitespace-nowrap transition-colors ${
              filter === t.value ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Achievement grid */}
      <div className="flex flex-col gap-2">
        {filtered.map((ach, i) => {
          const isUnlocked = unlockedIds.has(ach.id);
          const progress = Math.min(stats[ach.statKey] / ach.requirement, 1);

          return (
            <div
              key={ach.id}
              className={`game-card flex items-center gap-3 px-4 py-3 rounded-xl animate-slide-up transition-all ${
                isUnlocked ? "" : "opacity-60"
              }`}
              style={{ animationDelay: `${i * 0.03}s` }}
            >
              <div className="text-3xl w-10 h-10 flex items-center justify-center">
                {isUnlocked ? ach.icon : <Lock className="w-5 h-5 text-muted-foreground" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-sm truncate">{ach.name}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${categoryColors[ach.category]}`}>
                    {categoryLabel[ach.category]}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{ach.description}</p>
                {!isUnlocked && (
                  <div className="mt-1 h-1 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progress * 100}%` }} />
                  </div>
                )}
              </div>
              {isUnlocked && (
                <span className="text-xs text-success font-display font-bold">✓</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
