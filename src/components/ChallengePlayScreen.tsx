import { useState, useEffect, useRef } from "react";
import { ArrowLeft, Clock, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { getTimerDuration, type Difficulty, type Question } from "@/lib/game";
import { playClick, playCorrect, playWrong } from "@/lib/sounds";
import { addCoins } from "@/lib/achievements";

interface Props {
  id: string;
  questions: unknown;
  difficulty: string;
  challengerName: string;
  onBack: () => void;
}

export default function ChallengePlayScreen({ id, questions: rawQuestions, difficulty, challengerName, onBack }: Props) {
  const { user } = useAuth();
  const qs = rawQuestions as Question[];
  const diff = difficulty as Difficulty;
  const timerDuration = getTimerDuration(diff);

  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(timerDuration);
  const [selected, setSelected] = useState<number | null>(null);
  const [answerState, setAnswerState] = useState<"idle" | "correct" | "wrong">("idle");
  const [finished, setFinished] = useState(false);
  const [result, setResult] = useState<{ myScore: number; theirScore: number | null; winner: string | null } | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  useEffect(() => {
    if (finished || answerState !== "idle") return;
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [finished, answerState, qIndex]);

  const handleAnswer = (value: number) => {
    if (answerState !== "idle" || !qs[qIndex]) return;
    clearInterval(timerRef.current);
    setSelected(value);

    const isCorrect = value === qs[qIndex].answer;
    setAnswerState(isCorrect ? "correct" : "wrong");
    if (isCorrect) { setScore(s => s + 1); playCorrect(); }
    else playWrong();

    setTimeout(() => {
      if (qIndex + 1 >= qs.length) {
        finishGame(score + (isCorrect ? 1 : 0));
      } else {
        setQIndex(q => q + 1);
        setSelected(null);
        setAnswerState("idle");
        setTimeLeft(timerDuration);
      }
    }, 1000);
  };

  const finishGame = async (finalScore: number) => {
    setFinished(true);
    if (!user) return;

    const { data: challenge } = await supabase
      .from("challenges")
      .select("*")
      .eq("id", id)
      .single();

    if (!challenge) return;

    const challengerScore = challenge.challenger_score;
    let winnerId: string | null = null;

    if (challengerScore !== null) {
      if (finalScore > challengerScore) winnerId = user.id;
      else if (challengerScore > finalScore) winnerId = challenge.challenger_id;
    }

    await supabase.from("challenges").update({
      opponent_score: finalScore,
      status: challengerScore !== null ? "completed" : "in_progress",
      winner_id: winnerId,
    }).eq("id", id);

    // Coin transfer: winner +10, loser -10
    if (challengerScore !== null) {
      if (winnerId === user.id) {
        addCoins(10);
      } else if (winnerId !== null) {
        addCoins(-10);
      }
    }

    setResult({
      myScore: finalScore,
      theirScore: challengerScore,
      winner: winnerId,
    });
  };

  const currentQ = qs[qIndex];

  if (finished && result) {
    const isWinner = result.winner === user?.id;
    const isDraw = result.winner === null && result.theirScore !== null;

    return (
      <div className="flex flex-col items-center justify-center min-h-screen px-6 py-10 gap-6 animate-bounce-in">
        <Trophy className={`w-20 h-20 ${isWinner ? "text-hard" : isDraw ? "text-medium" : "text-muted-foreground"}`} />
        <h2 className="font-display text-3xl font-bold">
          {isWinner ? "You Win! 🎉" : isDraw ? "It's a Draw!" : result.theirScore === null ? "Score Submitted!" : "You Lost 😅"}
        </h2>
        {result.theirScore !== null && (
          <p className="font-display text-lg">
            {isWinner ? "+10 coins 🪙" : isDraw ? "No coins exchanged" : "-10 coins 🪙"}
          </p>
        )}

        <div className="game-card p-6 rounded-2xl w-full max-w-xs">
          <div className="flex justify-between items-center">
            <div className="text-center flex-1">
              <p className="text-sm text-muted-foreground">You</p>
              <p className="font-display text-3xl font-bold">{result.myScore}</p>
            </div>
            <span className="font-display text-xl text-muted-foreground">vs</span>
            <div className="text-center flex-1">
              <p className="text-sm text-muted-foreground">{challengerName}</p>
              <p className="font-display text-3xl font-bold">{result.theirScore ?? "?"}</p>
            </div>
          </div>
        </div>

        <button onClick={onBack} className="btn-easy w-full max-w-xs px-6 py-4 rounded-2xl font-display text-lg">
          Done
        </button>
      </div>
    );
  }

  if (!currentQ) return null;

  return (
    <div className="flex flex-col min-h-screen px-4 py-6 max-w-md mx-auto">
      <div className="flex items-center justify-between mb-4">
        <span className="font-display font-bold text-sm">vs {challengerName}</span>
        <span className="font-display font-bold text-sm">{qIndex + 1}/{qs.length}</span>
      </div>

      <div className="mb-4">
        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all duration-1000" style={{ width: `${(timeLeft / timerDuration) * 100}%` }} />
        </div>
        <div className="flex items-center justify-center gap-1 mt-1">
          <Clock className="w-3 h-3 text-muted-foreground" />
          <span className="text-xs text-muted-foreground font-display">{timeLeft}s</span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center">
        <div className="game-card p-8 rounded-2xl text-center animate-bounce-in">
          <p className="font-display text-4xl font-bold">{currentQ.text}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mt-6">
        {currentQ.options.map((opt, i) => {
          let cls = "btn-answer";
          if (answerState !== "idle") {
            if (opt === currentQ.answer) cls = "btn-answer-correct";
            else if (opt === selected) cls = "btn-answer-wrong";
          }
          return (
            <button key={i} onClick={() => handleAnswer(opt)} disabled={answerState !== "idle"}
              className={`${cls} py-4 rounded-2xl font-display text-xl font-bold transition-all`}>
              {opt}
            </button>
          );
        })}
      </div>

      <p className="text-center font-display font-bold text-lg mt-4">Score: {score}</p>
    </div>
  );
}
