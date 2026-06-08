import { useState } from "react";
import HomeScreen from "@/components/HomeScreen";
import GameScreen from "@/components/GameScreen";
import GameOverScreen from "@/components/GameOverScreen";
import ScoresScreen from "@/components/ScoresScreen";
import SettingsScreen from "@/components/SettingsScreen";
import DailyChallengeScreen from "@/components/DailyChallengeScreen";
import AchievementsScreen from "@/components/AchievementsScreen";
import AchievementToast from "@/components/AchievementToast";
import LevelsScreen from "@/components/LevelsScreen";
import LevelPlayScreen from "@/components/LevelPlayScreen";
import PrivacyPolicyScreen from "@/components/PrivacyPolicyScreen";
import AboutScreen from "@/components/AboutScreen";
import MathBackground from "@/components/MathBackground";
import type { Difficulty } from "@/lib/game";
import { TOTAL_LEVELS } from "@/lib/levels";
import { updateStats, checkNewAchievements, addCoins, type Achievement } from "@/lib/achievements";

type Screen = "home" | "game" | "gameover" | "scores" | "settings" | "daily" | "achievements" | "levels" | "level-play" | "privacy" | "about";

export default function Index() {
  const [screen, setScreen] = useState<Screen>("home");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [lastScore, setLastScore] = useState({ score: 0, total: 10 });
  const [toastAchievements, setToastAchievements] = useState<Achievement[]>([]);
  const [levelsDifficulty, setLevelsDifficulty] = useState<Difficulty>("easy");
  const [currentLevel, setCurrentLevel] = useState(1);
  const [currentStage, setCurrentStage] = useState(1);

  const startGame = (d: Difficulty) => {
    setDifficulty(d);
    setScreen("game");
  };

  const handleGameOver = (score: number, total: number) => {
    setLastScore({ score, total });
    const stats = updateStats({
      totalGamesPlayed: 1,
      totalCorrectAnswers: score,
      totalPerfectRounds: score === total ? 1 : 0,
      [`${difficulty}GamesCompleted`]: 1,
    } as any);
    const coinsPerCorrect = difficulty === "easy" ? 5 : difficulty === "medium" ? 10 : 15;
    const coins = score * coinsPerCorrect;
    if (coins > 0) addCoins(coins);
    const newAchs = checkNewAchievements(stats);
    if (newAchs.length > 0) setToastAchievements(newAchs);
    setScreen("gameover");
  };

  const handleAchievementUnlocked = (achs: Achievement[]) => {
    setToastAchievements(achs);
  };

  const handleLevels = (d: Difficulty) => {
    setLevelsDifficulty(d);
    setScreen("levels");
  };

  const handlePlayLevel = (level: number, stage: number = 1) => {
    setCurrentLevel(level);
    setCurrentStage(stage);
    setScreen("level-play");
  };

  const handleLevelComplete = () => {
    if (currentLevel < TOTAL_LEVELS) {
      setCurrentLevel(currentLevel + 1);
      setScreen("level-play");
    } else {
      setScreen("levels");
    }
  };

  return (
    <div className="min-h-screen relative">
      <MathBackground />
      {screen === "home" && (
        <HomeScreen
          onStart={startGame}
          onScores={() => setScreen("scores")}
          onSettings={() => setScreen("settings")}
          onDailyChallenge={() => setScreen("daily")}
          onAchievements={() => setScreen("achievements")}
          onLevels={handleLevels}
        />
      )}
      {screen === "game" && (
        <GameScreen difficulty={difficulty} onBack={() => setScreen("home")} onGameOver={handleGameOver} />
      )}
      {screen === "gameover" && (
        <GameOverScreen score={lastScore.score} total={lastScore.total} difficulty={difficulty} onHome={() => setScreen("home")} onRetry={() => setScreen("game")} />
      )}
      {screen === "scores" && <ScoresScreen onBack={() => setScreen("home")} />}
      {screen === "settings" && (
        <SettingsScreen
          onBack={() => setScreen("home")}
          onPrivacyPolicy={() => setScreen("privacy")}
          onAbout={() => setScreen("about")}
        />
      )}
      {screen === "daily" && <DailyChallengeScreen onBack={() => setScreen("home")} onAchievementUnlocked={handleAchievementUnlocked} />}
      {screen === "achievements" && <AchievementsScreen onBack={() => setScreen("home")} />}
      {screen === "levels" && (
        <LevelsScreen difficulty={levelsDifficulty} onBack={() => setScreen("home")} onPlayLevel={handlePlayLevel} />
      )}
      {screen === "level-play" && (
        <LevelPlayScreen key={`${levelsDifficulty}-${currentStage}-${currentLevel}`} difficulty={levelsDifficulty} level={currentLevel} stage={currentStage} onBack={() => setScreen("levels")} onComplete={handleLevelComplete} />
      )}
      {screen === "privacy" && <PrivacyPolicyScreen onBack={() => setScreen("settings")} />}
      {screen === "about" && <AboutScreen onBack={() => setScreen("settings")} />}

      {toastAchievements.length > 0 && (
        <AchievementToast achievements={toastAchievements} onDone={() => setToastAchievements([])} />
      )}
    </div>
  );
}
