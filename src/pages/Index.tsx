import { useState } from "react";
import HomeScreen from "@/components/HomeScreen";
import GameScreen from "@/components/GameScreen";
import GameOverScreen from "@/components/GameOverScreen";
import ScoresScreen from "@/components/ScoresScreen";
import SettingsScreen from "@/components/SettingsScreen";
import type { Difficulty } from "@/lib/game";

type Screen = "home" | "game" | "gameover" | "scores" | "settings";

export default function Index() {
  const [screen, setScreen] = useState<Screen>("home");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [lastScore, setLastScore] = useState({ score: 0, total: 10 });

  const startGame = (d: Difficulty) => {
    setDifficulty(d);
    setScreen("game");
  };

  const handleGameOver = (score: number, total: number) => {
    setLastScore({ score, total });
    setScreen("gameover");
  };

  return (
    <div className="min-h-screen">
      {screen === "home" && (
        <HomeScreen onStart={startGame} onScores={() => setScreen("scores")} onSettings={() => setScreen("settings")} />
      )}
      {screen === "game" && (
        <GameScreen difficulty={difficulty} onBack={() => setScreen("home")} onGameOver={handleGameOver} />
      )}
      {screen === "gameover" && (
        <GameOverScreen score={lastScore.score} total={lastScore.total} difficulty={difficulty} onHome={() => setScreen("home")} onRetry={() => setScreen("game")} />
      )}
      {screen === "scores" && <ScoresScreen onBack={() => setScreen("home")} />}
      {screen === "settings" && <SettingsScreen onBack={() => setScreen("home")} />}
    </div>
  );
}
