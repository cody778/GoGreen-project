import { useCallback, useState } from "react";
import { data, Form, Link, redirect, useNavigation } from "react-router";
import type { Route } from "./+types/money";
import { BackButton } from "../components/back-button";
import { CreditCard } from "../components/credit-card";
import { SpendingSetup } from "../components/spending-setup";
import { getHabit } from "../lib/habits";
import { calculateSavings, calculateStreakSavings, formatMoney, parseMoneyPreferences, readMoneyPreferences } from "../lib/money";
import { cardStatsColumns, liveStreak, newUserStats, type CardStats } from "../lib/streak";
import { listBunqCards, listBunqTransactions } from "../lib/bunq.server";
import { readBunqConnection } from "../lib/bunq-oauth.server";
import { createSupabaseClient } from "../lib/supabase.server";
import { loadDemoTransactions } from "../lib/demo-transactions.server";

const connectionMessages: Record<string, string> = {
  cancelled: "You cancelled the bunq connection.",
  failed: "We couldn’t connect to bunq. Please try again.",
  unavailable: "The bunq connection is unavailable right now. Please try again later.",
};

async function loadBank(userId: string) {
  const empty = { cards: [] as Awaited<ReturnType<typeof listBunqCards>>, transactions: [] as Awaited<ReturnType<typeof listBunqTransactions>> };
  try {
    const connection = await readBunqConnection(userId);
    if (!connection) return { ...empty, status: "disconnected" as const, error: null };
    const [cards, transactions] = await Promise.allSettled([
      listBunqCards(connection), listBunqTransactions(connection, 20),
    ]);
    return {
      status: cards.status === "fulfilled" || transactions.status === "fulfilled" ? "connected" as const : "unavailable" as const,
      cards: cards.status === "fulfilled" ? cards.value : [],
      transactions: transactions.status === "fulfilled" ? transactions.value : [],
      error: transactions.status === "rejected" ? "Your purchases couldn’t be loaded. Try reconnecting to bunq."
        : cards.status === "rejected" ? "Your bunq card couldn’t be loaded." : null,
    };
  } catch {
    return { ...empty, status: "unavailable" as const, error: "Your bunq connection couldn’t be checked. Try reconnecting." };
  }
}

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return redirect("/login", { headers });
  const [{ data: saved, error }, bank] = await Promise.all([
    supabase.from("user_habits").select("habits").eq("user_id", auth.user.id).maybeSingle<{ habits: string[] }>(),
    loadBank(auth.user.id),
  ]);
  const samples = bank.cards.length
    ? await loadDemoTransactions(supabase)
    : { transactions: [], error: null };
  const selectedHabits = saved?.habits ?? [];
  const { data: stats, error: statsError } = await supabase.from("card_stats")
    .select(cardStatsColumns).eq("user_id", auth.user.id).maybeSingle<CardStats>();
  const streakDays = statsError ? null : liveStreak(stats ?? newUserStats).stats.streak_days;
  const message = connectionMessages[new URL(request.url).searchParams.get("bunq") ?? ""];
  return data({
    streakDays,
    selectedHabits, preferences: readMoneyPreferences(auth.user.user_metadata.habit_spending, selectedHabits),
    sampleTransactions: samples.transactions,
    samplesError: samples.error ? "We couldn’t load your sample purchases." : null,
    habitsError: error ? "Your habits couldn’t be loaded. Refresh the page to try again." : null,
    bank: { ...bank, error: typeof message === "string" ? message : bank.error },
  }, { headers });
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const fail = (error: string, status = 400) => data({ error, saved: false }, { status, headers });
  if (request.method !== "POST" || request.headers.get("Origin") !== new URL(request.url).origin) {
    return fail("Invalid request. Refresh this page and try again.", 403);
  }
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return redirect("/login", { headers });
  const { data: selected, error: habitsError } = await supabase.from("user_habits")
    .select("habits").eq("user_id", auth.user.id).maybeSingle<{ habits: string[] }>();
  if (habitsError) return fail("Your habits couldn’t be loaded. Please try again.", 503);
  const raw = (await request.formData()).get("settings");
  if (typeof raw !== "string" || raw.length > 64000) return fail("Enter your usual habit spending.");
  let input: unknown;
  try { input = JSON.parse(raw); } catch { return fail("Enter your usual habit spending."); }
  const result = parseMoneyPreferences(input, selected?.habits ?? []);
  if (result.error) return fail(result.error);
  const { error } = await supabase.auth.updateUser({ data: { habit_spending: result.preferences } });
  if (error) return fail("We couldn’t save your spending. Please try again.", 500);
  return data({ error: null, saved: true }, { headers });
}

export function headers({ loaderHeaders, actionHeaders }: Route.HeadersArgs) {
  return actionHeaders.has("Cache-Control") ? actionHeaders : loaderHeaders;
}

export function meta() {
  return [{ title: "Money · Resetly" }, { name: "description", content: "Your habit spending and recent purchases." }];
}

