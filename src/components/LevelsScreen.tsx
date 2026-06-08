import { useState } from "react";
import { ArrowLeft, Lock, CheckCircle, Star, Zap, Brain, Flame } from "lucide-react";
import { playClick } from "@/lib/sounds";
import { TOTAL_LEVELS, MAX_STAGES, getCurrentMonthYear, getLevelConfig, getCompletedLevels, isStageUnlocked } from "@/lib/levels";
import type { Difficulty } from "@/lib/game";

interface Props {
  difficulty: Difficulty;
  onBack: () => void;
  onPlayLevel: (level: number, stage: number) => void;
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
  const [stage, setStage] = useState<number>(1);
  const completedLevels = getCompletedLevels(difficulty, stage, monthYear);
  const stageUnlocked = isStageUnlocked(difficulty, stage, monthYear);
  const Icon = diffIcon[difficulty];

  const isUnlocked = (level: number) => {
    if (!stageUnlocked) return false;
    if (level === 1) return true;
    return completedLevels.has(level - 1);
  };

  const stageDescription = (s: number) => {
    if (s === 1) return "2 numbers";
    if (s === 2) return "3 numbers";
    return "4 numbers";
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

      {/* Stage tabs */}
      <div className="flex gap-2 mb-3">
        {Array.from({ length: MAX_STAGES }, (_, i) => i + 1).map((s) => {
          const unlocked = isStageUnlocked(difficulty, s, monthYear);
          const active = s === stage;
          return (
            <button
              key={s}
              disabled={!unlocked}
              onClick={() => { playClick(); setStage(s); }}
              className={`flex-1 py-2 rounded-xl font-display font-bold text-sm transition-all ${
                active
                  ? "bg-primary text-primary-foreground shadow-md"
                  : unlocked
                  ? "game-card hover:bg-secondary"
                  : "bg-muted/50 text-muted-foreground/40 cursor-not-allowed"
              }`}
              title={unlocked ? `Stage ${s} • ${stageDescription(s)}` : `Complete Stage ${s - 1} to unlock`}
            >
              {unlocked ? (
                <div className="flex flex-col items-center">
                  <span>Stage {s}</span>
                  <span className="text-[10px] opacity-75 font-body font-normal">{stageDescription(s)}</span>
                </div>
              ) : (
                <Lock className="w-4 h-4 mx-auto" />
              )}
            </button>
          );
        })}
      </div>

      <div className="game-card p-4 rounded-2xl mb-4 text-center">
        <p className="text-sm text-muted-foreground">
          {new Date().toLocaleString("default", { month: "long", year: "numeric" })} • Stage {stage}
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
        {!stageUnlocked && (
          <p className="text-xs text-muted-foreground mt-2">
            Complete all {TOTAL_LEVELS} levels in Stage {stage - 1} to unlock this stage.
          </p>
        )}
      </div>

      <div className="grid grid-cols-5 gap-2 flex-1 content-start">
        {Array.from({ length: TOTAL_LEVELS }, (_, i) => i + 1).map((level) => {
          const completed = completedLevels.has(level);
          const unlocked = isUnlocked(level);
          const config = getLevelConfig(difficulty, level, stage);

          return (
            <button
              key={level}
              onClick={() => {
                if (!unlocked) return;
                playClick();
                onPlayLevel(level, stage);
              }}
              disabled={!unlocked}
              className={`relative aspect-square rounded-xl flex flex-col items-center justify-center text-sm font-display font-bold transition-all duration-200 ${
                completed
                  ? "bg-primary text-primary-foreground shadow-lg"
                  : unlocked
                  ? "game-card hover:scale-105 hover:shadow-md cursor-pointer"
                  : "bg-muted/50 text-muted-foreground/40 cursor-not-allowed"
              }`}
              title={unlocked ? `Level ${level}: ${config.questionsCount}Q, ${config.timerDuration}s` : "Locked"}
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
