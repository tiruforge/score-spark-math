import { useState, useEffect } from "react";
import { ArrowLeft, Lock, CheckCircle, Star, Gift, Zap, Brain, Flame } from "lucide-react";
import { playClick } from "@/lib/sounds";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { TOTAL_LEVELS, getCurrentMonthYear, MONTHLY_COMPLETION_BONUS, getLevelConfig } from "@/lib/levels";
import type { Difficulty } from "@/lib/game";
import { addCoins } from "@/lib/achievements";

interface Props {
  difficulty: Difficulty;
  onBack: () => void;
  onPlayLevel: (level: number) => void;
}

const diffLabel: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };
const diffIcon: Record<Difficulty, typeof Zap> = { easy: Zap, medium: Brain, hard: Flame };
const diffColor: Record<Difficulty, string> = {
  easy: "text-easy",
  medium: "text-medium",
  hard: "text-hard",
};

export default function LevelsScreen({ difficulty, onBack, onPlayLevel }: Props) {
  const { user } = useAuth();
  const [completedLevels, setCompletedLevels] = useState<Set<number>>(new Set());
  const [rewardClaimed, setRewardClaimed] = useState(false);
  const [loading, setLoading] = useState(true);
  const monthYear = getCurrentMonthYear();
  const Icon = diffIcon[difficulty];

  useEffect(() => {
    if (!user) return;
    const fetchProgress = async () => {
      const { data } = await supabase
        .from("level_progress")
        .select("level_number")
        .eq("user_id", user.id)
        .eq("difficulty", difficulty)
        .eq("month_year", monthYear);

      if (data) {
        setCompletedLevels(new Set(data.map((d: { level_number: number }) => d.level_number)));
      }

      const { data: rewardData } = await supabase
        .from("monthly_rewards")
        .select("id")
        .eq("user_id", user.id)
        .eq("difficulty", difficulty)
        .eq("month_year", monthYear)
        .maybeSingle();

      setRewardClaimed(!!rewardData);
      setLoading(false);
    };
    fetchProgress();
  }, [user, difficulty, monthYear]);

  const allCompleted = completedLevels.size >= TOTAL_LEVELS;

  const claimReward = async () => {
    if (!user || rewardClaimed || !allCompleted) return;
    const bonus = MONTHLY_COMPLETION_BONUS[difficulty];
    await supabase.from("monthly_rewards").insert({
      user_id: user.id,
      difficulty,
      month_year: monthYear,
      reward_coins: bonus,
    });
    addCoins(bonus);
    setRewardClaimed(true);
    playClick();
  };

  const isUnlocked = (level: number) => {
    if (level === 1) return true;
    return completedLevels.has(level - 1);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Loading levels...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen px-4 py-6 max-w-md mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => { playClick(); onBack(); }} className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <Icon className={`w-6 h-6 ${diffColor[difficulty]}`} />
        <h1 className="font-display font-bold text-xl">{diffLabel[difficulty]} Levels</h1>
      </div>

      {/* Month & Progress */}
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

      {/* Completion Reward */}
      {allCompleted && !rewardClaimed && (
        <button
          onClick={claimReward}
          className="game-card p-4 rounded-2xl mb-4 flex items-center gap-3 border-2 border-primary animate-bounce-in"
        >
          <Gift className="w-8 h-8 text-primary" />
          <div className="text-left">
            <p className="font-display font-bold">All Levels Complete! 🎉</p>
            <p className="text-sm text-muted-foreground">
              Claim {MONTHLY_COMPLETION_BONUS[difficulty]} bonus coins!
            </p>
          </div>
        </button>
      )}
      {allCompleted && rewardClaimed && (
        <div className="game-card p-3 rounded-2xl mb-4 text-center text-muted-foreground text-sm">
          ✅ Monthly bonus claimed! Come back next month for new levels.
        </div>
      )}

      {/* Levels Grid */}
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
