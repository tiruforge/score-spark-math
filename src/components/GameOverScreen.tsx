import { Trophy, Home, RotateCcw } from "lucide-react";
import type { Difficulty } from "@/lib/game";
import { playClick } from "@/lib/sounds";

interface Props {
  score: number;
  total: number;
  difficulty: Difficulty;
  onHome: () => void;
  onRetry: () => void;
}

export default function GameOverScreen({ score, total, difficulty, onHome, onRetry }: Props) {
  const pct = Math.round((score / total) * 100);
  const great = pct >= 80;
  const ok = pct >= 50;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-10 gap-6">
      <div className="animate-bounce-in">
        <Trophy className={`w-20 h-20 mx-auto mb-4 ${great ? "text-hard fill-hard" : ok ? "text-primary" : "text-muted-foreground"}`} />
      </div>

      <h2 className="font-display text-3xl font-bold animate-slide-up">
        {great ? "Amazing! 🎉" : ok ? "Good Job! 👍" : "Keep Trying! 💪"}
      </h2>

      <div className="game-card p-6 w-full max-w-xs text-center animate-slide-up" style={{ animationDelay: "0.15s" }}>
        <p className="text-5xl font-display font-bold mb-2">{score}/{total}</p>
        <p className="text-muted-foreground">{pct}% correct</p>
        <p className="text-sm text-muted-foreground mt-1 capitalize">{difficulty} mode</p>
      </div>

      <div className="flex gap-4 animate-slide-up" style={{ animationDelay: "0.3s" }}>
        <button onClick={() => { playClick(); onHome(); }} className="game-card flex items-center gap-2 px-6 py-3 rounded-xl hover:bg-secondary transition-colors font-display">
          <Home className="w-5 h-5" /> Home
        </button>
        <button onClick={() => { playClick(); onRetry(); }} className="bg-primary text-primary-foreground flex items-center gap-2 px-6 py-3 rounded-xl hover:bg-primary/90 transition-colors font-display font-bold">
          <RotateCcw className="w-5 h-5" /> Retry
        </button>
      </div>
    </div>
  );
}
