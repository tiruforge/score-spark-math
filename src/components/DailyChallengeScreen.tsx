import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowLeft, Calendar, Clock, Flame, Star, Trophy, Coins } from "lucide-react";
import { getDailyQuestions, getDailyChallengeState, completeDailyChallenge, getTimeUntilNextChallenge, getDailyBonusCoins } from "@/lib/daily-challenge";
import { updateStats, checkNewAchievements, addCoins, type Achievement } from "@/lib/achievements";
import { getTimerDuration, type Question, type Difficulty } from "@/lib/game";
import { playCorrect, playWrong, playClick } from "@/lib/sounds";
import { getSettings } from "@/lib/game";

interface Props {
  onBack: () => void;
  onAchievementUnlocked?: (achievements: Achievement[]) => void;
}

const diffLabel: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };

export default function DailyChallengeScreen({ onBack, onAchievementUnlocked }: Props) {
  const state = getDailyChallengeState();
  const settings = getSettings();

  if (state.completed) {
    return <CompletedView state={state} onBack={onBack} />;
  }

  return <ChallengeGame onBack={onBack} onAchievementUnlocked={onAchievementUnlocked} />;
}

function CompletedView({ state, onBack }: { state: ReturnType<typeof getDailyChallengeState>; onBack: () => void }) {
  const [countdown, setCountdown] = useState(getTimeUntilNextChallenge());

  useEffect(() => {
    const timer = setInterval(() => setCountdown(getTimeUntilNextChallenge()), 1000);
    return () => clearInterval(timer);
  }, []);

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-10 gap-6">
      <div className="animate-bounce-in">
        <Calendar className="w-16 h-16 mx-auto mb-4 text-primary" />
      </div>

      <h2 className="font-display text-3xl font-bold animate-slide-up">Daily Challenge Complete!</h2>

      <div className="game-card p-6 w-full max-w-xs text-center animate-slide-up" style={{ animationDelay: "0.1s" }}>
        <p className="text-4xl font-display font-bold mb-2">{state.score}/{state.total}</p>
        <p className="text-muted-foreground">Today&apos;s Score</p>
        <div className="flex items-center justify-center gap-2 mt-3 text-hard">
          <Coins className="w-5 h-5" />
          <span className="font-display font-bold">+{getDailyBonusCoins(state.score, state.streak)} coins</span>
        </div>
      </div>

      <div className="game-card p-4 w-full max-w-xs text-center animate-slide-up" style={{ animationDelay: "0.2s" }}>
        <div className="flex items-center justify-center gap-2 mb-2">
          <Flame className="w-5 h-5 text-easy" />
          <span className="font-display font-bold text-lg">{state.streak} Day Streak</span>
        </div>
        <p className="text-muted-foreground text-sm">Best Score: {state.bestScore}/5</p>
      </div>

      <div className="game-card p-4 w-full max-w-xs text-center animate-slide-up" style={{ animationDelay: "0.3s" }}>
        <p className="text-sm text-muted-foreground mb-1">Next challenge in</p>
        <p className="font-display text-2xl font-bold">
          <Clock className="w-5 h-5 inline-block mr-1 mb-0.5" />
          {pad(countdown.hours)}:{pad(countdown.minutes)}:{pad(countdown.seconds)}
        </p>
      </div>

      <button onClick={() => { playClick(); onBack(); }} className="game-card flex items-center gap-2 px-6 py-3 rounded-xl hover:bg-secondary transition-colors font-display animate-slide-up" style={{ animationDelay: "0.4s" }}>
        <ArrowLeft className="w-5 h-5" /> Back to Home
      </button>
    </div>
  );
}

