import { ArrowLeft, Shield } from "lucide-react";
import { playClick } from "@/lib/sounds";

interface Props {
  onBack: () => void;
}

export default function PrivacyPolicyScreen({ onBack }: Props) {
  return (
    <div className="flex flex-col min-h-screen px-4 py-6 max-w-md mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => { playClick(); onBack(); }} className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <Shield className="w-6 h-6 text-primary" />
        <h2 className="font-display text-2xl font-bold">Privacy Policy</h2>
      </div>

      <div className="flex flex-col gap-4">
        <div className="game-card p-5 rounded-xl">
          <h3 className="font-display font-bold text-lg mb-3">Your Privacy Matters 🔒</h3>
          <p className="text-muted-foreground font-body leading-relaxed">
            This app does not collect, store, or share any personal information. It is designed for educational purposes and is safe for children.
          </p>
        </div>

        <div className="game-card p-5 rounded-xl">
          <h3 className="font-display font-bold mb-2">No Data Collection</h3>
          <p className="text-muted-foreground font-body text-sm leading-relaxed">
            We do not collect your name, email, phone number, location, or any other personal information. No user accounts are required.
          </p>
        </div>

        <div className="game-card p-5 rounded-xl">
          <h3 className="font-display font-bold mb-2">Local Storage Only</h3>
          <p className="text-muted-foreground font-body text-sm leading-relaxed">
            Game progress such as scores, achievements, and settings are stored only on your device using local storage. This data never leaves your device and is not shared with anyone.
          </p>
        </div>

        <div className="game-card p-5 rounded-xl">
          <h3 className="font-display font-bold mb-2">No Tracking</h3>
          <p className="text-muted-foreground font-body text-sm leading-relaxed">
            This app does not use analytics, tracking scripts, or any third-party SDKs that identify users. There are no cookies or device fingerprinting.
          </p>
        </div>

        <div className="game-card p-5 rounded-xl">
          <h3 className="font-display font-bold mb-2">No Ads</h3>
          <p className="text-muted-foreground font-body text-sm leading-relaxed">
            This app does not display any advertisements, including personalized or tracking-based ads.
          </p>
        </div>

        <div className="game-card p-5 rounded-xl">
          <h3 className="font-display font-bold mb-2">No External Links</h3>
          <p className="text-muted-foreground font-body text-sm leading-relaxed">
            This app does not contain any external links or redirect users outside the app. All content is self-contained within the application.
          </p>
        </div>

        <div className="game-card p-5 rounded-xl">
          <h3 className="font-display font-bold mb-2">Children's Safety</h3>
          <p className="text-muted-foreground font-body text-sm leading-relaxed">
            This app is designed to be fully safe for children. It complies with Google Play Families Policy. All content is age-appropriate and educational.
          </p>
        </div>

        <p className="text-xs text-muted-foreground text-center mt-2 mb-6">
          Last updated: April 2026
        </p>
      </div>
    </div>
  );
}
