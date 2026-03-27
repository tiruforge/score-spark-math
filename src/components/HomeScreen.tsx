import { Trophy, Settings, Zap, Brain, Flame, Calendar, Award, Coins, Users, Swords, Hash } from "lucide-react";
import type { Difficulty } from "@/lib/game";
import { playClick } from "@/lib/sounds";
import { getDailyChallengeState } from "@/lib/daily-challenge";
import { getCoins } from "@/lib/achievements";

interface Props {
  onStart: (d: Difficulty) => void;
  onScores: () => void;
  onSettings: () => void;
  onDailyChallenge: () => void;
  onAchievements: () => void;
  onFriends: () => void;
  onChallenges: () => void;
  userCode: string;
}

export default function HomeScreen({ onStart, onScores, onSettings, onDailyChallenge, onAchievements, onFriends, onChallenges, userCode }: Props) {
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

      {/* Daily Challenge Banner */}
      <button
        onClick={() => { playClick(); onDailyChallenge(); }}
        className="w-full max-w-xs game-card p-4 rounded-2xl flex items-center gap-3 hover:bg-secondary/50 transition-colors animate-slide-up"
        style={{ animationDelay: "0.1s" }}
      >
        <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
          <Calendar className="w-6 h-6 text-primary" />
        </div>
        <div className="text-left flex-1">
          <div className="font-display font-bold">Daily Challenge</div>
          <div className="text-sm text-muted-foreground">
            {dailyState.completed ? "✅ Completed today!" : "🎯 5 questions · Bonus coins"}
          </div>
        </div>
        {dailyState.streak > 0 && (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-easy/20 text-easy font-display font-bold text-xs">
            <Flame className="w-3 h-3" /> {dailyState.streak}
          </span>
        )}
      </button>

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
          className="flex-1 game-card p-3 rounded-2xl flex items-center gap-2 hover:bg-secondary/50 transition-colors"
        >
          <Swords className="w-5 h-5 text-hard" />
          <span className="font-display font-bold text-sm">Challenges</span>
        </button>
      </div>

      <div className="flex flex-col gap-3 w-full max-w-xs animate-slide-up" style={{ animationDelay: "0.2s" }}>
        <button onClick={() => start("easy")} className="btn-easy flex items-center gap-3 px-6 py-4 rounded-2xl text-xl transition-all duration-200">
          <Zap className="w-7 h-7" />
          <div className="text-left">
            <div>Easy</div>
            <div className="text-sm opacity-80 font-body font-normal">Add & Subtract</div>
          </div>
        </button>

        <button onClick={() => start("medium")} className="btn-medium flex items-center gap-3 px-6 py-4 rounded-2xl text-xl transition-all duration-200">
          <Brain className="w-7 h-7" />
          <div className="text-left">
            <div>Medium</div>
            <div className="text-sm opacity-80 font-body font-normal">Multiply & Divide</div>
          </div>
        </button>

        <button onClick={() => start("hard")} className="btn-hard flex items-center gap-3 px-6 py-4 rounded-2xl text-xl transition-all duration-200">
          <Flame className="w-7 h-7" />
          <div className="text-left">
            <div>Hard</div>
            <div className="text-sm opacity-80 font-body font-normal">Powers & Percentages</div>
          </div>
        </button>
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
