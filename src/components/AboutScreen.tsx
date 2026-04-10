import { ArrowLeft, BookOpen, ShieldCheck, Heart } from "lucide-react";
import { playClick } from "@/lib/sounds";

interface Props {
  onBack: () => void;
}

export default function AboutScreen({ onBack }: Props) {
  return (
    <div className="flex flex-col min-h-screen px-4 py-6 max-w-md mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => { playClick(); onBack(); }} className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="font-display text-2xl font-bold">About</h2>
      </div>

      <div className="flex flex-col gap-4">
        <div className="text-center animate-bounce-in mb-2">
          <h1 className="text-4xl font-display font-bold tracking-tight mb-1">
            Math<span className="text-primary">Match</span>
          </h1>
          <p className="text-muted-foreground text-sm">Version 1.0</p>
        </div>

        <div className="game-card p-5 rounded-xl">
          <div className="flex items-center gap-2 mb-3">
            <BookOpen className="w-5 h-5 text-primary" />
            <h3 className="font-display font-bold">Purpose</h3>
          </div>
          <p className="text-muted-foreground font-body text-sm leading-relaxed">
            MathMatch is an educational math game designed to help children and learners of all ages practice and improve their math skills in a fun, engaging way. It covers addition, subtraction, multiplication, division, powers, and percentages across three difficulty levels.
          </p>
        </div>

        <div className="game-card p-5 rounded-xl">
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <h3 className="font-display font-bold">Safe for Children</h3>
          </div>
          <p className="text-muted-foreground font-body text-sm leading-relaxed">
            This app is specifically designed to be safe for children. It contains no violent, adult, or inappropriate content. There are no external links, ads, or in-app purchases. All content is educational and age-appropriate.
          </p>
        </div>

        <div className="game-card p-5 rounded-xl">
          <div className="flex items-center gap-2 mb-3">
            <Heart className="w-5 h-5 text-destructive" />
            <h3 className="font-display font-bold">For Parents</h3>
          </div>
          <ul className="text-muted-foreground font-body text-sm leading-relaxed space-y-2">
            <li>✅ No personal data is collected or stored</li>
            <li>✅ No user accounts required</li>
            <li>✅ No internet connection required for gameplay</li>
            <li>✅ No advertisements of any kind</li>
            <li>✅ No in-app purchases</li>
            <li>✅ No external links or redirects</li>
            <li>✅ All progress saved locally on your device</li>
            <li>✅ Fully compliant with children's safety standards</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
