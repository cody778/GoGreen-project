import type { Route } from "./+types/quests";
import { TabBar } from "../components/tab-bar";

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

const rewards: Reward[] = [
  { title: "Free Pass", note: "Slip once, keep your 42-day streak", cost: 600, icon: "ticket" },
  { title: "10% gym discount", note: "Off your gym membership for 1 month", cost: 1200, icon: "activity-amber" },
];

const quests: Quest[] = [
  { title: "Daily check-in", points: 20, icon: "check", progress: 1, goal: 1, note: "Done ✓" },
  { title: "Walk 8,000 steps", points: 50, icon: "activity", progress: 5240, goal: 8000, note: "5,240 / 8,000" },
  { title: "Hit the gym", points: 80, icon: "zap", progress: 0, goal: 1, note: "0 / 1 workout" },
  { title: "Add a new friend", points: 100, icon: "users", progress: 0, goal: 1, note: "Fill up your leaderboard" },
];

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Quests · GoGreen" },
    { name: "description", content: "Earn points with daily quests and spend them on rewards." },
  ];
}

export default function Quests() {
  return (
    <main className="page quests">
      <h1 className="page-title">Quests</h1>

      <section className="balance" aria-label="Your points">
        <div className="balance-text">
          <span className="balance-label">Your points</span>
          <strong className="balance-number">1,250</strong>
          <span className="balance-note">+180 earned today</span>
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
          <button type="button" className="reward-cost">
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
                    +{quest.points}
                    <span className="sr-only"> points</span>
                  </span>
                </span>
                <progress value={quest.progress} max={quest.goal} aria-label={`${quest.title} progress`} />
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
