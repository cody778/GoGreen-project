export const currencies = ["EUR", "DKK", "GBP", "USD"] as const;
export const spendingPeriods = ["day", "week", "month"] as const;
export type Currency = typeof currencies[number];
export type SpendingPeriod = typeof spendingPeriods[number];
type HabitSpending = {
  name: string;
  amountMinor: number;
  purchases: number;
  period: SpendingPeriod;
  skipped?: false;
};
export type HabitBudget = HabitSpending | { name: string; skipped: true };
export type MoneyPreferences = { currency: Currency; reduction: number; habits: HabitBudget[] };
export type BudgetDraft = { name: string; amount: string; purchases: string; period: SpendingPeriod; skipped?: boolean };

export function formatMoney(minor: number, currency: string) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(minor / 100);
}

export function parseAmount(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d{1,5}([.,]\d{1,2})?$/.test(value.trim())) return null;
  const [whole, fraction = ""] = value.trim().replace(",", ".").split(".");
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return minor <= 1000000 ? minor : null;
}

export function parseMoneyPreferences(value: unknown, selectedHabits: string[]):
  | { preferences: MoneyPreferences; error?: never }
  | { preferences?: never; error: string } {
  if (!value || typeof value !== "object") return { error: "Enter your usual habit spending." };
  const input = value as Record<string, unknown>;
  if (!currencies.includes(input.currency as Currency)) return { error: "Choose a supported currency." };
  if (![25, 50, 75, 100].includes(input.reduction as number)) return { error: "Choose how much you want to cut back." };
  if (!selectedHabits.length) return { error: "Choose at least one habit first." };
  if (!Array.isArray(input.habits) || input.habits.length !== selectedHabits.length) {
    return { error: "Your habits changed. Refresh this page and try again." };
  }
  const budgets: HabitBudget[] = [];
  for (const name of selectedHabits) {
    const matches = input.habits.filter((entry) => entry && typeof entry === "object" && entry.name === name);
    if (matches.length !== 1) return { error: "Your habits changed. Refresh this page and try again." };
    const entry = matches[0];
    if (entry.skipped !== undefined && typeof entry.skipped !== "boolean") return { error: `${name}: choose whether this habit applies.` };
    if (entry.skipped === true) {
      budgets.push({ name, skipped: true });
      continue;
    }
    const amountMinor = parseAmount(entry.amount);
    if (amountMinor === null) return { error: `${name}: enter a cost from 0 to 10,000, with up to two decimals.` };
    if (typeof entry.purchases !== "string" || !/^\d{1,3}$/.test(entry.purchases)
      || Number(entry.purchases) < 1 || Number(entry.purchases) > 100) {
      return { error: `${name}: enter how often you buy it, from 1 to 100 times.` };
    }
    if (!spendingPeriods.includes(entry.period)) return { error: `${name}: choose day, week or month.` };
    budgets.push({ name, amountMinor, purchases: Number(entry.purchases), period: entry.period });
  }
  return { preferences: { currency: input.currency as Currency, reduction: input.reduction as number, habits: budgets } };
}

export function readMoneyPreferences(value: unknown, selectedHabits: string[]): MoneyPreferences {
  const input = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const entries = Array.isArray(input.habits) ? input.habits : [];
  const habits: HabitBudget[] = [];
  for (const name of selectedHabits) {
    const entry = entries.find((entry) => entry && typeof entry === "object" && entry.name === name);
    if (entry?.skipped === true) {
      habits.push({ name, skipped: true });
      continue;
    }
    if (entry?.skipped !== undefined && entry.skipped !== false) continue;
    if (!entry || !Number.isInteger(entry.amountMinor) || entry.amountMinor < 0 || entry.amountMinor > 1000000
      || !Number.isInteger(entry.purchases) || entry.purchases < 1 || entry.purchases > 100
      || !spendingPeriods.includes(entry.period)) continue;
    habits.push({ name, amountMinor: entry.amountMinor, purchases: entry.purchases, period: entry.period });
  }
  return {
    currency: currencies.includes(input.currency as Currency) ? input.currency as Currency : "EUR",
    reduction: [25, 50, 75, 100].includes(input.reduction as number) ? input.reduction as number : 50,
    habits,
  };
}

export function budgetDrafts(preferences: MoneyPreferences, names: string[]): BudgetDraft[] {
  return names.map((name) => {
    const saved = preferences.habits.find((habit) => habit.name === name);
    const spending = saved && !saved.skipped ? saved : undefined;
    return {
      name, amount: spending ? (spending.amountMinor / 100).toFixed(2) : "",
      purchases: String(spending?.purchases ?? 1), period: spending?.period ?? "week", skipped: saved?.skipped ?? false,
    };
  });
}

export function calculateSavings(preferences: MoneyPreferences) {
  const periodsPerYear = { day: 365, week: 52, month: 12 };
  const included = preferences.habits.filter((habit): habit is HabitSpending => !habit.skipped);
  const breakdown = included.map((habit) => {
    const yearly = habit.amountMinor * habit.purchases * periodsPerYear[habit.period];
    return { name: habit.name, purchases: habit.purchases, period: habit.period, monthlySpending: Math.round(yearly / 12), monthlySavings: Math.round(yearly * preferences.reduction / 1200) };
  });
  const yearly = included.reduce((sum, habit) => sum + habit.amountMinor * habit.purchases * periodsPerYear[habit.period], 0);
  const savings = yearly * preferences.reduction / 100;
  return {
    monthlySpending: Math.round(yearly / 12), weeklySavings: Math.round(savings / 52),
    monthlySavings: Math.round(savings / 12), yearlySavings: Math.round(savings), breakdown,
  };
}

export function calculateStreakSavings(preferences: MoneyPreferences, streakDays: number) {
  if (!Number.isSafeInteger(streakDays) || streakDays < 0) return 0;
  const daysPerPeriod = { day: 1, week: 7, month: 365 / 12 };
  const dailySpending = preferences.habits.reduce((sum, habit) => habit.skipped
    ? sum
    : sum + habit.amountMinor * habit.purchases / daysPerPeriod[habit.period], 0);
  return Math.round(dailySpending * streakDays);
}

