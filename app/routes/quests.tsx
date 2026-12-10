import { data, redirect } from "react-router";
import type { Route } from "./+types/quests";
import { TabBar } from "../components/tab-bar";
import { CHECK_IN_POINTS, cardStatsColumns, liveStreak, newUserStats, type CardStats } from "../lib/streak";
import { createSupabaseClient } from "../lib/supabase.server";

type Reward = {
  title: string;
  note: string;
  cost: number;
  icon: string;
};

type Quest = {
  title: string;
  points: number;
  icon: string;
  progress: number;
  goal: number;
  note: string;
};

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    throw redirect("/login", { headers });
  }

  const { data: row, error } = await supabase
    .from("card_stats")
    .select(cardStatsColumns)
    .eq("user_id", auth.user.id)
    .maybeSingle<CardStats>();

  if (error) {
    return data({ stats: null, checkedInToday: false }, { headers });
  }

  return data(liveStreak(row ?? newUserStats), { headers });
}

const otherQuests: Quest[] = [
  { title: "Walk 8,000 steps", points: 50, icon: "activity", progress: 5240, goal: 8000, note: "5,240 / 8,000" },
  { title: "Hit the gym", points: 80, icon: "zap", progress: 0, goal: 1, note: "0 / 1 workout" },
  { title: "Add a new friend", points: 100, icon: "users", progress: 0, goal: 1, note: "Fill up your leaderboard" },
];

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Quests · Resetly" },
    { name: "description", content: "Earn points with daily quests and spend them on rewards." },
  ];
}

export default function Quests({ loaderData }: Route.ComponentProps) {
  const { stats, checkedInToday } = loaderData;
  const rewards: Reward[] = [
    {
      title: "Free Pass",
      note: stats ? `Slip once, keep your ${stats.streak_days}-day streak` : "Slip once, keep your streak",
      cost: 600,
      icon: "ticket",
    },
    { title: "10% gym discount", note: "Off your gym membership for 1 month", cost: 1200, icon: "activity-amber" },
  ];
  const quests: Quest[] = [
    {
      title: "Daily check-in",
      points: CHECK_IN_POINTS,
      icon: "check",
      progress: checkedInToday ? 1 : 0,
      goal: 1,
      note: checkedInToday ? "Done ✓" : "Check in on the home screen",
    },
    {
      title: "7-day streak",
      points: 150,
      icon: "hourglass",
      progress: Math.min(stats?.streak_days ?? 0, 7),
      goal: 7,
      note: stats ? `${Math.min(stats.streak_days, 7)} / 7 days` : "Keep checking in every day",
    },
    ...otherQuests,
  ];

  return (
    <main className="page quests">
      <h1 className="page-title">Quests</h1>

      <section className="balance" aria-label="Your points">
        <div className="balance-text">
          {stats && <p className="sr-only">Your points: {stats.points.toLocaleString("en-GB")}</p>}
          <p className="balance-main" aria-hidden="true">
            <span className="balance-label">Your points</span>
            <br />
            <strong className="balance-number">{stats?.points.toLocaleString("en-GB") ?? "—"}</strong>
          </p>
          {checkedInToday && <span className="balance-note">+{CHECK_IN_POINTS} earned today</span>}
          {!stats && <span className="balance-note">Your points couldn’t be loaded.</span>}
        </div>
        <span className="balance-icon">
          <img src="/quests/star-large.svg" alt="" width="32" height="32" />
        </span>
      </section>

      <h2 className="section-title">Spend points</h2>
      {rewards.map((reward) => (
        <div key={reward.title} className="reward">
          <span className="quest-icon reward-icon">
            <img src={`/quests/${reward.icon}.svg`} alt="" width="24" height="24" />
          </span>
          <span className="quest-text">
            <span className="quest-title">{reward.title}</span>
            <span className="quest-note">{reward.note}</span>
          </span>
          <button type="button" className="reward-cost" aria-disabled="true" aria-label={`${reward.cost.toLocaleString("en-GB")} points`}>
            {reward.cost.toLocaleString("en-GB")} pts
          </button>
        </div>
      ))}

      <div className="section-head">
        <h2 className="section-title">Daily quests</h2>
        <span className="quest-note">Resets in 6h 12m</span>
      </div>
      <ul className="quest-list">
        {quests.map((quest) => {
          const done = quest.progress >= quest.goal;
          return (
            <li key={quest.title} className="quest">
              <span className={done ? "quest-icon quest-icon-done" : "quest-icon"}>
                <img src={`/quests/${quest.icon}.svg`} alt="" width="24" height="24" />
              </span>
              <span className="quest-text">
                <span className="quest-top">
                  <span className="quest-title">{quest.title}</span>
                  <span className="quest-reward">
                    <img src="/quests/star-small.svg" alt="" width="14" height="14" />
                    <span>+{quest.points}<span className="sr-inline"> points</span></span>
                  </span>
                </span>
                <progress
                  value={quest.progress}
                  max={quest.goal}
                  aria-label={`${quest.title} progress`}
                  aria-valuetext={`${Math.round(Math.min(quest.progress / quest.goal, 1) * 100)}%`}
                />
                <span className="quest-note">{quest.note}</span>
              </span>
            </li>
          );
        })}
      </ul>

      <TabBar />
    </main>
  );
}
