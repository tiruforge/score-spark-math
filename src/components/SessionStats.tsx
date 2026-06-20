import { useEffect, useRef, useState } from "react";
import { Calendar, Clock } from "lucide-react";

function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, "0");
  const day = d.getDate().toString().padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

const STORAGE_KEY = "mathmatch_active_time";

type Stored = { date: string; ms: number };

function readStored(): Stored {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Stored;
      if (parsed.date === todayKey()) return parsed;
    }
  } catch {}
  return { date: todayKey(), ms: 0 };
}

function writeStored(s: Stored) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {}
}

export default function SessionStats() {
  const [now, setNow] = useState(() => Date.now());
  const baseMsRef = useRef<number>(readStored().ms);
  const segmentStartRef = useRef<number>(Date.now());
  const [activeMs, setActiveMs] = useState<number>(baseMsRef.current);

  // Tick + persist
  useEffect(() => {
    const tick = () => {
      const stored = readStored();
      // If day changed mid-session, reset
      if (stored.date !== todayKey()) {
        baseMsRef.current = 0;
        segmentStartRef.current = Date.now();
        writeStored({ date: todayKey(), ms: 0 });
      }
      const total = baseMsRef.current + (Date.now() - segmentStartRef.current);
      setActiveMs(total);
      setNow(Date.now());
      writeStored({ date: todayKey(), ms: total });
    };
    const id = setInterval(tick, 1000);

    const flush = () => {
      const total = baseMsRef.current + (Date.now() - segmentStartRef.current);
      writeStored({ date: todayKey(), ms: total });
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") {
        flush();
      } else {
        // Resume: re-anchor segment start from latest stored value
        baseMsRef.current = readStored().ms;
        segmentStartRef.current = Date.now();
      }
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    window.addEventListener("beforeunload", flush);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("beforeunload", flush);
      flush();
    };
  }, []);

  const today = new Date(now).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const active = formatDuration(activeMs);

  return (
    <div className="fixed top-3 right-3 z-40 flex flex-col items-end gap-2 pointer-events-none">
      <div className="game-card flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-display">
        <Calendar className="w-3.5 h-3.5 text-primary" />
        <span>{today}</span>
      </div>
      <div
        className="game-card flex items-center gap-2 px-3 py-1.5 rounded-xl font-display font-bold tabular-nums"
        style={{
          background:
            "linear-gradient(135deg, hsl(var(--primary) / 0.18), hsl(var(--medium) / 0.18))",
          boxShadow:
            "0 0 0 1px hsl(var(--primary) / 0.35), 0 6px 18px hsl(var(--primary) / 0.25)",
        }}
      >
        <Clock className="w-5 h-5 text-medium animate-spin" style={{ animationDuration: "6s" }} />
        <span
          className="text-xl tracking-wider"
          style={{
            background: "linear-gradient(90deg, hsl(var(--primary)), hsl(var(--medium)), hsl(var(--hard)))",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
            animation: "math-gradient-shift 4s ease-in-out infinite",
            backgroundSize: "200% 100%",
            textShadow: "0 0 12px hsl(var(--primary) / 0.4)",
          }}
        >
          {active}
        </span>
      </div>
    </div>
  );
}
