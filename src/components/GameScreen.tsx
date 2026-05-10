import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowLeft, Heart, Star, Timer } from "lucide-react";
import { generateQuestion, getTimerDuration, saveScore, getSettings, resetRecentHistory, type Difficulty, type Question } from "@/lib/game";
import { playCorrect, playWrong } from "@/lib/sounds";

interface Props {
  difficulty: Difficulty;
  onBack: () => void;
  onGameOver: (score: number, total: number) => void;
}

const diffLabel: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };
const diffColor: Record<Difficulty, string> = {
  easy: "text-easy",
  medium: "text-medium",
  hard: "text-hard",
};

export default function GameScreen({ difficulty, onBack, onGameOver }: Props) {
  const settings = getSettings();
  const totalQ = settings.questionsPerRound;
  const timerDuration = getTimerDuration(difficulty);

  const [question, setQuestion] = useState<Question>(() => { resetRecentHistory(); return generateQuestion(difficulty); });
  const [qNum, setQNum] = useState(1);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(timerDuration);
  const [selected, setSelected] = useState<number | null>(null);
  const [answerState, setAnswerState] = useState<"correct" | "wrong" | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  const nextQuestion = useCallback(() => {
    if (qNum >= totalQ || lives <= 0) {
      saveScore({ score, difficulty, date: new Date().toISOString(), totalQuestions: totalQ });
      onGameOver(score, totalQ);
      return;
    }
    setQuestion(generateQuestion(difficulty));
    setQNum(q => q + 1);
    setTimeLeft(timerDuration);
    setSelected(null);
    setAnswerState(null);
  }, [qNum, totalQ, lives, score, difficulty, timerDuration, onGameOver]);

  // Timer
  useEffect(() => {
    if (answerState) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          handleTimeout();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [qNum, answerState]);

  const handleTimeout = () => {
    if (settings.soundEnabled) playWrong();
    setAnswerState("wrong");
    setLives(l => {
      const newLives = l - 1;
      setTimeout(() => {
        if (newLives <= 0) {
          saveScore({ score, difficulty, date: new Date().toISOString(), totalQuestions: totalQ });
          onGameOver(score, totalQ);
        } else {
          nextQuestion();
        }
      }, 1200);
      return newLives;
    });
  };

  const handleAnswer = (value: number) => {
    if (answerState) return;
    clearInterval(timerRef.current);
    setSelected(value);

    if (value === question.answer) {
      if (settings.soundEnabled) playCorrect();
      setAnswerState("correct");
      setScore(s => s + 1);
    } else {
      if (settings.soundEnabled) playWrong();
      setAnswerState("wrong");
      setLives(l => l - 1);
    }

    setTimeout(() => {
      if (value !== question.answer && lives - 1 <= 0) {
        saveScore({ score: score + (value === question.answer ? 1 : 0), difficulty, date: new Date().toISOString(), totalQuestions: totalQ });
        onGameOver(score + (value === question.answer ? 1 : 0), totalQ);
      } else {
        nextQuestion();
      }
    }, 1200);
  };

  const timerPercent = (timeLeft / timerDuration) * 100;
  const timerUrgent = timeLeft <= 5;

  return (
    <div className="flex flex-col min-h-screen px-4 py-6 max-w-md mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <button onClick={onBack} className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className={`font-display font-bold text-lg ${diffColor[difficulty]}`}>{diffLabel[difficulty]}</span>
        <div className="flex items-center gap-1">
          {Array.from({ length: 3 }).map((_, i) => (
            <Heart key={i} className={`w-5 h-5 transition-all ${i < lives ? "fill-destructive text-destructive" : "text-muted"}`} />
          ))}
        </div>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-3 mb-2">
        <span className="text-sm text-muted-foreground font-display">{qNum}/{totalQ}</span>
        <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${(qNum / totalQ) * 100}%` }} />
        </div>
        <div className="flex items-center gap-1">
          <Star className="w-4 h-4 text-hard fill-hard" />
          <span className="font-display font-bold">{score}</span>
        </div>
      </div>

      {/* Timer bar */}
      <div className="h-1.5 bg-secondary rounded-full overflow-hidden mb-8">
        <div className={`h-full rounded-full transition-all duration-1000 linear ${timerUrgent ? "bg-destructive" : "bg-success"}`} style={{ width: `${timerPercent}%` }} />
      </div>

      {/* Timer number */}
      <div className="text-center mb-6">
        <span className={`font-display text-3xl font-bold ${timerUrgent ? "text-destructive animate-countdown-pulse" : "text-muted-foreground"}`}>
          <Timer className="w-6 h-6 inline-block mr-1 mb-1" />
          {timeLeft}s
        </span>
      </div>

      {/* Question */}
      <div className="game-card p-8 text-center mb-8 animate-bounce-in" key={qNum}>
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
              key={`${qNum}-${i}`}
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