function ChallengeGame({ onBack, onAchievementUnlocked }: { onBack: () => void; onAchievementUnlocked?: (a: Achievement[]) => void }) {
  const { questions, difficulty: difficulties } = getDailyQuestions();
  const settings = getSettings();
  const timerDuration = getTimerDuration("medium");

  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answerState, setAnswerState] = useState<"correct" | "wrong" | null>(null);
  const [timeLeft, setTimeLeft] = useState(timerDuration);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  const question = questions[qIndex];

  const finishGame = useCallback((finalScore: number, finalStreak: number) => {
    const result = completeDailyChallenge(finalScore);
    const coins = getDailyBonusCoins(finalScore, result.streak);
    addCoins(coins);

    const stats = updateStats({
      totalGamesPlayed: 1,
      totalCorrectAnswers: finalScore,
      totalPerfectRounds: finalScore === 5 ? 1 : 0,
      highestStreak: finalStreak,
      dailyChallengesCompleted: 1,
      [`${difficulty}GamesCompleted`]: 1,
    } as any);

    const newAchs = checkNewAchievements(stats);
    if (newAchs.length > 0 && onAchievementUnlocked) {
      onAchievementUnlocked(newAchs);
    }

    setFinished(true);
  }, [difficulty, onAchievementUnlocked]);

  // Timer
  useEffect(() => {
    if (answerState || finished) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          if (settings.soundEnabled) playWrong();
          setAnswerState("wrong");
          setTimeout(() => advance(score, 0), 1200);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [qIndex, answerState, finished]);

  const advance = (currentScore: number, currentStreak: number) => {
    if (qIndex >= 4) {
      finishGame(currentScore, currentStreak);
    } else {
      setQIndex(i => i + 1);
      setTimeLeft(timerDuration);
      setSelected(null);
      setAnswerState(null);
    }
  };

  const handleAnswer = (value: number) => {
    if (answerState) return;
    clearInterval(timerRef.current);
    setSelected(value);

    const correct = value === question.answer;
    if (correct) {
      if (settings.soundEnabled) playCorrect();
      setAnswerState("correct");
      const newScore = score + 1;
      const newStreak = streak + 1;
      setScore(newScore);
      setStreak(newStreak);
      setTimeout(() => advance(newScore, newStreak), 1000);
    } else {
      if (settings.soundEnabled) playWrong();
      setAnswerState("wrong");
      setStreak(0);
      setTimeout(() => advance(score, 0), 1200);
    }
  };

  if (finished) {
    return <CompletedView state={getDailyChallengeState()} onBack={onBack} />;
  }

  const timerPercent = (timeLeft / timerDuration) * 100;
  const timerUrgent = timeLeft <= 5;

  return (
    <div className="flex flex-col min-h-screen px-4 py-6 max-w-md mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <button onClick={onBack} className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary" />
          <span className="font-display font-bold text-lg text-primary">Daily Challenge</span>
        </div>
        <span className="font-display text-sm text-muted-foreground capitalize">{diffLabel[difficulty]}</span>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-3 mb-2">
        <span className="text-sm text-muted-foreground font-display">{qIndex + 1}/5</span>
        <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${((qIndex + 1) / 5) * 100}%` }} />
        </div>
        <div className="flex items-center gap-1">
          <Star className="w-4 h-4 text-hard fill-hard" />
          <span className="font-display font-bold">{score}</span>
        </div>
      </div>

      {/* Streak indicator */}
      {streak >= 2 && (
        <div className="text-center mb-2 animate-bounce-in">
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-easy/20 text-easy font-display font-bold text-sm">
            <Flame className="w-4 h-4" /> {streak}x Streak!
          </span>
        </div>
      )}

      {/* Timer bar */}
      <div className="h-1.5 bg-secondary rounded-full overflow-hidden mb-8">
        <div className={`h-full rounded-full transition-all duration-1000 linear ${timerUrgent ? "bg-destructive" : "bg-success"}`} style={{ width: `${timerPercent}%` }} />
      </div>

      {/* Question */}
      <div className="game-card p-8 text-center mb-8 animate-bounce-in" key={qIndex}>
        <p className="font-display text-4xl font-bold">{question.text}</p>
        <p className="text-muted-foreground mt-2 text-sm">Choose the correct answer</p>
      </div>

      {/* Answers */}
      <div className="grid grid-cols-2 gap-3 flex-1 content-start">
        {question.options.map((opt, i) => {
          let cls = "btn-answer";
          if (answerState && selected === opt) {
            cls = opt === question.answer ? "btn-answer btn-answer-correct" : "btn-answer btn-answer-wrong";
          } else if (answerState && opt === question.answer) {
            cls = "btn-answer btn-answer-correct";
          }
          return (
            <button
              key={`${qIndex}-${i}`}
              onClick={() => handleAnswer(opt)}
              disabled={!!answerState}
              className={`${cls} py-5 text-2xl rounded-2xl transition-all duration-200 animate-slide-up`}
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}
