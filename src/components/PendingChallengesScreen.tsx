import { useState, useEffect } from "react";
import { ArrowLeft, Swords, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { playClick } from "@/lib/sounds";
import type { Tables } from "@/integrations/supabase/types";

type Profile = Tables<"profiles">;

interface ChallengeWithProfile {
  id: string;
  challenger_id: string;
  opponent_id: string;
  difficulty: string;
  status: string;
  challenger_score: number | null;
  opponent_score: number | null;
  questions: unknown;
  created_at: string;
  challenger_name: string;
}

interface Props {
  onBack: () => void;
  onAcceptChallenge: (challengeId: string, questions: unknown, difficulty: string, challengerName: string) => void;
}

export default function PendingChallengesScreen({ onBack, onAcceptChallenge }: Props) {
  const { user } = useAuth();
  const [challenges, setChallenges] = useState<ChallengeWithProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchChallenges = async () => {
      const { data } = await supabase
        .from("challenges")
        .select("*")
        .eq("opponent_id", user.id)
        .in("status", ["pending", "in_progress"])
        .order("created_at", { ascending: false });

      if (data && data.length > 0) {
        const challengerIds = [...new Set(data.map(c => c.challenger_id))];
        const { data: profiles } = await supabase
          .from("profiles")
          .select("*")
          .in("user_id", challengerIds);
        const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));

        setChallenges(data.map(c => ({
          ...c,
          challenger_name: profileMap.get(c.challenger_id)?.display_name || "Unknown",
        })));
      } else {
        setChallenges([]);
      }
      setLoading(false);
    };
    fetchChallenges();
  }, [user]);

  return (
    <div className="flex flex-col min-h-screen px-4 py-6 max-w-md mx-auto">
      <div className="flex items-center gap-3 mb-4">
        <button onClick={onBack} className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="font-display text-2xl font-bold">Challenges</h2>
      </div>

      {loading ? (
        <p className="text-center text-muted-foreground py-8">Loading...</p>
      ) : challenges.length === 0 ? (
        <div className="text-center py-12">
          <Swords className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="font-display font-bold">No pending challenges</p>
          <p className="text-sm text-muted-foreground">Challenge a friend from the Friends screen!</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {challenges.map(c => (
            <div key={c.id} className="game-card p-4 rounded-xl animate-slide-up">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-display font-bold">{c.challenger_name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                      c.difficulty === "easy" ? "bg-easy/20 text-easy" :
                      c.difficulty === "medium" ? "bg-medium/20 text-medium" :
                      "bg-hard/20 text-hard"
                    }`}>
                      {c.difficulty}
                    </span>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(c.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    playClick();
                    onAcceptChallenge(c.id, c.questions, c.difficulty, c.challenger_name);
                  }}
                  className="btn-easy flex items-center gap-1.5 px-4 py-2 rounded-xl font-display text-sm"
                >
                  <Swords className="w-4 h-4" />
                  Play
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
