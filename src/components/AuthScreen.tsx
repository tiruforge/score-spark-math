import { useState } from "react";
import { LogIn, UserPlus, ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { playClick } from "@/lib/sounds";

interface Props {
  onBack: () => void;
  onSuccess: () => void;
}

export default function AuthScreen({ onBack, onSuccess }: Props) {
  const { signIn, signUp } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    playClick();

    const result = isSignUp
      ? await signUp(email, password, displayName || "Player")
      : await signIn(email, password);

    if (result.error) {
      setError(result.error.message);
      setLoading(false);
    } else {
      onSuccess();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-10 gap-6">
      <div className="flex items-center gap-3 self-start max-w-sm w-full mx-auto">
        <button onClick={onBack} className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="font-display text-2xl font-bold">{isSignUp ? "Sign Up" : "Log In"}</h2>
      </div>

      <form onSubmit={handleSubmit} className="w-full max-w-sm flex flex-col gap-4 animate-slide-up">
        {isSignUp && (
          <div className="game-card p-1 rounded-xl">
            <input
              type="text"
              placeholder="Display Name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full bg-transparent px-4 py-3 rounded-xl font-body text-foreground placeholder:text-muted-foreground outline-none"
            />
          </div>
        )}

        <div className="game-card p-1 rounded-xl">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full bg-transparent px-4 py-3 rounded-xl font-body text-foreground placeholder:text-muted-foreground outline-none"
          />
        </div>

        <div className="game-card p-1 rounded-xl">
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="w-full bg-transparent px-4 py-3 rounded-xl font-body text-foreground placeholder:text-muted-foreground outline-none"
          />
        </div>

        {error && (
          <p className="text-sm text-destructive font-body text-center">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-easy flex items-center justify-center gap-2 px-6 py-4 rounded-2xl text-lg transition-all duration-200 disabled:opacity-50"
        >
          {isSignUp ? <UserPlus className="w-5 h-5" /> : <LogIn className="w-5 h-5" />}
          {loading ? "Please wait..." : isSignUp ? "Create Account" : "Log In"}
        </button>

        <button
          type="button"
          onClick={() => { setIsSignUp(!isSignUp); setError(""); }}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors font-body text-center"
        >
          {isSignUp ? "Already have an account? Log in" : "Don't have an account? Sign up"}
        </button>
      </form>
    </div>
  );
}
