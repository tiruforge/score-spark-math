import { useState, useRef, useEffect } from "react";
import { Trophy, Settings, Zap, Brain, Flame, Calendar, Award, Coins, Layers } from "lucide-react";
import type { Difficulty } from "@/lib/game";
import { playClick, playCorrect } from "@/lib/sounds";
import { getDailyChallengeState } from "@/lib/daily-challenge";
import { getCoins } from "@/lib/achievements";

interface Props {
  onStart: (d: Difficulty) => void;
  onScores: () => void;
  onSettings: () => void;
  onDailyChallenge: () => void;
  onAchievements: () => void;
  onLevels: (d: Difficulty) => void;
}

export default function HomeScreen({ onStart, onScores, onSettings, onDailyChallenge, onAchievements, onLevels }: Props) {
  const start = (d: Difficulty) => {
    playClick();
    onStart(d);
  };

  const dailyState = getDailyChallengeState();
  const coins = getCoins();

  // ===== Bouncing ball picker =====
  const ballHomeRef = useRef<HTMLSpanElement>(null);
  const diffRefs = {
    easy: useRef<HTMLDivElement>(null),
    medium: useRef<HTMLDivElement>(null),
    hard: useRef<HTMLDivElement>(null),
  };
  const [ballPos, setBallPos] = useState<{ x: number; y: number } | null>(null);
  const [rolling, setRolling] = useState(false);
  const [highlight, setHighlight] = useState<Difficulty | null>(null);
  const [transition, setTransition] = useState("");

  // Keep ball anchored to title when idle
  useEffect(() => {
    if (rolling) return;
    const sync = () => {
      const el = ballHomeRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setBallPos({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    };
    sync();
    window.addEventListener("resize", sync);
    window.addEventListener("scroll", sync, true);
    return () => {
      window.removeEventListener("resize", sync);
      window.removeEventListener("scroll", sync, true);
    };
  }, [rolling]);

  const launchBall = () => {
    if (rolling) return;
    playClick();
    setRolling(true);

    const pick: Difficulty = (["easy", "medium", "hard"] as Difficulty[])[Math.floor(Math.random() * 3)];
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // 6 random bouncy waypoints
    const stops: { x: number; y: number; t: number }[] = [];
    for (let i = 0; i < 6; i++) {
      stops.push({
        x: 40 + Math.random() * (vw - 80),
        y: 80 + Math.random() * (vh - 200),
        t: 450,
      });
    }

    const runStop = (idx: number) => {
      if (idx >= stops.length) {
        // Final: land on chosen difficulty button
        const targetEl = diffRefs[pick].current;
        if (targetEl) {
          const r = targetEl.getBoundingClientRect();
          setTransition("transform 600ms cubic-bezier(.5,1.6,.4,1)");
          setBallPos({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
        }
        setTimeout(() => {
          setHighlight(pick);
          playCorrect();
          setTimeout(() => {
            setRolling(false);
            setHighlight(null);
            onStart(pick);
          }, 800);
        }, 650);
        return;
      }
      const s = stops[idx];
      setTransition(`transform ${s.t}ms cubic-bezier(.34,1.56,.64,1)`);
      setBallPos({ x: s.x, y: s.y });
      setTimeout(() => runStop(idx + 1), s.t);
    };
    runStop(0);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-10 gap-6">
      <div className="animate-bounce-in text-center">
        <h1 className="text-5xl font-display font-bold tracking-tight mb-2 relative inline-block">
          Math<span className="text-primary">Match</span>
          <span
            ref={ballHomeRef}
            className="absolute -top-3 -right-5 w-5 h-5 inline-block"
            aria-hidden="true"
          />
        </h1>
        <p className="text-muted-foreground text-lg">Test your math skills!</p>
        <div className="flex items-center justify-center gap-3 mt-2">
          <div className="flex items-center gap-1">
            <Coins className="w-4 h-4 text-hard" />
            <span className="font-display font-bold text-hard">{coins}</span>
          </div>
        </div>
        <button
          onClick={launchBall}
          disabled={rolling}
          className="mt-2 text-xs text-muted-foreground hover:text-primary transition-colors"
        >
          {rolling ? "Picking…" : "🎱 Tap the ball to let fate choose!"}
        </button>
      </div>

      {/* Daily Challenge */}
      <div className="w-full max-w-xs animate-slide-up" style={{ animationDelay: "0.15s" }}>
        <button
          onClick={() => { playClick(); onDailyChallenge(); }}
          className="w-full game-card p-3 rounded-2xl flex items-center gap-2 hover:bg-secondary/50 transition-colors"
        >
          <Calendar className="w-5 h-5 text-primary" />
          <span className="font-display font-bold text-sm">Daily Challenge</span>
          {dailyState.completed && (
            <span className="ml-auto text-xs text-success font-bold">✓ Done</span>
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
          const isHi = highlight === d;
          return (
            <div
              key={d}
              ref={diffRefs[d]}
              className={`${btnClass[d]} flex items-center gap-3 px-6 py-4 rounded-2xl text-xl transition-all duration-200 ${isHi ? "ring-4 ring-white scale-105 shadow-2xl" : ""}`}
            >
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

      {/* The bouncing ball (fixed overlay) */}
      {ballPos && (
        <button
          onClick={launchBall}
          disabled={rolling}
          aria-label="Random difficulty picker"
          className="fixed z-50 w-7 h-7 rounded-full pointer-events-auto cursor-pointer"
          style={{
            left: 0,
            top: 0,
            transform: `translate(${ballPos.x - 14}px, ${ballPos.y - 14}px) ${rolling ? "rotate(720deg)" : ""}`,
            transition: transition || "transform 200ms ease-out",
            background: "radial-gradient(circle at 30% 30%, #fff, hsl(var(--primary)) 60%, hsl(var(--primary)) 100%)",
            boxShadow: "0 6px 18px hsla(var(--primary)/0.5), inset -3px -4px 6px rgba(0,0,0,0.25)",
          }}
        />
      )}
    </div>
  );
}
