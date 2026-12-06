import { useState } from "react";
import type { Route } from "./+types/leaderboard";
import { TabBar } from "../components/tab-bar";

type Player = {
  rank: number;
  name: string;
  handle: string;
  level: number;
  days: number;
  you?: boolean;
};

const friends: Player[] = [
  { rank: 1, name: "user1", handle: "user1", level: 4, days: 73 },
  { rank: 2, name: "user2", handle: "user2", level: 4, days: 51 },
  { rank: 3, name: "user3", handle: "user3", level: 3, days: 44 },
  { rank: 4, name: "user4", handle: "user4", level: 3, days: 44 },
  { rank: 5, name: "You", handle: "username", level: 3, days: 42, you: true },
  { rank: 6, name: "user5", handle: "user5", level: 2, days: 12 },
  { rank: 7, name: "user6", handle: "user6", level: 2, days: 9 },
];

const global: Player[] = [
  { rank: 1, name: "user7", handle: "user7", level: 5, days: 412 },
  { rank: 2, name: "user8", handle: "user8", level: 5, days: 388 },
  { rank: 3, name: "user9", handle: "user9", level: 5, days: 351 },
  { rank: 4, name: "user10", handle: "user10", level: 5, days: 340 },
  { rank: 5, name: "user11", handle: "user11", level: 5, days: 322 },
  { rank: 6, name: "user12", handle: "user12", level: 5, days: 310 },
  { rank: 1284, name: "You", handle: "username", level: 3, days: 42, you: true },
];

const medals = ["gold", "silver", "bronze"];

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Leaderboard · GoGreen" },
    { name: "description", content: "See how your streak compares." },
  ];
}

export default function Leaderboard() {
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

      <ol className="ranks" aria-label="Ranking">
        {players.map((player) => (
          <li
            key={player.handle}
            className={rowClass(player)}
            aria-current={player.you ? "true" : undefined}
          >
            <span className="rank-number">
              <span className="sr-only">Place </span>
              {player.rank.toLocaleString("en-GB")}
            </span>
            <span className="avatar" aria-hidden="true">{initials(player)}</span>
            <span className="rank-name">
              <span>{player.name}</span>
              <span className="rank-handle">@{player.handle} · Level {player.level}</span>
            </span>
            <span className="rank-days">
              <strong>{player.days}</strong>
              <span aria-hidden="true">d</span>
              <span className="sr-only"> days</span>
            </span>
          </li>
        ))}
      </ol>

      <button type="button" className="invite">
        <img src="/home/plus.svg" alt="" width="18" height="18" />
        Invite friends to compete
      </button>

      <TabBar />
    </main>
  );
}

function rowClass(player: Player) {
  const medal = medals[player.rank - 1];
  return ["rank-row", medal && `rank-${medal}`, player.you && "rank-you"]
    .filter(Boolean)
    .join(" ");
}

function initials(player: Player) {
  return player.you ? "Me" : `U${player.name.slice(4)}`;
}
