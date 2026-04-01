import { ArrowLeft, Volume2, VolumeX, Hash, LogOut } from "lucide-react";
import { getSettings, saveSettings } from "@/lib/game";
import { useState } from "react";
import { playClick } from "@/lib/sounds";
import { useAuth } from "@/lib/auth-context";

interface Props {
  onBack: () => void;
}

export default function SettingsScreen({ onBack }: Props) {
  const { signOut, profile } = useAuth();
  const [settings, setSettings] = useState(getSettings);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const update = (patch: Partial<typeof settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  };

  const handleLogout = async () => {
    playClick();
    await signOut();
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
        {/* User info */}
        {profile && (
          <div className="game-card px-5 py-4 rounded-xl">
            <p className="text-xs text-muted-foreground mb-1">Your User ID</p>
            <p className="font-display text-lg font-bold">{profile.avatarEmoji} {profile.userCode}</p>
            <p className="text-xs text-muted-foreground mt-1">Use this ID to login on another device</p>
          </div>
        )}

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

        {/* Logout */}
        <div className="mt-4">
          {!showLogoutConfirm ? (
            <button
              onClick={() => { playClick(); setShowLogoutConfirm(true); }}
              className="w-full flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-destructive/10 text-destructive font-display font-bold text-lg hover:bg-destructive/20 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              Logout
            </button>
          ) : (
            <div className="game-card p-5 rounded-xl text-center">
              <p className="font-display font-bold mb-1">Are you sure?</p>
              <p className="text-sm text-muted-foreground mb-4">You'll need your User ID and password to log back in.</p>
              <div className="flex gap-3">
                <button
                  onClick={() => { playClick(); setShowLogoutConfirm(false); }}
                  className="flex-1 py-3 rounded-xl bg-secondary text-secondary-foreground font-display font-bold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleLogout}
                  className="flex-1 py-3 rounded-xl bg-destructive text-destructive-foreground font-display font-bold"
                >
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
