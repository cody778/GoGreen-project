import { useEffect, useState } from "react";
import { data, Form, Link, redirect, useNavigation, useRevalidator } from "react-router";
import type { Route } from "./+types/home";
import { CreditCard } from "../components/credit-card";
import { MoneyAmount } from "../components/money-amount";
import { TabBar } from "../components/tab-bar";
import { createSupabaseClient } from "../lib/supabase.server";
import { cardStatsColumns, checkInDay, checkInWeek, levelProgress, liveStreak, newUserStats, nextCheckInAt, type CardStats } from "../lib/streak";
import { readBunqConnection } from "../lib/bunq-oauth.server";
import { listBunqCards, listBunqTransactions } from "../lib/bunq.server";
import { loadDemoTransactions } from "../lib/demo-transactions.server";
import { calculateStreakSavings, formatMoney, readMoneyPreferences } from "../lib/money";

const previewStats: CardStats = {
  points: 250,
  points_trend: "up",
  streak_days: 7,
  milestone_days: 14,
  last_check_in: null,
  best_streak: 7,
};

async function loadCards(userId?: string) {
  if (!userId) return { cards: [], cardMessage: "Log in and connect your bunq account to see your card." };
  try {
    const connection = await readBunqConnection(userId);
    if (!connection) return { cards: [], cardMessage: "Connect your bunq account to see your card." };
    const cards = await listBunqCards(connection);
    return { cards, cardMessage: cards.length ? null : "No available cards were found in your bunq account." };
  } catch {
    return { cards: [], cardMessage: "We couldn’t load your bunq card. Please try again or reconnect." };
  }
}

async function loadTransactions(userId?: string, hasSamples = false) {
  if (!userId) return { transactions: [], transactionMessage: "Log in and connect your bunq account to see your transactions." };
  try {
    const connection = await readBunqConnection(userId);
    if (!connection) return { transactions: [], transactionMessage: "Connect your bunq account to see your transactions." };
    const transactions = await listBunqTransactions(connection);
    return { transactions, transactionMessage: transactions.length || hasSamples ? null : "No transactions found in your active bunq accounts." };
  } catch {
    return { transactions: [], transactionMessage: "We couldn’t load your bunq transactions. Please try again or reconnect." };
  }
}

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth, error: authError } = await supabase.auth.getUser();

  if (authError && authError.name !== "AuthSessionMissingError") {
    return data({
      username: "Username", stats: null, activityUnavailable: true,
      moneySaved: null,
      checkedInToday: false, week: checkInWeek(null),
      cards: [], cardMessage: "Please log in again to load your card.",
      transactions: [], transactionMessage: "Please log in again to load your transactions.",
    }, { headers });
  }

  const cardData = await loadCards(auth.user?.id);
  const { transactions: sampleTransactions, error: sampleError } = cardData.cards.length
    ? await loadDemoTransactions(supabase)
    : { transactions: [], error: null };

  const query = supabase
    .from("card_stats")
    .select(cardStatsColumns);
  const [{ data: row, error }, bankTransactions, { data: profile }, { data: savedHabits, error: habitsError }] = await Promise.all([
    (auth.user ? query.eq("user_id", auth.user.id) : query.eq("id", "demo")).maybeSingle<CardStats>(),
    loadTransactions(auth.user?.id, sampleTransactions.length > 0),
    auth.user
      ? supabase.from("profiles").select("username").eq("id", auth.user.id).maybeSingle<{ username: string }>()
      : { data: null },
    auth.user
      ? supabase.from("user_habits").select("habits").eq("user_id", auth.user.id).maybeSingle<{ habits: string[] }>()
      : { data: null, error: null },
  ]);
  const transactionData = {
    transactions: [...sampleTransactions, ...bankTransactions.transactions],
    transactionMessage: sampleError
      ? "We couldn’t load the sample transactions or update your points. Please try again."
      : bankTransactions.transactionMessage,
  };
  const username = profile?.username ?? auth.user?.user_metadata.username ?? "Username";

  if (error) {
    const stats = auth.user ? null : previewStats;
    return data({
      username,
      stats,
      moneySaved: null,
      activityUnavailable: !!auth.user,
      checkedInToday: false,
      week: checkInWeek(stats),
      ...cardData,
      ...transactionData,
    }, { headers });
  }

  const streak = liveStreak(row ?? (auth.user ? newUserStats : previewStats));
  const names = savedHabits?.habits ?? [];
  const preferences = readMoneyPreferences(auth.user?.user_metadata.habit_spending, names);
  const moneySaved = !habitsError && names.length > 0 && preferences.habits.length === names.length
    ? formatMoney(calculateStreakSavings(preferences, streak.stats.streak_days), preferences.currency)
    : null;
  return data({
    username,
    moneySaved,
    ...streak,
    activityUnavailable: false,
    week: checkInWeek(streak.stats),
    ...cardData,
    ...transactionData,
  }, { headers });
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    throw redirect("/login", { headers });
  }

  const { error } = await supabase.rpc("check_in");

  if (error) {
    return data({ error: "We couldn’t check you in. Please try again." }, { status: 500, headers });
  }

  return data({ error: null }, { headers });
}

