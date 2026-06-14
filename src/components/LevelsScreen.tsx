import { useState, useEffect } from "react";
import { ArrowLeft, Lock, CheckCircle, Star, Zap, Brain, Flame, Timer } from "lucide-react";
import { playClick } from "@/lib/sounds";
import { TOTAL_LEVELS, TIER_LEVELS, getCurrentMonthYear, getLevelConfig } from "@/lib/levels";
import { TIMER_OPTIONS } from "@/lib/game";

const LEVEL_TIMER_KEY = "mathmatch_level_timer";
type LevelTimer = "auto" | number;

export function getLevelTimerOverride(): LevelTimer {
  try {
    const v = localStorage.getItem(LEVEL_TIMER_KEY);
    if (!v || v === "auto") return "auto";
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? n : "auto";
  } catch { return "auto"; }
}
import type { Difficulty } from "@/lib/game";

interface Props {
  difficulty: Difficulty;
  onBack: () => void;
  onPlayLevel: (level: number) => void;
}

const LEVEL_PROGRESS_KEY = "mathmatch_level_progress";

function getCompletedLevels(difficulty: Difficulty, monthYear: string): Set<number> {
  try {
    const data = JSON.parse(localStorage.getItem(LEVEL_PROGRESS_KEY) || "{}");
    const key = `${difficulty}_${monthYear}`;
    return new Set(data[key] || []);
  } catch {
    return new Set();
  }
}

const diffLabel: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };
const diffIcon: Record<Difficulty, typeof Zap> = { easy: Zap, medium: Brain, hard: Flame };
const diffColor: Record<Difficulty, string> = {
  easy: "text-easy",
  medium: "text-medium",
  hard: "text-hard",
};

export default function LevelsScreen({ difficulty, onBack, onPlayLevel }: Props) {
  const monthYear = getCurrentMonthYear();
  const [completedLevels, setCompletedLevels] = useState<Set<number>>(() => getCompletedLevels(difficulty, monthYear));
  const [levelTimer, setLevelTimer] = useState<LevelTimer>(() => getLevelTimerOverride());
  const Icon = diffIcon[difficulty];

  const setTimerOverride = (v: LevelTimer) => {
    setLevelTimer(v);
    try { localStorage.setItem(LEVEL_TIMER_KEY, String(v)); } catch {}
  };

  const isUnlocked = (level: number) => {
    if (level === 1) return true;
    if (level === TIER_LEVELS + 1) return completedLevels.has(TIER_LEVELS);
    return completedLevels.has(level - 1);
  };

  const tier1Levels = Array.from({ length: TIER_LEVELS }, (_, i) => i + 1);
  const tier2Levels = Array.from({ length: TOTAL_LEVELS - TIER_LEVELS }, (_, i) => i + TIER_LEVELS + 1);
  const tier2Unlocked = completedLevels.has(TIER_LEVELS);

  const renderLevel = (level: number) => {
    const completed = completedLevels.has(level);
    const unlocked = isUnlocked(level);
    const config = getLevelConfig(difficulty, level);
    return (
      <button
        key={level}
        onClick={() => { if (!unlocked) return; playClick(); onPlayLevel(level); }}
        disabled={!unlocked}
        className={`relative aspect-square rounded-xl flex flex-col items-center justify-center text-sm font-display font-bold transition-all duration-200 ${
          completed
            ? "bg-primary text-primary-foreground shadow-lg"
            : unlocked
            ? "game-card hover:scale-105 hover:shadow-md cursor-pointer"
            : "bg-muted/50 text-muted-foreground/40 cursor-not-allowed"
        }`}
        title={unlocked ? `Level ${level}: ${config.questionsCount}Q, ${config.timerDuration}s` : "Complete previous level to unlock"}
      >
        {completed ? (
          <CheckCircle className="w-5 h-5" />
        ) : unlocked ? (
          <span className="text-lg">{level}</span>
        ) : (
          <Lock className="w-4 h-4" />
        )}
        {unlocked && !completed && (
          <span className="text-[9px] opacity-60 mt-0.5">
            <Star className="w-2.5 h-2.5 inline" /> {config.coinsReward}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="flex flex-col h-screen px-4 py-6 max-w-md mx-auto overflow-hidden">
      <div className="flex items-center gap-3 mb-4 shrink-0">
        <button onClick={() => { playClick(); onBack(); }} className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <Icon className={`w-6 h-6 ${diffColor[difficulty]}`} />
        <h1 className="font-display font-bold text-xl">{diffLabel[difficulty]} Levels</h1>
      </div>

      <div className="game-card p-4 rounded-2xl mb-3 text-center shrink-0">
        <p className="text-sm text-muted-foreground">
          {new Date().toLocaleString("default", { month: "long", year: "numeric" })}
        </p>
        <p className="font-display font-bold text-lg mt-1">
          {completedLevels.size} / {TOTAL_LEVELS} completed
        </p>
        <div className="h-2 bg-secondary rounded-full overflow-hidden mt-2">
          <div
            className="h-full bg-primary rounded-full transition-all duration-500"
            style={{ width: `${(completedLevels.size / TOTAL_LEVELS) * 100}%` }}
          />
        </div>
      </div>

      <div className="game-card p-3 rounded-2xl mb-3 shrink-0">
        <div className="flex items-center gap-2 mb-2">
          <Timer className="w-4 h-4 text-primary" />
          <span className="text-xs font-display font-bold uppercase tracking-wider text-muted-foreground">Time per question</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => { playClick(); setTimerOverride("auto"); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold transition-colors ${
              levelTimer === "auto" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
            }`}
          >
            Auto
          </button>
          {TIMER_OPTIONS.map(n => (
            <button
              key={n}
              onClick={() => { playClick(); setTimerOverride(n); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold transition-colors ${
                levelTimer === n ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
              }`}
            >
              {n}s
            </button>
          ))}
        </div>
      </div>


      <div className="flex-1 overflow-y-auto">
        <div className="mb-2 flex items-center gap-2">
          <span className="text-xs font-display font-bold uppercase tracking-wider text-muted-foreground">Tier 1 · Two numbers</span>
          <div className="flex-1 h-px bg-border" />
        </div>
        <div className="grid grid-cols-5 gap-2 mb-6">
          {tier1Levels.map(renderLevel)}
        </div>

        <div className="mb-2 flex items-center gap-2">
          <span className={`text-xs font-display font-bold uppercase tracking-wider ${tier2Unlocked ? diffColor[difficulty] : "text-muted-foreground"}`}>
            Tier 2 · Three numbers {!tier2Unlocked && "🔒"}
          </span>
          <div className="flex-1 h-px bg-border" />
        </div>
        {!tier2Unlocked && (
          <p className="text-xs text-muted-foreground mb-2">
            Complete all {TIER_LEVELS} Tier 1 levels to unlock harder 3-number challenges with 2× coin rewards.
          </p>
        )}
        <div className="grid grid-cols-5 gap-2">
          {tier2Levels.map(renderLevel)}
        </div>
      </div>
    </div>
  );
}
