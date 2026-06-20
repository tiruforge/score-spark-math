import { useEffect, useState } from "react";
import { Calendar, Clock } from "lucide-react";

function formatDuration(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export default function SessionStats() {
  const [now, setNow] = useState(() => Date.now());
  const [start] = useState(() => {
    const existing = sessionStorage.getItem("mathmatch_session_start");
    if (existing) return parseInt(existing, 10);
    const t = Date.now();
    sessionStorage.setItem("mathmatch_session_start", String(t));
    return t;
  });

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const today = new Date(now).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const active = formatDuration(now - start);

  return (
    <div className="fixed top-3 right-3 z-40 flex flex-col items-end gap-1.5 pointer-events-none">
      <div className="game-card flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-display">
        <Calendar className="w-3.5 h-3.5 text-primary" />
        <span>{today}</span>
      </div>
      <div className="game-card flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-display">
        <Clock className="w-3.5 h-3.5 text-medium" />
        <span>{active}</span>
      </div>
    </div>
  );
}
