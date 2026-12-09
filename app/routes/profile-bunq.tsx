import { data, Form, redirect, useNavigation } from "react-router";
import type { Route } from "./+types/profile-bunq";
import { BackButton } from "../components/back-button";
import { CreditCard } from "../components/credit-card";
import { listBunqAccounts, listBunqCards } from "../lib/bunq.server";
import { readBunqConnection, removeBunqConnection } from "../lib/bunq-oauth.server";
import { createSupabaseClient } from "../lib/supabase.server";

const messages: Record<string, string> = {
  cancelled: "You cancelled the bunq connection. You can try again whenever you're ready.",
  failed: "We couldn't connect to bunq. Please try again.",
  unavailable: "The bunq connection is unavailable. Please try again later.",
};

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return redirect("/login", { headers });

  const message = messages[new URL(request.url).searchParams.get("bunq") ?? ""];
  const error = typeof message === "string" ? message : null;
  try {
    const connection = await readBunqConnection(auth.user.id);
    if (!connection) return data({ status: "disconnected", accounts: [], cards: [], error }, { headers });
    const [accounts, cards] = await Promise.all([listBunqAccounts(connection), listBunqCards(connection)]);
    return data({ status: "connected", accounts, cards, error }, { headers });
  } catch {
    return data({
      status: "unavailable", accounts: [], cards: [],
      error: error ?? "We couldn't load your bunq details. Please try again or reconnect.",
    }, { headers });
  }
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  if (request.method !== "POST" || request.headers.get("Origin") !== new URL(request.url).origin) {
    return new Response("Invalid request.", { status: 403, headers });
  }
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return redirect("/login", { headers });
  if ((await request.formData()).get("intent") !== "disconnect") {
    return data({ error: "Invalid request." }, { status: 400, headers });
  }

  try {
    await removeBunqConnection(auth.user.id);
    return redirect("/profile/bunq", { status: 303, headers });
  } catch {
    return data({ error: "We couldn't disconnect bunq. Please try again." }, { status: 500, headers });
  }
}

export function headers({ loaderHeaders, actionHeaders }: Route.HeadersArgs) {
  return actionHeaders.has("Cache-Control") ? actionHeaders : loaderHeaders;
}

export function meta() {
  return [{ title: "Card & bunq settings · Resetly" }];
}

export default function ProfileBunq({ loaderData, actionData }: Route.ComponentProps) {
  const { status, accounts, cards, error } = loaderData;
  const submitting = useNavigation().state !== "idle";

  return (
    <main className="page onboarding">
      <BackButton to="/profile" />
      <header className="onboarding-header">
        <h1 className="screen-title">Card & bunq settings</h1>
        <p className="screen-intro">Manage your bunq connection to Resetly.</p>
      </header>

      <p className="card-notice" role="status">
        {status === "connected" ? "Your bunq account is connected."
          : status === "disconnected" ? "Your bunq account is not connected."
          : "Your bunq connection couldn't be checked."}
      </p>
      {(actionData?.error || error) && <p className="field-error" role="alert">{actionData?.error || error}</p>}

      {status === "connected" && (
        <>
          <section className="profile-actions" aria-labelledby="accounts-title">
            <h2 id="accounts-title" className="section-title">Active accounts</h2>
            {accounts.length ? (
              <ul className="profile-actions">
                {accounts.map((account) => (
                  <li key={account.id} className="profile-info">
                    <span>{account.name}</span>
                    <span className="profile-note">{account.currency || "Currency unavailable"}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="profile-note">No active accounts found.</p>}
          </section>
          <section className="profile-actions" aria-labelledby="cards-title">
            <h2 id="cards-title" className="section-title">Your cards</h2>
            {cards.length ? cards.map((card) => (
              <CreditCard key={card.id} holder={card.holder} lastFour={card.lastFour} expiry={card.expiry}
                label={card.active ? "bunq · Active card" : "bunq · Inactive card"} />
            )) : <p className="profile-note">No available cards found.</p>}
          </section>
        </>
      )}

      <div className="onboarding-actions">
        <Form method="post" action="/bunq/connect" className="signup-form">
          <input type="hidden" name="returnTo" value="/profile/bunq" />
          <button type="submit" className="button" disabled={submitting}>
            {submitting ? "Please wait…" : status === "disconnected" ? "Connect with bunq" : "Reconnect with bunq"}
          </button>
        </Form>
        {status !== "disconnected" && (
          <Form method="post">
            <button type="submit" name="intent" value="disconnect" className="button button-ghost button-danger" disabled={submitting}>
              Disconnect from Resetly
            </button>
          </Form>
        )}
        <p className="profile-note">
          Disconnecting removes your saved connection from Resetly. To revoke access in bunq too, open Profile → Settings → Security → My app connections in the bunq app.
        </p>
      </div>
    </main>
  );
}
