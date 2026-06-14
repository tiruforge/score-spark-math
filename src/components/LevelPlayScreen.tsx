import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowLeft, Heart, Star, Timer } from "lucide-react";
import { generateLevelQuestion, getLevelConfig, resetLevelHistory } from "@/lib/levels";
import { getSettings, type Difficulty, type Question } from "@/lib/game";
import { playCorrect, playWrong, playClick } from "@/lib/sounds";
import { addCoins } from "@/lib/achievements";
import { getCurrentMonthYear } from "@/lib/levels";
import { getLevelTimerOverride } from "./LevelsScreen";

const LEVEL_PROGRESS_KEY = "mathmatch_level_progress";

function saveLevelProgress(difficulty: Difficulty, level: number, score: number) {
  const monthYear = getCurrentMonthYear();
  const key = `${difficulty}_${monthYear}`;
  try {
    const data = JSON.parse(localStorage.getItem(LEVEL_PROGRESS_KEY) || "{}");
    if (!data[key]) data[key] = [];
    if (!data[key].includes(level)) data[key].push(level);
    localStorage.setItem(LEVEL_PROGRESS_KEY, JSON.stringify(data));
  } catch {
    const data: Record<string, number[]> = { [key]: [level] };
    localStorage.setItem(LEVEL_PROGRESS_KEY, JSON.stringify(data));
  }
}

interface Props {
  difficulty: Difficulty;
  level: number;
  onBack: () => void;
  onComplete: () => void;
}

const diffColor: Record<Difficulty, string> = {
  easy: "text-easy",
  medium: "text-medium",
  hard: "text-hard",
};

export default function LevelPlayScreen({ difficulty, level, onBack, onComplete }: Props) {
  const settings = getSettings();
  const baseConfig = getLevelConfig(difficulty, level);
  const timerOverride = getLevelTimerOverride();
  const config = { ...baseConfig, timerDuration: timerOverride === "auto" ? baseConfig.timerDuration : timerOverride };

  const [question, setQuestion] = useState<Question>(() => { resetLevelHistory(); return generateLevelQuestion(difficulty, config); });
  const [qNum, setQNum] = useState(1);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(config.timerDuration);
  const [selected, setSelected] = useState<number | null>(null);
  const [answerState, setAnswerState] = useState<"correct" | "wrong" | null>(null);
  const [finished, setFinished] = useState(false);
  const [passed, setPassed] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  const finishGame = useCallback((finalScore: number) => {
    const didPass = finalScore >= Math.ceil(config.questionsCount * 0.6);
    setPassed(didPass);
    setFinished(true);

    if (didPass) {
      saveLevelProgress(difficulty, level, finalScore);
      addCoins(config.coinsReward);
    }
  }, [config, difficulty, level]);

  const nextQuestion = useCallback(() => {
    if (qNum >= config.questionsCount || lives <= 0) {
      finishGame(score);
      return;
    }
    setQuestion(generateLevelQuestion(difficulty, config));
    setQNum(q => q + 1);
    setTimeLeft(config.timerDuration);
    setSelected(null);
    setAnswerState(null);
  }, [qNum, config, lives, score, difficulty, finishGame]);

  useEffect(() => {
    if (answerState || finished) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          if (settings.soundEnabled) playWrong();
          setAnswerState("wrong");
          setLives(l => {
            const newL = l - 1;
            setTimeout(() => {
              if (newL <= 0) finishGame(score);
              else nextQuestion();
            }, 1000);
            return newL;
          });
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [qNum, answerState, finished]);

  const handleAnswer = (value: number) => {
    if (answerState || finished) return;
    clearInterval(timerRef.current);
    setSelected(value);

    const isCorrect = value === question.answer;
    if (isCorrect) {
      if (settings.soundEnabled) playCorrect();
      setAnswerState("correct");
      setScore(s => s + 1);
    } else {
      if (settings.soundEnabled) playWrong();
      setAnswerState("wrong");
      setLives(l => l - 1);
    }

    setTimeout(() => {
      if (!isCorrect && lives - 1 <= 0) {
        finishGame(score + (isCorrect ? 1 : 0));
      } else {
        if (qNum >= config.questionsCount) {
          finishGame(score + (isCorrect ? 1 : 0));
        } else {
          nextQuestion();
        }
      }
    }, 1000);
  };

  if (finished) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen px-6 gap-6 animate-bounce-in">
        <div className="text-6xl">{passed ? "🎉" : "😢"}</div>
        <h2 className="font-display text-3xl font-bold">
          {passed ? "Level Complete!" : "Level Failed"}
        </h2>
        <p className="text-muted-foreground text-lg">
          Level {level} • {score}/{config.questionsCount} correct
        </p>
        {passed && (
          <div className="flex items-center gap-2 text-primary font-display font-bold">
            <Star className="w-5 h-5 fill-primary" />
            +{config.coinsReward} coins earned
          </div>
        )}
        <div className="flex gap-3 mt-4">
          <button
            onClick={() => { playClick(); onBack(); }}
            className="game-card px-6 py-3 rounded-2xl font-display font-bold"
          >
            Back to Levels
          </button>
          {passed ? (
            <button
              onClick={() => { playClick(); onComplete(); }}
              className="bg-primary text-primary-foreground px-6 py-3 rounded-2xl font-display font-bold"
            >
              Next Level →
            </button>
          ) : (
            <button
              onClick={() => {
                playClick();
                setQNum(1);
                setScore(0);
                setLives(3);
                setTimeLeft(config.timerDuration);
                setSelected(null);
                setAnswerState(null);
                setFinished(false);
                resetLevelHistory();
                setQuestion(generateLevelQuestion(difficulty, config));
              }}
              className="bg-primary text-primary-foreground px-6 py-3 rounded-2xl font-display font-bold"
            >
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  const timerPercent = (timeLeft / config.timerDuration) * 100;
  const timerUrgent = timeLeft <= 5;

  return (
    <div className="flex flex-col min-h-screen px-4 py-6 max-w-md mx-auto">
      <div className="flex items-center justify-between mb-4">
        <button onClick={onBack} className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className={`font-display font-bold text-lg ${diffColor[difficulty]}`}>
          Level {level}
        </span>
        <div className="flex items-center gap-1">
          {Array.from({ length: 3 }).map((_, i) => (
            <Heart key={i} className={`w-5 h-5 transition-all ${i < lives ? "fill-destructive text-destructive" : "text-muted"}`} />
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3 mb-2">
        <span className="text-sm text-muted-foreground font-display">{qNum}/{config.questionsCount}</span>
        <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${(qNum / config.questionsCount) * 100}%` }} />
        </div>
        <div className="flex items-center gap-1">
          <Star className="w-4 h-4 text-hard fill-hard" />
          <span className="font-display font-bold">{score}</span>
        </div>
      </div>

      <div className="h-1.5 bg-secondary rounded-full overflow-hidden mb-8">
        <div className={`h-full rounded-full transition-all duration-1000 linear ${timerUrgent ? "bg-destructive" : "bg-success"}`} style={{ width: `${timerPercent}%` }} />
      </div>

      <div className="text-center mb-6">
        <span className={`font-display text-3xl font-bold ${timerUrgent ? "text-destructive animate-countdown-pulse" : "text-muted-foreground"}`}>
          <Timer className="w-6 h-6 inline-block mr-1 mb-1" />
          {timeLeft}s
        </span>
      </div>

      <div className="game-card p-8 text-center mb-8 animate-bounce-in" key={qNum}>
        <p className="font-display text-4xl font-bold">{question.text}</p>
        <p className="text-muted-foreground mt-2 text-sm">Score 60% to pass</p>
      </div>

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
