import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { resetLocalStats, addCoins } from "@/lib/achievements";
import type { User, Session } from "@supabase/supabase-js";

interface UserProfile {
  userId: string;
  displayName: string;
  userCode: string;
  age: number | null;
  avatarEmoji: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  isOnboarded: boolean;
  onboard: (name: string, age: number, password: string) => Promise<{ error: Error | null; userCode?: string }>;
  login: (userCode: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

function generateUserCode(name: string): string {
  const clean = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const num = Math.floor(Math.random() * 100);
  return `${clean}@${num}`;
}

function userCodeToEmail(userCode: string): string {
  // Convert user code like "tirumala@12" to a fake email
  const sanitized = userCode.toLowerCase().replace(/@/g, "-").replace(/[^a-z0-9-]/g, "");
  return `${sanitized}@mathmatch.local`;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOnboarded, setIsOnboarded] = useState(false);

  const loadProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (data && data.age !== null) {
      // Sync coins from database to localStorage (without triggering DB sync back)
      resetLocalStats();
      if (data.total_coins > 0) {
        // Directly set localStorage coins without calling addCoins (which would sync back to DB)
        const stats = JSON.parse(localStorage.getItem("mathmatch_stats") || "{}");
        stats.totalCoins = data.total_coins;
        localStorage.setItem("mathmatch_stats", JSON.stringify(stats));
      }
      setProfile({
        userId: data.user_id,
        displayName: data.display_name,
        userCode: data.user_code,
        age: data.age ?? null,
        avatarEmoji: data.avatar_emoji,
      });
      setIsOnboarded(true);
      return true;
    }
    return false;
  };

  useEffect(() => {
    let mounted = true;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        setTimeout(async () => {
          if (!mounted) return;
          await loadProfile(session.user.id);
          setLoading(false);
        }, 0);
      } else {
        setProfile(null);
        setIsOnboarded(false);
        setLoading(false);
      }
    });

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!mounted) return;
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        await loadProfile(session.user.id);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const onboard = async (name: string, age: number, password: string) => {
    try {
      const userCode = generateUserCode(name);
      const fakeEmail = userCodeToEmail(userCode);

      // Sign up with email/password
      const { data, error } = await supabase.auth.signUp({
        email: fakeEmail,
        password,
      });

      if (error) return { error: error as Error };
      if (!data.user) return { error: new Error("Failed to create account") };

      // Wait a moment for the trigger to create the profile
      await new Promise((r) => setTimeout(r, 500));

      // Update profile with real name, age, and user code
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ display_name: name, age, user_code: userCode })
        .eq("user_id", data.user.id);

      if (updateError) return { error: updateError as Error };

      setProfile({
        userId: data.user.id,
        displayName: name,
        userCode,
        age,
        avatarEmoji: "🧑",
      });
      setIsOnboarded(true);

      return { error: null, userCode };
    } catch (err) {
      return { error: err as Error };
    }
  };

  const login = async (userCode: string, password: string) => {
    try {
      const fakeEmail = userCodeToEmail(userCode);

      const { error } = await supabase.auth.signInWithPassword({
        email: fakeEmail,
        password,
      });

      if (error) {
        if (error.message.includes("Invalid login")) {
          return { error: new Error("Wrong user code or password") };
        }
        return { error: error as Error };
      }

      return { error: null };
    } catch (err) {
      return { error: err as Error };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    resetLocalStats();
    setProfile(null);
    setIsOnboarded(false);
  };

  const refreshProfile = async () => {
    if (user) await loadProfile(user.id);
  };

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, isOnboarded, onboard, login, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
