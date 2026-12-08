export type CardStats = {
  points: number;
  points_trend: "up" | "down" | "steady";
  streak_days: number;
  milestone_days: number;
  last_check_in: string | null;
  best_streak: number;
};

export const cardStatsColumns = "points, points_trend, streak_days, milestone_days, last_check_in, best_streak";

export const newUserStats: CardStats = {
  points: 0,
  points_trend: "steady",
  streak_days: 0,
  milestone_days: 7,
  last_check_in: null,
  best_streak: 0,
};

export const CHECK_IN_POINTS = 20;

export const levelStages = [1, 7, 30, 50, 100];

export const levelFor = (days: number) => Math.max(1, levelStages.filter((day) => days >= day).length);

export function levelProgress(days: number) {
  const level = levelFor(days);
  const nextStage = levelStages[level] as number | undefined;
  const left = nextStage === undefined ? 0 : nextStage - days;
  return {
    level,
    value: nextStage === undefined ? 1 : days,
    max: nextStage ?? 1,
    label: nextStage === undefined
      ? "Highest level reached"
      : `${left} ${left === 1 ? "day" : "days"} to level ${level + 1}`,
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;
const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function checkInWeek(stats: CardStats | null) {
  const now = new Date();
  const today = utcDay(now);
  const monday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - ((now.getUTCDay() + 6) % 7));
  const last = stats?.last_check_in && stats.streak_days > 0 ? new Date(stats.last_check_in) : null;
  const lastDay = last ? utcDay(last) : null;
  const firstDay = last ? utcDay(new Date(last.getTime() - (stats!.streak_days - 1) * DAY_MS)) : null;

  return weekdays.map((name, index) => {
    const day = utcDay(new Date(monday + index * DAY_MS));
    const done = firstDay !== null && lastDay !== null && day >= firstDay && day <= lastDay;
    const state = done ? "done" : day === today ? "today" : day > today ? "upcoming" : "missed";
    return { name, state, isToday: day === today };
  });
}

const STREAK_GRACE_MS = 32 * 60 * 60 * 1000;
const utcDay = (date: Date) => date.toISOString().slice(0, 10);

export function liveStreak(stats: CardStats) {
  const now = new Date();
  const last = stats.last_check_in ? new Date(stats.last_check_in) : null;
  const expired = last !== null && now.getTime() - last.getTime() > STREAK_GRACE_MS;
  return {
    stats: expired ? { ...stats, streak_days: 0 } : stats,
    checkedInToday: last !== null && utcDay(last) === utcDay(now),
  };
}