export function headers({ loaderHeaders }: Route.HeadersArgs) {
  return loaderHeaders;
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "My card · Resetly" },
    { name: "description", content: "Your Resetly card." },
  ];
}

export default function Home({ loaderData, actionData }: Route.ComponentProps) {
  const { username, stats, activityUnavailable, checkedInToday, week, cards, cardMessage, transactions, transactionMessage, moneySaved } = loaderData;
  const { revalidate } = useRevalidator();

  useEffect(() => {
    let day = checkInDay();
    let timer: ReturnType<typeof setTimeout>;
    const refreshDay = () => {
      clearTimeout(timer);
      const today = checkInDay();
      if (today !== day) {
        day = today;
        void revalidate();
      }
      timer = setTimeout(refreshDay, nextCheckInAt() - Date.now() + 50);
    };
    refreshDay();
    window.addEventListener("focus", refreshDay);
    window.addEventListener("pageshow", refreshDay);
    document.addEventListener("visibilitychange", refreshDay);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", refreshDay);
      window.removeEventListener("pageshow", refreshDay);
      document.removeEventListener("visibilitychange", refreshDay);
    };
  }, [revalidate]);
  const submitting = useNavigation().formMethod === "POST";
  const [selectedCardId, setSelectedCardId] = useState<number>();
  const card = cards.find((card) => card.id === selectedCardId) ?? cards[0];
  const streakDays = stats?.streak_days;
  const progress = stats ? levelProgress(stats.streak_days) : undefined;

  return (
    <main className="page">
      <img className="ambient-glow" src="/home/ambient-glow.svg" alt="" width="480" height="388" />
      <header className="top-bar">
        <div>
          <p className="greeting">Welcome,</p>
          <h1 className="user-name">{username}</h1>
        </div>
        <div className="top-actions">
          <p className="points-pill">
            <img src="/home/star.svg" alt="" width="18" height="18" />
            <span>
              <span className="sr-inline">Points: </span>
              {stats?.points.toLocaleString("en-GB") ?? "—"}
              {stats && stats.points_trend !== "steady" && (
                <>
                  <span
                    className={`points-trend${stats.points_trend === "down" ? " points-trend-down" : ""}`}
                    aria-hidden="true"
                  >
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                      <path d={stats.points_trend === "up" ? "M12 4 22 20H2Z" : "M2 4h20L12 20Z"} />
                    </svg>
                  </span>
                  <span className="sr-inline">, {stats.points_trend === "up" ? "increasing" : "decreasing"}</span>
                </>
              )}
            </span>
          </p>
          <Link to="/notifications" className="icon-button" aria-label="Notifications">
            <img src="/home/bell.svg" alt="" width="20" height="20" />
          </Link>
        </div>
      </header>

      <section className="streak" aria-labelledby="streak-title">
        <div className="streak-symbol" aria-hidden="true">
          <img src={`/profile/symbol-${progress?.level ?? 1}.svg`} alt="" width="88" height="88" />
        </div>
        <h2 id="streak-title" className="streak-count">
          <span className="streak-number">{streakDays ?? "—"}</span>{" "}
          <span className="streak-unit">day streak</span>
        </h2>
        <div className="streak-labels" aria-hidden="true">
          {progress && <span className="level">Level {progress.level}</span>}
          {progress && <span>{progress.label}</span>}
        </div>
        {progress && (
          <progress value={progress.value} max={progress.max} aria-hidden="true" />
        )}
      </section>

      {activityUnavailable && (
        <p className="activity-notice" role="status">
          Your activity couldn’t be loaded. Please try again.
        </p>
      )}

      <Form method="post">
        <button
          type="submit"
          className="check-in"
          aria-disabled={checkedInToday || submitting}
          onClick={(event) => {
            if (checkedInToday || submitting) event.preventDefault();
          }}
        >
          <img src="/home/check-large.svg" alt="" width="20" height="20" />{" "}
          {checkedInToday ? "Checked in for today" : submitting ? "Checking in…" : "Check in for today"}
        </button>
      </Form>
      {actionData?.error && (
        <p className="field-error" role="alert">{actionData.error}</p>
      )}

      <ol className="week" aria-hidden="true">
        {week.map((day) => (
          <li key={day.name} aria-label={`${day.name}: ${day.state}`}>
            <span className={day.isToday ? "week-label-today" : undefined}>
              {day.name[0]}
            </span>
            <span className={`week-dot week-${day.state === "missed" ? "upcoming" : day.state}`}>
              {day.state === "done" && <img src="/home/check.svg" alt="" width="16" height="16" />}
            </span>
          </li>
        ))}
      </ol>

      {cards.length > 1 && (
        <label className="card-picker">
          Your bunq card
          <select value={card.id} onChange={(event) => setSelectedCardId(Number(event.target.value))}>
            {cards.map((card) => (
              <option key={card.id} value={card.id}>
                {card.holder} · {card.lastFour || "••••"}{card.active ? "" : " · Inactive"}
              </option>
            ))}
          </select>
        </label>
      )}
      <CreditCard
        holder={card?.holder ?? "Your bunq card"}
        lastFour={card?.lastFour ?? ""}
        expiry={card?.expiry ?? ""}
        label={card && !card.active ? "bunq · Inactive card" : "bunq"}
      />
      {cardMessage && (
        <p className="card-notice" role="status">
          {cardMessage} <Link to="/profile/bunq">Connect with bunq</Link>
        </p>
      )}

      <div className="tiles">
        <Link to="/money" className="tile tile-button money-tile">
          <span className="tile-value">
            <img src="/home/wallet.svg" alt="" width="20" height="20" /> <MoneyAmount value={moneySaved ?? "—"} />
          </span>
          <span className="tile-note tile-note-money">Finances</span>
          <span className="tile-arrow" aria-hidden="true" />
        </Link>
        <section className="tile">
          <p className="tile-value">
            <img src="/home/hourglass.svg" alt="" width="20" height="20" /> 1h 52m
          </p>
          <p className="tile-note tile-note-time">↓ 38% vs last week</p>
        </section>
      </div>

      <table className="transactions">
        <caption>Recent bunq transactions</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Description</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          {transactionMessage && (
            <tr>
              <td colSpan={3} role="status" style={{ whiteSpace: "normal", textAlign: "left" }}>
                {transactionMessage}
              </td>
            </tr>
          )}
          {transactions.map((transaction) => (
            <tr key={transaction.id}>
              <td>{transaction.date}</td>
              <td style={{ overflowWrap: "anywhere" }}>
                {transaction.description}
                {"isFlagged" in transaction && (
                  <span className={`transaction-tag${transaction.isFlagged ? " transaction-flagged" : ""}`}>
                    {transaction.isFlagged ? "Cigarettes · −10 points" : "Normal"}
                    <span className="transaction-sample">Sample</span>
                  </span>
                )}
              </td>
              <td>{transaction.amount}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <TabBar />
    </main>
  );
}
