import { useState } from "react";
import { data, Link, redirect } from "react-router";
import type { Route } from "./+types/leaderboard";
import { TabBar } from "../components/tab-bar";
import { levelFor } from "../lib/streak";
import { createSupabaseClient } from "../lib/supabase.server";

type Player = {
  rank: number;
  name: string;
  handle: string;
  level: number;
  days: number;
  you?: boolean;
};

const medals = ["gold", "silver", "bronze"];

type LeaderboardRow = { rank: number; username: string; streak_days: number; is_me: boolean };

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    throw redirect("/login", { headers });
  }

  const [{ data: result, error }, { data: people }] = await Promise.all([
    supabase.rpc("leaderboard"),
    supabase.rpc("friends_overview"),
  ]);
  const rows = result as LeaderboardRow[] | null;
  const friendNames = new Set(
    ((people ?? []) as { username: string; relation: string }[])
      .filter((person) => person.relation === "friend")
      .map((person) => person.username),
  );

  if (error || !rows) {
    return data({ friends: [] as Player[], global: [] as Player[], unavailable: true }, { headers });
  }

  const players: Player[] = rows.map((row, index) => ({
    rank: index + 1,
    name: row.username,
    handle: row.username,
    level: levelFor(row.streak_days),
    days: row.streak_days,
    you: row.is_me,
  }));
  const top = players.slice(0, 10);
  const me = players.find((player) => player.you);

  return data(
    {
      friends: players
        .filter((player) => player.you || friendNames.has(player.handle))
        .map((player, index) => ({ ...player, rank: index + 1 })),
      global: me && !top.includes(me) ? [...top, me] : top,
      unavailable: false,
    },
    { headers },
  );
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Leaderboard · Resetly" },
    { name: "description", content: "See how your streak compares." },
  ];
}

export default function Leaderboard({ loaderData }: Route.ComponentProps) {
  const { friends, global, unavailable } = loaderData;
  const [scope, setScope] = useState<"friends" | "global">("friends");
  const players = scope === "friends" ? friends : global;

  return (
    <main className="page leaderboard">
      <h1 className="page-title">Leaderboard</h1>

      <div className="segmented" role="group" aria-label="Leaderboard type">
        {(["friends", "global"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={scope === option}
            onClick={() => setScope(option)}
          >
            {option === "friends" ? "Friends" : "Global"}
          </button>
        ))}
      </div>

      {unavailable && (
        <p className="activity-notice" role="status">
          The leaderboard couldn’t be loaded. Please try again.
        </p>
      )}

      <ol className="ranks" aria-label="Ranking">
        {players.map((player) => (
          <li
            key={player.handle}
            className={rowClass(player)}
            aria-current={player.you ? "true" : undefined}
          >
            <span className="rank-number">
              <span className="sr-inline">Place </span>
              {player.rank.toLocaleString("en-GB")}
            </span>
            <span className="avatar" aria-hidden="true">{initials(player)}</span>
            <span className="rank-name">
              <span>{player.name}</span>
              <span className="rank-handle"><span aria-hidden="true">@{player.handle} · </span>Level {player.level}</span>
            </span>
            <span className="rank-days">
              <strong>{player.days}</strong>
              <span className="rank-unit" aria-hidden="true">d</span>
              <span className="sr-inline"> days</span>
            </span>
          </li>
        ))}
      </ol>

      <Link to="/friends?from=leaderboard" className="invite">
        <img src="/home/plus.svg" alt="" width="18" height="18" />
        Invite friends to compete
      </Link>

      <TabBar />
    </main>
  );
}

function rowClass(player: Player) {
  const medal = player.days > 0 ? medals[player.rank - 1] : undefined;
  return ["rank-row", medal && `rank-${medal}`, player.you && "rank-you"]
    .filter(Boolean)
    .join(" ");
}

function initials(player: Player) {
  return player.you ? "Me" : player.name[0].toUpperCase();
}
