import { useEffect, useState } from "react";
import type { Achievement } from "@/lib/achievements";
import { playCorrect } from "@/lib/sounds";
import { getSettings } from "@/lib/game";

interface Props {
  achievements: Achievement[];
  onDone: () => void;
}

export default function AchievementToast({ achievements, onDone }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const settings = getSettings();

  useEffect(() => {
    if (settings.soundEnabled) playCorrect();
  }, [currentIndex]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (currentIndex < achievements.length - 1) {
        setVisible(false);
        setTimeout(() => {
          setCurrentIndex(i => i + 1);
          setVisible(true);
        }, 300);
      } else {
        setVisible(false);
        setTimeout(onDone, 300);
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, [currentIndex, achievements.length, onDone]);

  const ach = achievements[currentIndex];

  return (
    <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${visible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"}`}>
      <div className="game-card flex items-center gap-3 px-5 py-3 rounded-2xl shadow-lg border border-primary/30 animate-bounce-in">
        <span className="text-3xl">{ach.icon}</span>
        <div>
          <p className="font-display font-bold text-sm text-primary">Achievement Unlocked!</p>
          <p className="font-display font-bold">{ach.name}</p>
          <p className="text-xs text-muted-foreground">{ach.description}</p>
        </div>
      </div>
    </div>
  );
}
