import { Link } from "react-router";
import type { Route } from "./+types/onboarding-card";
import { BackButton } from "../components/back-button";
import { Field } from "../components/field";
import { StepProgress } from "../components/step-progress";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Add a credit card · Resetly" },
    { name: "description", content: "Track spending on the habits you want to break." },
  ];
}

export default function OnboardingCard() {
  return (
    <main className="page onboarding onboarding-card">
      <BackButton to="/onboarding/habits" />
      <StepProgress step={2} />

      <header className="onboarding-header">
        <h1 className="screen-title">Add a credit card</h1>
        <p className="screen-intro">
          Track spending on the habits you want to break. You can skip this step for now.
        </p>
      </header>

      <div className="card-form">
        {fields.map((field) => (
          <Field key={field.name} {...field} />
        ))}
      </div>

      <p className="card-notice">
        <img src="/onboarding/lock.svg" alt="" width="18" height="18" />
        Read-only access. We won’t move your money.
      </p>

      <div className="onboarding-actions">
        <Link to="/onboarding/privacy" className="button">Add credit card</Link>
        <Link to="/onboarding/privacy" className="button button-ghost">Skip for now</Link>
      </div>
    </main>
  );
}

const fields = [
  {
    name: "card-name",
    label: "Name on card",
    placeholder: "Full name",
    autoComplete: "cc-name",
  },
  {
    name: "card-number",
    label: "Card number",
    placeholder: "0000  0000  0000  0000",
    autoComplete: "cc-number",
    inputMode: "numeric",
    icon: "/onboarding/wallet.svg",
  },
  {
    name: "card-expiry",
    label: "Expiration date",
    placeholder: "MM / YY",
    autoComplete: "cc-exp",
    inputMode: "numeric",
  },
  {
    name: "card-code",
    label: "Security code",
    placeholder: "CVV",
    autoComplete: "cc-csc",
    inputMode: "numeric",
  },
] as const;
