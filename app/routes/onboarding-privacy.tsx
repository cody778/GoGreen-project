import { useState } from "react";
import { useNavigate } from "react-router";
import type { Route } from "./+types/onboarding-privacy";
import { BackButton } from "../components/back-button";
import { StepProgress } from "../components/step-progress";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Privacy policy · Resetly" },
    { name: "description", content: "Review the Resetly privacy policy." },
  ];
}

export default function OnboardingPrivacy() {
  const [agreed, setAgreed] = useState(false);
  const navigate = useNavigate();

  return (
    <main className="page onboarding">
      <BackButton to="/onboarding/card" />
      <StepProgress step={3} />

      <header className="onboarding-header">
        <h1 className="screen-title">Review our privacy policy</h1>
        <p className="screen-intro">
          Read the Privacy Policy and confirm that you agree before continuing.
        </p>
      </header>

      <section className="privacy-summary" aria-labelledby="privacy-title">
        <div className="privacy-glance">
          <span className="privacy-icon">
            <img src="/onboarding/shield.svg" alt="" width="22" height="22" />
          </span>
          <div className="privacy-text">
            <h2 id="privacy-title" className="privacy-title">Your habits stay private</h2>
            <p className="screen-intro">
              Friends only see your streak, not the habits you’re tracking.
            </p>
          </div>
        </div>
        <button type="button" className="policy-link" aria-disabled="true">
          <img src="/onboarding/link.svg" alt="" width="18" height="18" />
          Read the full Privacy Policy
        </button>
      </section>

      <div className="onboarding-actions privacy-actions">
        <label className="agreement">
          <input
            type="checkbox"
            name="privacy-agreement"
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
          />
          I have read and agree to the Privacy Policy.
        </label>
        <button
          type="button"
          className="button"
          disabled={!agreed}
          onClick={() => navigate("/onboarding/accessibility")}
        >
          Agree and continue
        </button>
      </div>
    </main>
  );
}
