import { useState } from "react";
import { Hash, Lock, LogIn } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { playClick, playCorrect } from "@/lib/sounds";

interface Props {
  onComplete: () => void;
  onSwitchToSignup: () => void;
}

export default function LoginScreen({ onComplete, onSwitchToSignup }: Props) {
  const { login } = useAuth();
  const [userCode, setUserCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!userCode.trim()) {
      setError("Please enter your user code (e.g. name@12)");
      return;
    }
    if (!password) {
      setError("Please enter your password");
      return;
    }

    setError("");
    setLoading(true);
    playClick();

    const result = await login(userCode.trim(), password);

    if (result.error) {
      setError(result.error.message);
      setLoading(false);
    } else {
      playCorrect();
      onComplete();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-10 gap-6">
      <div className="animate-bounce-in text-center">
        <h1 className="text-5xl font-display font-bold tracking-tight mb-2">
          Math<span className="text-primary">Match</span>
        </h1>
        <p className="text-muted-foreground text-lg">Welcome back! 👋</p>
      </div>

      <div className="w-full max-w-xs flex flex-col gap-4 animate-slide-up">
        <div className="game-card p-1 rounded-xl">
          <div className="flex items-center gap-2 px-4">
            <Hash className="w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Your User Code (e.g. name@12)"
              value={userCode}
              onChange={(e) => setUserCode(e.target.value)}
              className="w-full bg-transparent py-3 font-body text-foreground placeholder:text-muted-foreground outline-none"
            />
          </div>
        </div>

        <div className="game-card p-1 rounded-xl">
          <div className="flex items-center gap-2 px-4">
            <Lock className="w-4 h-4 text-muted-foreground" />
            <input
              type="password"
              placeholder="Your Password"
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
          onClick={handleLogin}
          disabled={loading}
          className="btn-easy flex items-center justify-center gap-2 px-6 py-4 rounded-2xl text-lg transition-all duration-200 disabled:opacity-50"
        >
          <LogIn className="w-5 h-5" />
          {loading ? "Logging in..." : "Login"}
        </button>

        <button
          onClick={onSwitchToSignup}
          className="text-sm text-muted-foreground hover:text-primary transition-colors"
        >
          New here? <span className="font-semibold text-primary">Create Account</span>
        </button>
      </div>
    </div>
  );
}
