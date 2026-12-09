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

// Match public.check_in() and the app's transaction dates, including daylight saving time.
export const CHECK_IN_TIME_ZONE = "Europe/Copenhagen";
const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: CHECK_IN_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
});

export function checkInDay(date = new Date()) {
  const parts = dayFormatter.formatToParts(date);
  const part = (type: string) => Number(parts.find((item) => item.type === type)!.value);
  return Date.UTC(part("year"), part("month") - 1, part("day")) / DAY_MS;
}

export function nextCheckInAt(now = new Date()) {
  const today = checkInDay(now);
  // Find the next local midnight; DST means a calendar day is not always 24 hours.
  let start = now.getTime();
  let end = start + 26 * 60 * 60 * 1000;
  while (end - start > 1) {
    const middle = Math.floor((start + end) / 2);
    if (checkInDay(new Date(middle)) === today) start = middle;
    else end = middle;
  }
  return end;
}

export function checkInWeek(stats: CardStats | null, now = new Date()) {
  const today = checkInDay(now);
  const monday = today - ((new Date(today * DAY_MS).getUTCDay() + 6) % 7);
  const last = stats?.last_check_in && stats.streak_days > 0 ? new Date(stats.last_check_in) : null;
  const lastDay = last ? checkInDay(last) : null;
  const firstDay = lastDay !== null ? lastDay - (stats!.streak_days - 1) : null;

  return weekdays.map((name, index) => {
    const day = monday + index;
    const done = firstDay !== null && lastDay !== null && day >= firstDay && day <= lastDay;
    const state = done ? "done" : day === today ? "today" : day > today ? "upcoming" : "missed";
    return { name, state, isToday: day === today };
  });
}

const STREAK_GRACE_MS = 32 * 60 * 60 * 1000;

export function liveStreak(stats: CardStats, now = new Date()) {
  const last = stats.last_check_in ? new Date(stats.last_check_in) : null;
  const expired = last !== null && now.getTime() - last.getTime() > STREAK_GRACE_MS;
  return {
    stats: expired ? { ...stats, streak_days: 0 } : stats,
    checkedInToday: last !== null && checkInDay(last) === checkInDay(now),
  };
}
