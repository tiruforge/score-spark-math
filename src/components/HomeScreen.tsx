import { Trophy, Settings, Zap, Brain, Flame } from "lucide-react";
import type { Difficulty } from "@/lib/game";
import { playClick } from "@/lib/sounds";

interface Props {
  onStart: (d: Difficulty) => void;
  onScores: () => void;
  onSettings: () => void;
}

export default function HomeScreen({ onStart, onScores, onSettings }: Props) {
  const start = (d: Difficulty) => {
    playClick();
    onStart(d);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-10 gap-8">
      <div className="animate-bounce-in text-center">
        <h1 className="text-5xl font-display font-bold tracking-tight mb-2">
          Math<span className="text-primary">Match</span>
        </h1>
        <p className="text-muted-foreground text-lg">Test your math skills!</p>
      </div>

      <div className="flex flex-col gap-4 w-full max-w-xs animate-slide-up" style={{ animationDelay: "0.2s" }}>
        <button onClick={() => start("easy")} className="btn-easy flex items-center gap-3 px-6 py-5 rounded-2xl text-xl transition-all duration-200">
          <Zap className="w-7 h-7" />
          <div className="text-left">
            <div>Easy</div>
            <div className="text-sm opacity-80 font-body font-normal">Add & Subtract</div>
          </div>
        </button>

        <button onClick={() => start("medium")} className="btn-medium flex items-center gap-3 px-6 py-5 rounded-2xl text-xl transition-all duration-200">
          <Brain className="w-7 h-7" />
          <div className="text-left">
            <div>Medium</div>
            <div className="text-sm opacity-80 font-body font-normal">Multiply & Divide</div>
          </div>
        </button>

        <button onClick={() => start("hard")} className="btn-hard flex items-center gap-3 px-6 py-5 rounded-2xl text-xl transition-all duration-200">
          <Flame className="w-7 h-7" />
          <div className="text-left">
            <div>Hard</div>
            <div className="text-sm opacity-80 font-body font-normal">Powers & Percentages</div>
          </div>
        </button>
      </div>

      <div className="flex gap-4 animate-slide-up" style={{ animationDelay: "0.4s" }}>
        <button onClick={() => { playClick(); onScores(); }} className="game-card flex items-center gap-2 px-5 py-3 rounded-xl hover:bg-secondary transition-colors">
          <Trophy className="w-5 h-5 text-hard" />
          <span className="font-display">Scores</span>
        </button>
        <button onClick={() => { playClick(); onSettings(); }} className="game-card flex items-center gap-2 px-5 py-3 rounded-xl hover:bg-secondary transition-colors">
          <Settings className="w-5 h-5 text-muted-foreground" />
          <span className="font-display">Settings</span>
        </button>
      </div>
    </div>
  );
}
