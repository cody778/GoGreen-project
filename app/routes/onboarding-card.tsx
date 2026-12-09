import { data, Form, Link, redirect, useNavigation } from "react-router";
import type { Route } from "./+types/onboarding-card";
import { BackButton } from "../components/back-button";
import { CreditCard } from "../components/credit-card";
import { StepProgress } from "../components/step-progress";
import { readBunqConnection } from "../lib/bunq-oauth.server";
import { createSupabaseClient } from "../lib/supabase.server";

const messages: Record<string, string> = {
  cancelled: "You cancelled the bunq connection. You can try again whenever you're ready.",
  expired: "This connection link has expired or is invalid. Please try again.",
  failed: "We couldn't connect to bunq. Please try again.",
  unavailable: "The bunq connection is unavailable. Please try again later.",
};

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return redirect("/login", { headers });

  const message = messages[new URL(request.url).searchParams.get("bunq") ?? ""];
  try {
    const connection = await readBunqConnection(auth.user.id);
    return data({
      connected: !!connection?.userId && !!connection.accessToken,
      error: typeof message === "string" ? message : null,
    }, { headers });
  } catch {
    return data({ connected: false, error: "We couldn't load your bunq connection. Please try again." }, { headers });
  }
}

export function headers({ loaderHeaders }: Route.HeadersArgs) {
  return loaderHeaders;
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Connect your card · Resetly" },
    { name: "description", content: "Connect your existing bunq account to Resetly." },
  ];
}

export default function OnboardingCard({ loaderData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const submitting = navigation.state !== "idle";
  const { connected, error } = loaderData;

  return (
    <main className="page onboarding onboarding-card">
      <BackButton to="/onboarding/habits" />
      <StepProgress step={2} />

      <header className="onboarding-header">
        <h1 className="screen-title">Connect your card</h1>
        <p className="screen-intro">
          Connect your bunq account to use an existing card. You can skip this step for now.
        </p>
      </header>

      <CreditCard holder="Your bunq card" lastFour="" expiry="" label="bunq" />

      {connected ? (
        <p className="card-notice" role="status">Your bunq account is connected.</p>
      ) : (
        <p className="screen-intro">You'll be taken to bunq to approve the connection.</p>
      )}
      {error && <p className="field-error" role="alert">{error}</p>}

      <div className="onboarding-actions">
        {connected && <Link to="/onboarding/privacy" className="button">Continue</Link>}
        <Form method="post" action="/bunq/connect" className="signup-form">
          <button type="submit" className={`button${connected ? " button-ghost" : ""}`} disabled={submitting}>
            {submitting ? "Connecting…" : connected ? "Reconnect with bunq" : "Connect with bunq"}
          </button>
        </Form>
        {!connected && <Link to="/onboarding/privacy" className="button button-ghost">Skip for now</Link>}
      </div>
    </main>
  );
}
