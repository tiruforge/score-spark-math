import { useState } from "react";
import { Sparkles, User, Hash, Lock } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { playClick, playCorrect } from "@/lib/sounds";

interface Props {
  onComplete: () => void;
  onSwitchToLogin: () => void;
}

export default function OnboardingScreen({ onComplete, onSwitchToLogin }: Props) {
  const { onboard } = useAuth();
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [generatedId, setGeneratedId] = useState("");

  const handleConfirm = async () => {
    if (!name.trim()) {
      setError("Please enter your name");
      return;
    }
    if (!age || parseInt(age) < 3 || parseInt(age) > 100) {
      setError("Please enter a valid age (3-100)");
      return;
    }
    if (!password || password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setError("");
    setLoading(true);
    playClick();

    const result = await onboard(name.trim(), parseInt(age), password);

    if (result.error) {
      setError(result.error.message);
      setLoading(false);
    } else {
      setGeneratedId(result.userCode || "");
      playCorrect();
      setTimeout(() => onComplete(), 2500);
    }
  };

  if (generatedId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen px-6 py-10 gap-6">
        <div className="animate-bounce-in text-center">
          <Sparkles className="w-16 h-16 text-primary mx-auto mb-4" />
          <h2 className="font-display text-2xl font-bold mb-2">Welcome, {name}! 🎉</h2>
          <p className="text-muted-foreground mb-2">Your unique ID is:</p>
          <div className="game-card p-4 rounded-2xl inline-flex items-center gap-2">
            <Hash className="w-5 h-5 text-primary" />
            <span className="font-display text-2xl font-bold text-primary">{generatedId}</span>
          </div>
          <p className="text-sm text-muted-foreground mt-4">
            Remember your ID and password to login on other devices!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-10 gap-6">
      <div className="animate-bounce-in text-center">
        <h1 className="text-5xl font-display font-bold tracking-tight mb-2">
          Math<span className="text-primary">Match</span>
        </h1>
        <p className="text-muted-foreground text-lg">Create your account 🚀</p>
      </div>

      <div className="w-full max-w-xs flex flex-col gap-4 animate-slide-up">
        <div className="game-card p-1 rounded-xl">
          <div className="flex items-center gap-2 px-4">
            <User className="w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Your Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              className="w-full bg-transparent py-3 font-body text-foreground placeholder:text-muted-foreground outline-none"
            />
          </div>
        </div>

        <div className="game-card p-1 rounded-xl">
          <div className="flex items-center gap-2 px-4">
            <span className="text-muted-foreground text-sm">🎂</span>
            <input
              type="number"
              placeholder="Your Age"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              min={3}
              max={100}
              className="w-full bg-transparent py-3 font-body text-foreground placeholder:text-muted-foreground outline-none"
            />
          </div>
        </div>

        <div className="game-card p-1 rounded-xl">
          <div className="flex items-center gap-2 px-4">
            <Lock className="w-4 h-4 text-muted-foreground" />
            <input
              type="password"
              placeholder="Set Password (min 6 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-transparent py-3 font-body text-foreground placeholder:text-muted-foreground outline-none"
            />
          </div>
        </div>

        {error && (
          <p className="text-sm text-destructive font-body text-center">{error}</p>
        )}

        <button
          onClick={handleConfirm}
          disabled={loading}
          className="btn-easy flex items-center justify-center gap-2 px-6 py-4 rounded-2xl text-lg transition-all duration-200 disabled:opacity-50"
        >
          <Sparkles className="w-5 h-5" />
          {loading ? "Creating account..." : "Create Account"}
        </button>

        <button
          onClick={onSwitchToLogin}
          className="text-sm text-muted-foreground hover:text-primary transition-colors"
        >
          Already have an account? <span className="font-semibold text-primary">Login</span>
        </button>
      </div>
    </div>
  );
}
