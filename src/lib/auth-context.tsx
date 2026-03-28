import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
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
  onboard: (name: string, age: number) => Promise<{ error: Error | null; userCode?: string }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

function generateUserCode(name: string): string {
  const clean = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const num = Math.floor(Math.random() * 100);
  return `${clean}@${num}`;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOnboarded, setIsOnboarded] = useState(false);

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (data) {
      setProfile({
        userId: data.user_id,
        displayName: data.display_name,
        userCode: data.user_code,
        age: data.age ?? null,
        avatarEmoji: data.avatar_emoji,
      });
      setIsOnboarded(true);
    }
  };

  useEffect(() => {
    let mounted = true;

    // Set up auth listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        // Use setTimeout to avoid Supabase auth deadlock
        setTimeout(async () => {
          if (!mounted) return;
          const { data } = await supabase
            .from("profiles")
            .select("*")
            .eq("user_id", session.user.id)
            .maybeSingle();

          if (data && data.age !== null) {
            setProfile({
              userId: data.user_id,
              displayName: data.display_name,
              userCode: data.user_code,
              age: data.age ?? null,
              avatarEmoji: data.avatar_emoji,
            });
            setIsOnboarded(true);
          } else {
            setIsOnboarded(false);
          }
          setLoading(false);
        }, 0);
      } else {
        setProfile(null);
        setIsOnboarded(false);
        setLoading(false);
      }
    });

    // Then check existing session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!mounted) return;
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("user_id", session.user.id)
          .maybeSingle();

        if (data && data.age !== null) {
          setProfile({
            userId: data.user_id,
            displayName: data.display_name,
            userCode: data.user_code,
            age: data.age ?? null,
            avatarEmoji: data.avatar_emoji,
          });
          setIsOnboarded(true);
        }
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const onboard = async (name: string, age: number) => {
    try {
      let currentUser = user;

      // If no user session, sign in anonymously
      if (!currentUser) {
        const { data, error } = await supabase.auth.signInAnonymously();
        if (error) return { error: error as Error };
        currentUser = data.user;
      }

      if (!currentUser) return { error: new Error("Failed to create session") };

      const userCode = generateUserCode(name);

      // Check if profile already exists (created by trigger)
      const { data: existing } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", currentUser.id)
        .maybeSingle();

      if (existing) {
        // Update existing profile
        const { error } = await supabase
          .from("profiles")
          .update({ display_name: name, age, user_code: userCode })
          .eq("user_id", currentUser.id);
        if (error) return { error: error as Error };
      } else {
        // Insert new profile
        const { error } = await supabase
          .from("profiles")
          .insert({ user_id: currentUser.id, display_name: name, age, user_code: userCode });
        if (error) return { error: error as Error };
      }

      setProfile({
        userId: currentUser.id,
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

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setIsOnboarded(false);
  };

  const refreshProfile = async () => {
    if (user) await fetchProfile(user.id);
  };

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, isOnboarded, onboard, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
