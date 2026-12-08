import { useState } from "react";
import { data, Link } from "react-router";
import type { Route } from "./+types/home";
import { CreditCard } from "../components/credit-card";
import { TabBar } from "../components/tab-bar";
import { createSupabaseClient } from "../lib/supabase.server";
import { readBunqConnection } from "../lib/bunq-oauth.server";
import { listBunqCards } from "../lib/bunq.server";

type CardStats = {
  points: number;
  points_trend: "up" | "down" | "steady";
  streak_days: number;
  milestone_days: number;
};

const previewStats: CardStats = {
  points: 250,
  points_trend: "up",
  streak_days: 7,
  milestone_days: 14,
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

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth, error: authError } = await supabase.auth.getUser();

  if (authError && authError.name !== "AuthSessionMissingError") {
    return data({ stats: null, activityUnavailable: true, cards: [], cardMessage: "Please log in again to load your card." }, { headers });
  }

  const query = supabase
    .from("card_stats")
    .select("points, points_trend, streak_days, milestone_days");
  const [{ data: stats, error }, cardData] = await Promise.all([
    (auth.user ? query.eq("user_id", auth.user.id) : query.eq("id", "demo")).maybeSingle<CardStats>(),
    loadCards(auth.user?.id),
  ]);
  return data({
    stats: !error && stats ? stats : auth.user ? null : previewStats,
    activityUnavailable: !!auth.user && (!!error || !stats),
    ...cardData,
  }, { headers });
}

export function headers({ loaderHeaders }: Route.HeadersArgs) {
  return loaderHeaders;
}

const transactions = [
  { id: 1, date: "1 Dec", description: "Coffee", amount: "−45.00" },
  { id: 2, date: "30 Nov", description: "Groceries", amount: "−238.50" },
  { id: 3, date: "29 Nov", description: "Metro", amount: "−24.00" },
];

export function meta({}: Route.MetaArgs) {
  return [
    { title: "My card · GoGreen" },
    { name: "description", content: "Your GoGreen card." },
  ];
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { stats, activityUnavailable, cards, cardMessage } = loaderData;
  const [selectedCardId, setSelectedCardId] = useState<number>();
  const card = cards.find((card) => card.id === selectedCardId) ?? cards[0];
  const streakDays = stats?.streak_days;
  const daysToNext = stats
    ? Math.max(stats.milestone_days - stats.streak_days, 0)
    : undefined;

  return (
    <main className="page">
      <img className="ambient-glow" src="/home/ambient-glow.svg" alt="" width="480" height="388" />
      <header className="top-bar">
        <div>
          <p className="greeting">Good evening,</p>
          <h1 className="user-name">Username</h1>
        </div>
        <div className="top-actions">
          <p className="points-pill">
            <img src="/home/star.svg" alt="" width="18" height="18" />
            <span className="sr-only">Points: </span>
            {stats?.points.toLocaleString("en-GB") ?? "—"}
            {stats && stats.points_trend !== "steady" && (
              <span
                className={`points-trend${stats.points_trend === "down" ? " points-trend-down" : ""}`}
                role="img"
                aria-label={stats.points_trend === "up" ? "Points increasing" : "Points decreasing"}
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d={stats.points_trend === "up" ? "M12 4 22 20H2Z" : "M2 4h20L12 20Z"} />
                </svg>
              </span>
            )}
          </p>
          <button type="button" className="icon-button" aria-label="Notifications">
            <img src="/home/bell.svg" alt="" width="20" height="20" />
          </button>
        </div>
      </header>

      <section className="streak" aria-labelledby="streak-title">
        <div className="streak-symbol" aria-hidden="true">
          <img className="symbol-glow" src="/home/streak-glow.svg" alt="" width="86" height="86" />
          <img className="symbol-ring-1" src="/home/streak-ring-1.svg" alt="" width="47.3" height="47.3" />
          <img className="symbol-ring-2" src="/home/streak-ring-2.png" alt="" width="56.76" height="56.76" />
          <img className="symbol-core" src="/home/streak-core.svg" alt="" width="61.92" height="61.92" />
          <img className="symbol-spark-small" src="/home/spark-small.svg" alt="" width="5.16" height="5.16" />
          <img className="symbol-spark-large" src="/home/spark-large.svg" alt="" width="7.31" height="7.31" />
        </div>
        <h2 id="streak-title" className="streak-count">
          <span className="streak-number">{streakDays ?? "—"}</span>
          <span className="streak-unit">day streak</span>
        </h2>
        <div className="streak-labels">
          <span className="level">Level 3</span>
          {daysToNext !== undefined && <span>{daysToNext} days to level 4</span>}
        </div>
        {stats && (
          <progress
            value={Math.min(stats.streak_days, stats.milestone_days)}
            max={stats.milestone_days}
            aria-labelledby="streak-title"
            aria-valuetext={`${stats.streak_days} of ${stats.milestone_days} days`}
          />
        )}
      </section>

      {activityUnavailable && (
        <p className="activity-notice" role="status">
          Your activity couldn’t be loaded. Please try again.
        </p>
      )}

      <button type="button" className="check-in">
        <img src="/home/check-large.svg" alt="" width="20" height="20" /> Check in for today
      </button>

      <ol className="week" aria-label="This week">
        {week.map((day) => (
          <li key={day.name} aria-label={`${day.name}: ${day.state}`}>
            <span className={day.state === "today" ? "week-label-today" : undefined}>
              {day.name[0]}
            </span>
            <span className={`week-dot week-${day.state}`}>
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
          {cardMessage} <Link to="/onboarding/card">Connect with bunq</Link>
        </p>
      )}

      <div className="tiles">
        <Link to="/money" className="tile tile-button">
          <span className="tile-value">
            <img src="/home/wallet.svg" alt="" width="20" height="20" /> €126
          </span>
          <span className="tile-note tile-note-money">Manage finances</span>
          <span className="tile-arrow">
            <img src="/profile/chevron-right.svg" alt="" width="20" height="20" />
          </span>
        </Link>
        <section className="tile">
          <p className="tile-value">
            <img src="/home/hourglass.svg" alt="" width="20" height="20" /> 1h 52m
          </p>
          <p className="tile-note tile-note-time">↓ 38% vs last week</p>
        </section>
      </div>

      <table className="transactions">
        <caption>Recent transactions</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Description</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
            <tr key={transaction.id}>
              <td>{transaction.date}</td>
              <td>{transaction.description}</td>
              <td>{transaction.amount}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <TabBar />
    </main>
  );
}

const week = [
  { name: "Monday", state: "done" },
  { name: "Tuesday", state: "done" },
  { name: "Wednesday", state: "done" },
  { name: "Thursday", state: "done" },
  { name: "Friday", state: "today" },
  { name: "Saturday", state: "upcoming" },
  { name: "Sunday", state: "upcoming" },
] as const;
