import { useState, useEffect } from "react";
import { Trophy, Settings, Zap, Brain, Flame, Calendar, Award, Coins, Users, Swords, Hash, Layers } from "lucide-react";
import type { Difficulty } from "@/lib/game";
import { playClick } from "@/lib/sounds";
import { getDailyChallengeState } from "@/lib/daily-challenge";
import { getCoins } from "@/lib/achievements";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

interface Props {
  onStart: (d: Difficulty) => void;
  onScores: () => void;
  onSettings: () => void;
  onDailyChallenge: () => void;
  onAchievements: () => void;
  onFriends: () => void;
  onChallenges: () => void;
  onLevels: (d: Difficulty) => void;
  userCode: string;
}

export default function HomeScreen({ onStart, onScores, onSettings, onDailyChallenge, onAchievements, onFriends, onChallenges, onLevels, userCode }: Props) {
  const { user } = useAuth();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchCount = async () => {
      const { count } = await supabase
        .from("challenges")
        .select("*", { count: "exact", head: true })
        .eq("opponent_id", user.id)
        .in("status", ["pending", "in_progress"]);
      setPendingCount(count || 0);
    };
    fetchCount();
    const interval = setInterval(fetchCount, 5000);
    return () => clearInterval(interval);
  }, [user]);

  const start = (d: Difficulty) => {
    playClick();
    onStart(d);
  };

  const dailyState = getDailyChallengeState();
  const coins = getCoins();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-10 gap-6">
      <div className="animate-bounce-in text-center">
        <h1 className="text-5xl font-display font-bold tracking-tight mb-2">
          Math<span className="text-primary">Match</span>
        </h1>
        <p className="text-muted-foreground text-lg">Test your math skills!</p>
        <div className="flex items-center justify-center gap-3 mt-2">
          <div className="flex items-center gap-1">
            <Coins className="w-4 h-4 text-hard" />
            <span className="font-display font-bold text-hard">{coins}</span>
          </div>
          {userCode && (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10">
              <Hash className="w-3 h-3 text-primary" />
              <span className="font-display text-xs font-bold text-primary">{userCode}</span>
            </div>
          )}
        </div>
      </div>

      {/* Friends & Challenges Buttons */}
      <div className="flex gap-3 w-full max-w-xs animate-slide-up" style={{ animationDelay: "0.15s" }}>
        <button
          onClick={() => { playClick(); onFriends(); }}
          className="flex-1 game-card p-3 rounded-2xl flex items-center gap-2 hover:bg-secondary/50 transition-colors"
        >
          <Users className="w-5 h-5 text-primary" />
          <span className="font-display font-bold text-sm">Friends</span>
        </button>
        <button
          onClick={() => { playClick(); onChallenges(); }}
          className="flex-1 game-card p-3 rounded-2xl flex items-center gap-2 hover:bg-secondary/50 transition-colors relative"
        >
          <Swords className="w-5 h-5 text-hard" />
          <span className="font-display font-bold text-sm">Challenges</span>
          {pendingCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-xs flex items-center justify-center font-bold animate-bounce-in">
              {pendingCount}
            </span>
          )}
        </button>
      </div>

      <div className="flex flex-col gap-3 w-full max-w-xs animate-slide-up" style={{ animationDelay: "0.2s" }}>
        {(["easy", "medium", "hard"] as Difficulty[]).map((d) => {
          const icons = { easy: Zap, medium: Brain, hard: Flame };
          const labels = { easy: "Easy", medium: "Medium", hard: "Hard" };
          const subs = { easy: "Add & Subtract", medium: "Multiply & Divide", hard: "Powers & Percentages" };
          const btnClass: Record<Difficulty, string> = { easy: "btn-easy", medium: "btn-medium", hard: "btn-hard" };
          const DIcon = icons[d];
          return (
            <div key={d} className={`${btnClass[d]} flex items-center gap-3 px-6 py-4 rounded-2xl text-xl transition-all duration-200`}>
              <DIcon className="w-7 h-7" />
              <div className="text-left flex-1">
                <div>{labels[d]}</div>
                <div className="text-sm opacity-80 font-body font-normal">{subs[d]}</div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => start(d)}
                  className="bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-xl text-sm font-display font-bold transition-colors"
                >
                  Play
                </button>
                <button
                  onClick={() => { playClick(); onLevels(d); }}
                  className="bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-xl text-sm font-display font-bold transition-colors flex items-center gap-1"
                >
                  <Layers className="w-3.5 h-3.5" />
                  Levels
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-3 flex-wrap justify-center animate-slide-up" style={{ animationDelay: "0.4s" }}>
        <button onClick={() => { playClick(); onScores(); }} className="game-card flex items-center gap-2 px-4 py-2.5 rounded-xl hover:bg-secondary transition-colors">
          <Trophy className="w-5 h-5 text-hard" />
          <span className="font-display text-sm">Scores</span>
        </button>
        <button onClick={() => { playClick(); onAchievements(); }} className="game-card flex items-center gap-2 px-4 py-2.5 rounded-xl hover:bg-secondary transition-colors">
          <Award className="w-5 h-5 text-medium" />
          <span className="font-display text-sm">Badges</span>
        </button>
        <button onClick={() => { playClick(); onSettings(); }} className="game-card flex items-center gap-2 px-4 py-2.5 rounded-xl hover:bg-secondary transition-colors">
          <Settings className="w-5 h-5 text-muted-foreground" />
          <span className="font-display text-sm">Settings</span>
        </button>
      </div>
    </div>
  );
}
