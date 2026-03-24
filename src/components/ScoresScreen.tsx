import { ArrowLeft, Trophy, Star } from "lucide-react";
import { getScores, type Difficulty } from "@/lib/game";
import { useState } from "react";

interface Props {
  onBack: () => void;
}

const tabs: { label: string; value: Difficulty | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Easy", value: "easy" },
  { label: "Medium", value: "medium" },
  { label: "Hard", value: "hard" },
];

const diffBadge: Record<Difficulty, string> = {
  easy: "bg-easy/20 text-easy",
  medium: "bg-medium/20 text-medium",
  hard: "bg-hard/20 text-hard",
};

export default function ScoresScreen({ onBack }: Props) {
  const [filter, setFilter] = useState<Difficulty | "all">("all");
  const scores = getScores().filter(s => filter === "all" || s.difficulty === filter);

  return (
    <div className="flex flex-col min-h-screen px-4 py-6 max-w-md mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={onBack} className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="font-display text-2xl font-bold flex items-center gap-2">
          <Trophy className="w-6 h-6 text-hard" /> Leaderboard
        </h2>
      </div>

      <div className="flex gap-2 mb-6 overflow-x-auto">
        {tabs.map(t => (
          <button
            key={t.value}
            onClick={() => setFilter(t.value)}
            className={`px-4 py-2 rounded-xl font-display text-sm font-semibold whitespace-nowrap transition-colors ${
              filter === t.value ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {scores.length === 0 ? (
        <div className="text-center text-muted-foreground mt-20 font-display">
          <Star className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No scores yet. Play a game!</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {scores.map((s, i) => (
            <div key={i} className="game-card flex items-center gap-3 px-4 py-3 rounded-xl animate-slide-up" style={{ animationDelay: `${i * 0.03}s` }}>
              <span className="font-display font-bold text-lg text-muted-foreground w-8">#{i + 1}</span>
              <div className="flex-1">
                <span className="font-display font-bold text-lg">{s.score}/{s.totalQuestions}</span>
                <span className={`ml-2 text-xs px-2 py-0.5 rounded-full font-semibold ${diffBadge[s.difficulty]}`}>
                  {s.difficulty}
                </span>
              </div>
              <span className="text-xs text-muted-foreground">{new Date(s.date).toLocaleDateString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
