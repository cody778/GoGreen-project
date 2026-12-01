import { data } from "react-router";
import type { Route } from "./+types/home";
import { CreditCard } from "../components/credit-card";
import { createSupabaseClient } from "../lib/supabase.server";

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

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth, error: authError } = await supabase.auth.getUser();

  if (authError && authError.name !== "AuthSessionMissingError") {
    return data({ stats: null, activityUnavailable: true }, { headers });
  }

  // The signed-out card remains a preview until sign-in is connected.
  const query = supabase
    .from("card_stats")
    .select("points, points_trend, streak_days, milestone_days");
  const { data: stats, error } = await (auth.user
    ? query.eq("user_id", auth.user.id)
    : query.eq("id", "demo")
  ).maybeSingle<CardStats>();

  if (error || !stats) {
    // Never substitute sample points for a signed-in user's balance.
    return data(
      { stats: auth.user ? null : previewStats, activityUnavailable: !!auth.user },
      { headers },
    );
  }

  return data({ stats, activityUnavailable: false }, { headers });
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
  const { stats, activityUnavailable } = loaderData;
  const streakDays = stats?.streak_days;
  const milestoneDays = stats?.milestone_days;

  return (
    <main className="page">
      <section className="points-card" aria-labelledby="points-title">
        <h1 id="points-title">Your points</h1>
        <div className="points-total">
          {stats && stats.points_trend !== "steady" && (
            <span
              className={`points-trend${stats.points_trend === "down" ? " points-trend-down" : ""}`}
              role="img"
              aria-label={stats.points_trend === "up" ? "Points increasing" : "Points decreasing"}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  d={stats.points_trend === "up" ? "M12 4 22 20H2Z" : "M2 4h20L12 20Z"}
                />
              </svg>
            </span>
          )}
          <p className="points-value">
            {stats?.points.toLocaleString("en-GB") ?? "—"}
          </p>
        </div>
      </section>

      <section className="streak" aria-labelledby="streak-title">
        <div className="streak-labels">
          <h2 id="streak-title">{streakDays ?? "—"} day streak</h2>
          {milestoneDays !== undefined && (
            <span>{milestoneDays}-day milestone</span>
          )}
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

      <CreditCard holder="Alex Morgan" lastFour="4242" expiry="08/29" />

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
    </main>
  );
}
