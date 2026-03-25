import { useState, useEffect } from "react";
import HomeScreen from "@/components/HomeScreen";
import GameScreen from "@/components/GameScreen";
import GameOverScreen from "@/components/GameOverScreen";
import ScoresScreen from "@/components/ScoresScreen";
import SettingsScreen from "@/components/SettingsScreen";
import DailyChallengeScreen from "@/components/DailyChallengeScreen";
import AchievementsScreen from "@/components/AchievementsScreen";
import AchievementToast from "@/components/AchievementToast";
import type { Difficulty } from "@/lib/game";
import { updateStats, checkNewAchievements, addCoins, type Achievement } from "@/lib/achievements";

type Screen = "home" | "game" | "gameover" | "scores" | "settings" | "daily" | "achievements";

export default function Index() {
  const [screen, setScreen] = useState<Screen>("home");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [lastScore, setLastScore] = useState({ score: 0, total: 10 });
  const [toastAchievements, setToastAchievements] = useState<Achievement[]>([]);

  const startGame = (d: Difficulty) => {
    setDifficulty(d);
    setScreen("game");
  };

  const handleGameOver = (score: number, total: number) => {
    setLastScore({ score, total });

    // Track stats & achievements for regular games
    const stats = updateStats({
      totalGamesPlayed: 1,
      totalCorrectAnswers: score,
      totalPerfectRounds: score === total ? 1 : 0,
      [`${difficulty}GamesCompleted`]: 1,
    } as any);

    const coins = score * 5;
    if (coins > 0) addCoins(coins);

    const newAchs = checkNewAchievements(stats);
    if (newAchs.length > 0) setToastAchievements(newAchs);

    setScreen("gameover");
  };

  const handleAchievementUnlocked = (achs: Achievement[]) => {
    setToastAchievements(achs);
  };

  return (
    <div className="min-h-screen">
      {screen === "home" && (
        <HomeScreen
          onStart={startGame}
          onScores={() => setScreen("scores")}
          onSettings={() => setScreen("settings")}
          onDailyChallenge={() => setScreen("daily")}
          onAchievements={() => setScreen("achievements")}
        />
      )}
      {screen === "game" && (
        <GameScreen difficulty={difficulty} onBack={() => setScreen("home")} onGameOver={handleGameOver} />
      )}
      {screen === "gameover" && (
        <GameOverScreen score={lastScore.score} total={lastScore.total} difficulty={difficulty} onHome={() => setScreen("home")} onRetry={() => setScreen("game")} />
      )}
      {screen === "scores" && <ScoresScreen onBack={() => setScreen("home")} />}
      {screen === "settings" && <SettingsScreen onBack={() => setScreen("home")} />}
      {screen === "daily" && <DailyChallengeScreen onBack={() => setScreen("home")} onAchievementUnlocked={handleAchievementUnlocked} />}
      {screen === "achievements" && <AchievementsScreen onBack={() => setScreen("home")} />}

      {toastAchievements.length > 0 && (
        <AchievementToast achievements={toastAchievements} onDone={() => setToastAchievements([])} />
      )}
    </div>
  );
}
