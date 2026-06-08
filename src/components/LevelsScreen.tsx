import { useState, useEffect } from "react";
import { ArrowLeft, Lock, CheckCircle, Star, Zap, Brain, Flame } from "lucide-react";
import { playClick } from "@/lib/sounds";
import { TOTAL_LEVELS, TIER_LEVELS, getCurrentMonthYear, getLevelConfig } from "@/lib/levels";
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
  const Icon = diffIcon[difficulty];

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
    <div className="flex flex-col min-h-screen px-4 py-6 max-w-md mx-auto">
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => { playClick(); onBack(); }} className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <Icon className={`w-6 h-6 ${diffColor[difficulty]}`} />
        <h1 className="font-display font-bold text-xl">{diffLabel[difficulty]} Levels</h1>
      </div>

      <div className="game-card p-4 rounded-2xl mb-4 text-center">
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

      <div className="grid grid-cols-5 gap-2 flex-1 content-start">
        {Array.from({ length: TOTAL_LEVELS }, (_, i) => i + 1).map((level) => {
          const completed = completedLevels.has(level);
          const unlocked = isUnlocked(level);
          const config = getLevelConfig(difficulty, level);

          return (
            <button
              key={level}
              onClick={() => {
                if (!unlocked) return;
                playClick();
                onPlayLevel(level);
              }}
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
        })}
      </div>
    </div>
  );
}
