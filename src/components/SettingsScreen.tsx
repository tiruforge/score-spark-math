import { ArrowLeft, Volume2, VolumeX, Hash, Shield, Info, Timer } from "lucide-react";
import { getSettings, saveSettings, TIMER_OPTIONS } from "@/lib/game";
import { useState } from "react";
import { playClick } from "@/lib/sounds";

interface Props {
  onBack: () => void;
  onPrivacyPolicy: () => void;
  onAbout: () => void;
}

export default function SettingsScreen({ onBack, onPrivacyPolicy, onAbout }: Props) {
  const [settings, setSettings] = useState(getSettings);

  const update = (patch: Partial<typeof settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  };

  const questionOptions = [5, 10, 15, 20];

  return (
    <div className="flex flex-col min-h-screen px-4 py-6 max-w-md mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <button onClick={onBack} className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="font-display text-2xl font-bold">Settings</h2>
      </div>

      <div className="flex flex-col gap-4">
        {/* Sound toggle */}
        <div className="game-card flex items-center justify-between px-5 py-4 rounded-xl">
          <div className="flex items-center gap-3">
            {settings.soundEnabled ? <Volume2 className="w-5 h-5 text-primary" /> : <VolumeX className="w-5 h-5 text-muted-foreground" />}
            <span className="font-display font-semibold">Sound Effects</span>
          </div>
          <button
            onClick={() => { playClick(); update({ soundEnabled: !settings.soundEnabled }); }}
            className={`w-12 h-7 rounded-full transition-colors relative ${settings.soundEnabled ? "bg-primary" : "bg-secondary"}`}
          >
            <div className={`w-5 h-5 bg-foreground rounded-full absolute top-1 transition-transform ${settings.soundEnabled ? "translate-x-6" : "translate-x-1"}`} />
          </button>
        </div>

        {/* Questions per round */}
        <div className="game-card px-5 py-4 rounded-xl">
          <div className="flex items-center gap-3 mb-3">
            <Hash className="w-5 h-5 text-primary" />
            <span className="font-display font-semibold">Questions per Round</span>
          </div>
          <div className="flex gap-2">
            {questionOptions.map(n => (
              <button
                key={n}
                onClick={() => { playClick(); update({ questionsPerRound: n }); }}
                className={`flex-1 py-2 rounded-lg font-display font-bold text-sm transition-colors ${
                  settings.questionsPerRound === n ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {/* Timer per question */}
        <div className="game-card px-5 py-4 rounded-xl">
          <div className="flex items-center gap-3 mb-3">
            <Timer className="w-5 h-5 text-primary" />
            <span className="font-display font-semibold">Time per Question</span>
          </div>
          <div className="flex gap-2">
            {TIMER_OPTIONS.map(n => (
              <button
                key={n}
                onClick={() => { playClick(); update({ timerSeconds: n }); }}
                className={`flex-1 py-2 rounded-lg font-display font-bold text-sm transition-colors ${
                  settings.timerSeconds === n ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                {n}s
              </button>
            ))}
          </div>
        </div>

        {/* Privacy Policy */}
        <button
          onClick={() => { playClick(); onPrivacyPolicy(); }}
          className="game-card flex items-center gap-3 px-5 py-4 rounded-xl hover:bg-secondary/50 transition-colors"
        >
          <Shield className="w-5 h-5 text-primary" />
          <span className="font-display font-semibold">Privacy Policy</span>
        </button>

        {/* About */}
        <button
          onClick={() => { playClick(); onAbout(); }}
          className="game-card flex items-center gap-3 px-5 py-4 rounded-xl hover:bg-secondary/50 transition-colors"
        >
          <Info className="w-5 h-5 text-primary" />
          <span className="font-display font-semibold">About This App</span>
        </button>
      </div>
    </div>
  );
}