export default function Money({ loaderData }: Route.ComponentProps) {
  const { bank, selectedHabits, preferences, habitsError, sampleTransactions, samplesError, streakDays } = loaderData;
  const connecting = useNavigation().state !== "idle";
  const [editing, setEditing] = useState(false);
  const [selectedCardId, setSelectedCardId] = useState<number>();
  const finishSetup = useCallback(() => setEditing(false), []);
  const setupComplete = selectedHabits.length > 0 && preferences.habits.length === selectedHabits.length;
  const card = bank.cards.find((card) => card.id === selectedCardId) ?? bank.cards[0];
  const estimate = setupComplete ? calculateSavings({ ...preferences, reduction: 100 }) : null;
  const savedSoFar = setupComplete && streakDays !== null ? calculateStreakSavings(preferences, streakDays) : null;
  const purchases = [...sampleTransactions, ...bank.transactions];

  if (!habitsError && selectedHabits.length > 0 && (!setupComplete || editing)) {
    return <SpendingSetup key={JSON.stringify(selectedHabits)} names={selectedHabits} preferences={preferences} editing={setupComplete} onDone={finishSetup} />;
  }

  return (
    <main className="page money">
      <img className="ambient-glow" src="/money/ambient-glow.svg" alt="" width="520" height="380" />
      <header className="money-header">
        <BackButton to="/home" />
        <h1 className="user-name">Money</h1>
      </header>
      {bank.cards.length > 1 && <label className="card-picker">Your bunq card
        <select value={card.id} onChange={(event) => setSelectedCardId(Number(event.target.value))}>
          {bank.cards.map((item) => <option key={item.id} value={item.id}>{item.holder} · {item.lastFour || "••••"}</option>)}
        </select>
      </label>}
      <CreditCard
        holder={card?.holder ?? "Your bunq card"}
        lastFour={card?.lastFour ?? ""}
        expiry={card?.expiry ?? ""}
        label={card && !card.active ? "bunq · Inactive card" : "bunq"}
        saved={savedSoFar !== null ? formatMoney(savedSoFar, preferences.currency) : undefined}
        savedLabel="Saved so far"
      />
      {savedSoFar !== null && <p className="profile-note streak-savings-note">Estimated from your {streakDays}-day streak.</p>}
      {setupComplete && streakDays === null && <p className="profile-note">Your streak savings couldn’t be loaded.</p>}
      {bank.status === "connected" ? (
        <p className="card-notice"><Link to="/profile/bunq">Connected to bunq</Link></p>
      ) : (
        <Form method="post" action="/bunq/connect">
          <input type="hidden" name="returnTo" value="/money" />
          <button type="submit" className="button button-secondary" disabled={connecting}>
            {connecting ? "Connecting…" : bank.status === "unavailable" ? "Reconnect with bunq" : "Connect with bunq"}
          </button>
        </Form>
      )}
      {bank.error && <p className="field-error" role="alert">{bank.error}</p>}
      {habitsError && <p className="field-error" role="alert">{habitsError}</p>}
      {estimate ? <>
        <div className="section-head">
          <h2 className="section-title">Usual monthly spend</h2>
          <strong className="section-title spending-total">{formatMoney(estimate.monthlySpending, preferences.currency)}</strong>
        </div>
        {estimate.breakdown.length ? <ul className="spending">
          {estimate.breakdown.map((item) => {
            const share = estimate.monthlySpending ? item.monthlySpending / estimate.monthlySpending * 100 : 0;
            return <li key={item.name}>
              <div className="spending-row">
                <img src={getHabit(item.name).icon} alt="" width="18" height="18" />
                <span className="quest-title">{item.name}</span>
                <span className="spending-amount">
                  <span className="quest-title">{formatMoney(item.monthlySpending, preferences.currency)}</span>
                  <span className="quest-note">{item.purchases} {item.purchases === 1 ? "purchase" : "purchases"} / {item.period}</span>
                </span>
              </div>
              <progress value={share} max={100} aria-label={`${item.name} share of spending`} />
            </li>;
          })}
        </ul> : <p className="profile-note">No habits included in spending.</p>}
        {estimate.breakdown.length > 0 && <p className="profile-note">Estimated from your usual spending.</p>}
        <button type="button" className="button button-secondary spending-settings-button" onClick={() => setEditing(true)}>Edit spending settings</button>
      </> : !habitsError && <Link to="/profile/habits" className="button button-secondary">Choose your habits</Link>}
      <h2 className="section-title">Recent purchases</h2>
      {samplesError && <p className="field-error" role="alert">{samplesError}</p>}
      {purchases.length ? <ul className="purchases">
        {purchases.map((purchase) => {
          const sample = "isFlagged" in purchase;
          return <li key={`${sample ? "sample" : "bunq"}-${purchase.id}`} className={sample && purchase.isFlagged ? "purchase purchase-review" : "purchase"}>
            <span className="purchase-icon"><img src="/money/store.svg" alt="" width="20" height="20" /></span>
            <span className="quest-text">
              <span className="quest-title">{purchase.description}</span>
              <span className="quest-note">{purchase.date}{sample ? " · Sample" : ""}</span>
            </span>
            <span className="purchase-amount">
              <span className="quest-title">{purchase.amount}</span>
              <span className="purchase-tag">{sample ? purchase.isFlagged ? "Cigarettes" : "Normal" : "bunq"}</span>
            </span>
          </li>;
        })}
      </ul> : <p className="profile-note">{bank.status === "disconnected" ? "Connect bunq to see your purchases." : bank.error ? "Purchases couldn’t be loaded." : "No recent purchases."}</p>}
    </main>
  );
}
