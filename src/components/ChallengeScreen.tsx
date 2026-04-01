import { useState, useEffect, useRef } from "react";
import { ArrowLeft, Swords, Trophy, Clock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { generateQuestion, getTimerDuration, type Difficulty, type Question } from "@/lib/game";
import { playClick, playCorrect, playWrong } from "@/lib/sounds";
import { addCoins } from "@/lib/achievements";

interface Props {
  opponentUserId: string;
  opponentName: string;
  onBack: () => void;
}

export default function ChallengeScreen({ opponentUserId, opponentName, onBack }: Props) {
  const { user } = useAuth();
  const [phase, setPhase] = useState<"setup" | "playing" | "waiting" | "result">("setup");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [numQuestions, setNumQuestions] = useState(5);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answerState, setAnswerState] = useState<"idle" | "correct" | "wrong">("idle");
  const [result, setResult] = useState<{ myScore: number; opponentScore: number | null; winner: string | null } | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  const questionOptions = [3, 5, 7, 10];

  const sendChallenge = async () => {
    if (!user) return;
    playClick();

    const qs: Question[] = [];
    for (let i = 0; i < numQuestions; i++) {
      qs.push(generateQuestion(difficulty));
    }
    setQuestions(qs);

    const { data } = await supabase.from("challenges").insert({
      challenger_id: user.id,
      opponent_id: opponentUserId,
      difficulty,
      questions: qs.map(q => ({ text: q.text, answer: q.answer, options: q.options })),
    }).select().single();

    if (data) {
      setChallengeId(data.id);
      setTimeLeft(getTimerDuration(difficulty));
      setPhase("playing");
    }
  };

  // Timer
  useEffect(() => {
    if (phase !== "playing" || answerState !== "idle") return;
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [phase, answerState, qIndex]);

  const handleAnswer = (value: number) => {
    if (answerState !== "idle" || !questions[qIndex]) return;
    clearInterval(timerRef.current);
    setSelected(value);

    const isCorrect = value === questions[qIndex].answer;
    setAnswerState(isCorrect ? "correct" : "wrong");
    if (isCorrect) { setScore(s => s + 1); playCorrect(); }
    else playWrong();

    setTimeout(() => {
      if (qIndex + 1 >= questions.length) {
        finishChallenge(score + (isCorrect ? 1 : 0));
      } else {
        setQIndex(q => q + 1);
        setSelected(null);
        setAnswerState("idle");
        setTimeLeft(getTimerDuration(difficulty));
      }
    }, 1000);
  };

  const finishChallenge = async (finalScore: number) => {
    if (!user || !challengeId) return;

    const { data: challenge } = await supabase
      .from("challenges")
      .select("*")
      .eq("id", challengeId)
      .single();

    if (challenge) {
      const iAmChallenger = challenge.challenger_id === user.id;
      const updateData: Record<string, unknown> = iAmChallenger
        ? { challenger_score: finalScore }
        : { opponent_score: finalScore };

      const otherScore = iAmChallenger ? challenge.opponent_score : challenge.challenger_score;

      if (otherScore !== null) {
        const theirFinal = otherScore as number;
        let winnerId = null;
        if (finalScore > theirFinal) winnerId = user.id;
        else if (theirFinal > finalScore) winnerId = iAmChallenger ? challenge.opponent_id : challenge.challenger_id;
        updateData.status = "completed";
        updateData.winner_id = winnerId;

        // Coin transfer: winner gets 10, loser loses 10
        if (winnerId === user.id) {
          addCoins(10);
        } else if (winnerId !== null) {
          addCoins(-10);
        }

        setResult({ myScore: finalScore, opponentScore: theirFinal, winner: winnerId });
        setPhase("result");
      } else {
        updateData.status = "in_progress";
        setResult({ myScore: finalScore, opponentScore: null, winner: null });
        setPhase("waiting");
      }

      await supabase.from("challenges").update(updateData).eq("id", challengeId);
    }
  };

  // Poll for opponent's score
  useEffect(() => {
    if (phase !== "waiting" || !challengeId || !user) return;
    const interval = setInterval(async () => {
      const { data } = await supabase
        .from("challenges")
        .select("*")
        .eq("id", challengeId)
        .single();
      if (data && data.status === "completed") {
        const iAmChallenger = data.challenger_id === user.id;
        const myScore = (iAmChallenger ? data.challenger_score : data.opponent_score) ?? 0;
        const opponentScore = (iAmChallenger ? data.opponent_score : data.challenger_score) ?? 0;

        // Coin transfer when result comes in
        if (data.winner_id === user.id) {
          addCoins(10);
        } else if (data.winner_id !== null) {
          addCoins(-10);
        }

        setResult({ myScore, opponentScore, winner: data.winner_id });
        setPhase("result");
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [phase, challengeId, user]);

  const currentQ = questions[qIndex];
  const timerDuration = getTimerDuration(difficulty);

  if (phase === "setup") {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen px-6 py-10 gap-6">
        <button onClick={onBack} className="self-start p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <Swords className="w-16 h-16 text-primary animate-bounce-in" />
        <h2 className="font-display text-2xl font-bold text-center">
          Challenge {opponentName}
        </h2>
        <p className="text-muted-foreground text-center text-sm">Winner gets 10 coins from loser! 🪙</p>

        {/* Difficulty */}
        <div className="w-full max-w-xs">
          <p className="font-display font-semibold text-sm text-muted-foreground mb-2 text-center">Difficulty</p>
          <div className="flex flex-col gap-2">
            {(["easy", "medium", "hard"] as Difficulty[]).map(d => (
              <button
                key={d}
                onClick={() => { playClick(); setDifficulty(d); }}
                className={`px-6 py-3 rounded-2xl font-display font-bold text-lg transition-all ${
                  difficulty === d ? `btn-${d}` : "game-card hover:bg-secondary/50"
                }`}
              >
                {d.charAt(0).toUpperCase() + d.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Number of questions */}
        <div className="w-full max-w-xs">
          <p className="font-display font-semibold text-sm text-muted-foreground mb-2 text-center">Number of Questions</p>
          <div className="flex gap-2">
            {questionOptions.map(n => (
              <button
                key={n}
                onClick={() => { playClick(); setNumQuestions(n); }}
                className={`flex-1 py-3 rounded-xl font-display font-bold text-lg transition-colors ${
                  numQuestions === n ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={sendChallenge}
          className="btn-easy w-full max-w-xs flex items-center justify-center gap-2 px-6 py-4 rounded-2xl text-xl transition-all"
        >
          <Swords className="w-6 h-6" />
          Start Challenge!
        </button>
      </div>
    );
  }

  if (phase === "playing" && currentQ) {
    return (
      <div className="flex flex-col min-h-screen px-4 py-6 max-w-md mx-auto">
        <div className="flex items-center justify-between mb-4">
          <span className="font-display font-bold text-sm">vs {opponentName}</span>
          <span className="font-display font-bold text-sm">{qIndex + 1}/{questions.length}</span>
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

  if (phase === "waiting") {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen px-6 py-10 gap-6">
        <Clock className="w-16 h-16 text-primary animate-pulse" />
        <h2 className="font-display text-2xl font-bold">Your score: {result?.myScore}/{questions.length}</h2>
        <p className="text-muted-foreground text-center">Waiting for {opponentName} to play...</p>
        <button onClick={onBack} className="game-card px-6 py-3 rounded-2xl font-display hover:bg-secondary transition-colors">
          Back to Friends
        </button>
      </div>
    );
  }

  if (phase === "result" && result) {
    const isWinner = result.winner === user?.id;
    const isDraw = result.winner === null && result.opponentScore !== null;

    return (
      <div className="flex flex-col items-center justify-center min-h-screen px-6 py-10 gap-6 animate-bounce-in">
        <Trophy className={`w-20 h-20 ${isWinner ? "text-hard" : isDraw ? "text-medium" : "text-muted-foreground"}`} />
        <h2 className="font-display text-3xl font-bold">
          {isWinner ? "You Win! 🎉" : isDraw ? "It's a Draw!" : "You Lost 😅"}
        </h2>
        <p className="font-display text-lg">
          {isWinner ? "+10 coins 🪙" : isDraw ? "No coins exchanged" : "-10 coins 🪙"}
        </p>

        <div className="game-card p-6 rounded-2xl w-full max-w-xs">
          <div className="flex justify-between items-center">
            <div className="text-center flex-1">
              <p className="text-sm text-muted-foreground">You</p>
              <p className="font-display text-3xl font-bold">{result.myScore}</p>
            </div>
            <span className="font-display text-xl text-muted-foreground">vs</span>
            <div className="text-center flex-1">
              <p className="text-sm text-muted-foreground">{opponentName}</p>
              <p className="font-display text-3xl font-bold">{result.opponentScore ?? "?"}</p>
            </div>
          </div>
        </div>

        <button onClick={onBack} className="btn-easy w-full max-w-xs px-6 py-4 rounded-2xl font-display text-lg">
          Back to Friends
        </button>
      </div>
    );
  }

  return null;
}
