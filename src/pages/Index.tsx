import { useState } from "react";
import HomeScreen from "@/components/HomeScreen";
import GameScreen from "@/components/GameScreen";
import GameOverScreen from "@/components/GameOverScreen";
import ScoresScreen from "@/components/ScoresScreen";
import SettingsScreen from "@/components/SettingsScreen";
import DailyChallengeScreen from "@/components/DailyChallengeScreen";
import AchievementsScreen from "@/components/AchievementsScreen";
import AchievementToast from "@/components/AchievementToast";
import OnboardingScreen from "@/components/OnboardingScreen";
import LoginScreen from "@/components/LoginScreen";
import FriendsScreen from "@/components/FriendsScreen";
import ChallengeScreen from "@/components/ChallengeScreen";
import PendingChallengesScreen from "@/components/PendingChallengesScreen";
import ChallengePlayScreen from "@/components/ChallengePlayScreen";
import LevelsScreen from "@/components/LevelsScreen";
import LevelPlayScreen from "@/components/LevelPlayScreen";
import MathBackground from "@/components/MathBackground";
import type { Difficulty } from "@/lib/game";
import { TOTAL_LEVELS } from "@/lib/levels";
import { updateStats, checkNewAchievements, addCoins, type Achievement } from "@/lib/achievements";
import { useAuth } from "@/lib/auth-context";

type Screen = "home" | "game" | "gameover" | "scores" | "settings" | "daily" | "achievements" | "onboarding" | "friends" | "challenge" | "pending-challenges" | "challenge-play" | "levels" | "level-play";
type AuthScreen = "signup" | "login";

export default function Index() {
  const { isOnboarded, loading, profile } = useAuth();
  const [screen, setScreen] = useState<Screen>("home");
  const [authScreen, setAuthScreen] = useState<AuthScreen>("login");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [lastScore, setLastScore] = useState({ score: 0, total: 10 });
  const [toastAchievements, setToastAchievements] = useState<Achievement[]>([]);
  const [challengeTarget, setChallengeTarget] = useState<{ userId: string; name: string }>({ userId: "", name: "" });
  const [challengePlayData, setChallengePlayData] = useState<{ id: string; questions: unknown; difficulty: string; challengerName: string } | null>(null);
  const [levelsDifficulty, setLevelsDifficulty] = useState<Difficulty>("easy");
  const [currentLevel, setCurrentLevel] = useState(1);

  // Show loading first to prevent flash of onboarding
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-bounce-in text-center">
          <h1 className="text-4xl font-display font-bold">Math<span className="text-primary">Match</span></h1>
          <p className="text-muted-foreground mt-2">Loading...</p>
        </div>
      </div>
    );
  }

  // Show auth screens if not onboarded
  if (!isOnboarded) {
    if (authScreen === "signup") {
      return <OnboardingScreen onComplete={() => setScreen("home")} onSwitchToLogin={() => setAuthScreen("login")} />;
    }
    return <LoginScreen onComplete={() => setScreen("home")} onSwitchToSignup={() => setAuthScreen("signup")} />;
  }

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

  const handleChallenge = (friendUserId: string, friendName: string) => {
    setChallengeTarget({ userId: friendUserId, name: friendName });
    setScreen("challenge");
  };

  const handleAcceptChallenge = (challengeId: string, questions: unknown, difficulty: string, challengerName: string) => {
    setChallengePlayData({ id: challengeId, questions, difficulty, challengerName });
    setScreen("challenge-play");
  };

  const handleLevels = (d: Difficulty) => {
    setLevelsDifficulty(d);
    setScreen("levels");
  };

  const handlePlayLevel = (level: number) => {
    setCurrentLevel(level);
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
          onFriends={() => setScreen("friends")}
          onChallenges={() => setScreen("pending-challenges")}
          onLevels={handleLevels}
          userCode={profile?.userCode || ""}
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
      {screen === "friends" && <FriendsScreen onBack={() => setScreen("home")} onChallenge={handleChallenge} />}
      {screen === "challenge" && (
        <ChallengeScreen opponentUserId={challengeTarget.userId} opponentName={challengeTarget.name} onBack={() => setScreen("friends")} />
      )}
      {screen === "pending-challenges" && (
        <PendingChallengesScreen onBack={() => setScreen("home")} onAcceptChallenge={handleAcceptChallenge} />
      )}
      {screen === "challenge-play" && challengePlayData && (
        <ChallengePlayScreen {...challengePlayData} onBack={() => setScreen("home")} />
      )}
      {screen === "levels" && (
        <LevelsScreen difficulty={levelsDifficulty} onBack={() => setScreen("home")} onPlayLevel={handlePlayLevel} />
      )}
      {screen === "level-play" && (
        <LevelPlayScreen key={`${levelsDifficulty}-${currentLevel}`} difficulty={levelsDifficulty} level={currentLevel} onBack={() => setScreen("levels")} onComplete={handleLevelComplete} />
      )}

      {toastAchievements.length > 0 && (
        <AchievementToast achievements={toastAchievements} onDone={() => setToastAchievements([])} />
      )}
    </div>
  );
}
