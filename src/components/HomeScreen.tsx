import { useState, useRef, useEffect } from "react";
import { Trophy, Settings, Zap, Brain, Flame, Calendar, Award, Coins, Layers } from "lucide-react";
import type { Difficulty } from "@/lib/game";
import { playClick, playCorrect } from "@/lib/sounds";
import { getDailyChallengeState } from "@/lib/daily-challenge";
import { getCoins } from "@/lib/achievements";
import SessionStats from "@/components/SessionStats";

interface Props {
  onStart: (d: Difficulty) => void;
  onScores: () => void;
  onSettings: () => void;
  onDailyChallenge: () => void;
  onAchievements: () => void;
  onLevels: (d: Difficulty) => void;
}

const BALL_SIZE = 40;

// White & blue soccer ball
function SoccerBall({ size = BALL_SIZE }: { size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} style={{ display: "block" }}>
      <defs>
        <radialGradient id="ballShade" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="70%" stopColor="#e9f1ff" />
          <stop offset="100%" stopColor="#9fb8d8" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="48" fill="url(#ballShade)" stroke="#1e3a8a" strokeWidth="2" />
      {/* central pentagon */}
      <polygon
        points="50,32 64,42 59,58 41,58 36,42"
        fill="#1e3a8a"
        stroke="#0b1f4f"
        strokeWidth="1.2"
      />
      {/* connecting seams */}
      <g stroke="#1e3a8a" strokeWidth="2.2" fill="none" strokeLinecap="round">
        <line x1="50" y1="32" x2="50" y2="14" />
        <line x1="64" y1="42" x2="82" y2="36" />
        <line x1="59" y1="58" x2="72" y2="74" />
        <line x1="41" y1="58" x2="28" y2="74" />
        <line x1="36" y1="42" x2="18" y2="36" />
      </g>
      {/* outer hex hints */}
      <g fill="#1e3a8a" opacity="0.85">
        <polygon points="50,8 58,12 56,18 44,18 42,12" />
        <polygon points="88,32 92,40 86,46 80,42 82,34" />
        <polygon points="76,76 82,82 78,90 70,88 70,80" />
        <polygon points="24,76 30,80 30,88 22,90 18,82" />
        <polygon points="12,32 18,34 20,42 14,46 8,40" />
      </g>
      {/* gloss */}
      <ellipse cx="34" cy="28" rx="14" ry="7" fill="#ffffff" opacity="0.45" />
    </svg>
  );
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
  const [rotation, setRotation] = useState(0);
  const [rolling, setRolling] = useState(false);
  const [highlight, setHighlight] = useState<Difficulty | null>(null);
  const [smooth, setSmooth] = useState(false);
  const rafRef = useRef<number | null>(null);

  // Anchor ball above the title when idle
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

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }, []);

  const launchBall = () => {
    if (rolling) return;
    playClick();
    setRolling(true);
    setSmooth(false);

    const pick: Difficulty = (["easy", "medium", "hard"] as Difficulty[])[Math.floor(Math.random() * 3)];

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const r = BALL_SIZE / 2;
    const minX = r + 4, maxX = vw - r - 4;
    const minY = r + 4, maxY = vh - r - 4;

    let x = ballPos?.x ?? vw / 2;
    let y = ballPos?.y ?? 80;
    let vx = (Math.random() < 0.5 ? -1 : 1) * (520 + Math.random() * 220); // px/s
    let vy = -180 - Math.random() * 120;
    let rot = 0;
    const gravity = 1500; // px/s^2
    const bounceDamp = 0.78;
    const wallDamp = 0.9;
    const duration = 2800; // ms of free physics
    const start = performance.now();
    let last = start;

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const elapsed = now - start;

      vy += gravity * dt;
      x += vx * dt;
      y += vy * dt;
      rot += vx * dt * 1.2;

      if (x < minX) { x = minX; vx = -vx * wallDamp; }
      else if (x > maxX) { x = maxX; vx = -vx * wallDamp; }
      if (y > maxY) { y = maxY; vy = -vy * bounceDamp; vx *= 0.96; }
      else if (y < minY) { y = minY; vy = -vy * 0.6; }

      setBallPos({ x, y });
      setRotation(rot);

      if (elapsed < duration) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        // Smoothly fly to chosen difficulty card
        const targetEl = diffRefs[pick].current;
        if (targetEl) {
          const rect = targetEl.getBoundingClientRect();
          setSmooth(true);
          setBallPos({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
          setRotation(rot + 360);
        }
        setTimeout(() => {
          setHighlight(pick);
          playCorrect();
          setTimeout(() => {
            setRolling(false);
            setHighlight(null);
            onStart(pick);
          }, 750);
        }, 650);
      }
    };
    rafRef.current = requestAnimationFrame(step);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-10 gap-6">
      <SessionStats />
      <div className="animate-bounce-in text-center">
        {/* Ball sits above the title */}
        <span
          ref={ballHomeRef}
          className="block mx-auto mb-6 -mt-16"
          style={{ width: BALL_SIZE, height: BALL_SIZE }}
          aria-hidden="true"
        />
        <h1 className="text-5xl font-display font-bold tracking-tight mb-2">
          Math<span className="text-primary">Match</span>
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
          {rolling ? "Bouncing…" : "⚽ Tap the ball — let fate pick your mode!"}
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

      {/* The bouncing soccer ball overlay */}
      {ballPos && (
        <button
          onClick={launchBall}
          disabled={rolling}
          aria-label="Random difficulty picker"
          className="fixed z-50 cursor-pointer p-0 border-0 bg-transparent"
          style={{
            left: 0,
            top: 0,
            width: BALL_SIZE,
            height: BALL_SIZE,
            transform: `translate(${ballPos.x - BALL_SIZE / 2}px, ${ballPos.y - BALL_SIZE / 2}px) rotate(${rotation}deg)`,
            transition: smooth ? "transform 600ms cubic-bezier(.5,1.4,.4,1)" : "none",
            filter: "drop-shadow(0 6px 8px rgba(0,0,0,0.35))",
          }}
        >
          <SoccerBall />
        </button>
      )}
    </div>
  );
}
