import assert from "node:assert/strict";
import test from "node:test";
import { budgetDrafts, calculateSavings, calculateStreakSavings, formatMoney, parseAmount, parseMoneyPreferences, readMoneyPreferences } from "../app/lib/money.ts";
import { liveStreak, newUserStats } from "../app/lib/streak.ts";
import { bunqReturnTo } from "../app/lib/bunq-return.ts";

const draft = { currency: "EUR", reduction: 50, habits: [
  { name: "Smoking", amount: "10.00", purchases: "3", period: "week" },
  { name: "Late-night snacks", amount: "12.50", purchases: "4", period: "month" },
] };
const names = draft.habits.map((habit) => habit.name);

test("calculates savings from actual inputs, frequency and the chosen reduction", () => {
  const { preferences } = parseMoneyPreferences(draft, names);
  const savings = calculateSavings(preferences);
  assert.equal(savings.monthlySpending, 18000);
  assert.equal(savings.monthlySavings, 9000);
  assert.equal(savings.yearlySavings, 108000);
  assert.equal(savings.breakdown[0].monthlySavings, 6500);
  assert.equal(savings.breakdown[1].monthlySavings, 2500);
  assert.equal(calculateSavings({ ...preferences, reduction: 100 }).monthlySavings, 18000);
});

test("uses 365 daily purchases per year and rounds only at the result", () => {
  const savings = calculateSavings({ currency: "DKK", reduction: 25, habits: [{ name: "Coffee", amountMinor: 125, purchases: 2, period: "day" }] });
  assert.equal(savings.yearlySavings, 22813);
  assert.equal(savings.monthlySavings, 1901);
});

test("accepts decimal commas without floating-point currency errors", () => {
  assert.equal(parseAmount(" 12,50 "), 1250);
  assert.equal(parseAmount("0.29"), 29);
  assert.equal(parseAmount("0"), 0);
  for (const value of ["", " ", "-10", "1e3", "Infinity", "2.345", "10,000", "10000.01", null, 25]) {
    assert.equal(parseAmount(value), null);
  }
});

test("rejects forged or stale selections, duplicates, unknown currencies and bad frequency", () => {
  for (const input of [
    { ...draft, currency: "BOGUS" }, { ...draft, reduction: 200 },
    { ...draft, habits: draft.habits.slice(0, 1) },
    { ...draft, habits: [draft.habits[0], draft.habits[0]] },
    ...["0", "-1", "1.5", "101", ""].map((purchases) => ({ ...draft, habits: [{ ...draft.habits[0], purchases }, draft.habits[1]] })),
    { ...draft, habits: [{ ...draft.habits[0], period: "year" }, draft.habits[1]] },
  ]) assert.ok(parseMoneyPreferences(input, names).error);
  assert.ok(parseMoneyPreferences(draft, []).error);
});

test("restores account preferences, leaves new habits blank, and drops removed habits", () => {
  const { preferences } = parseMoneyPreferences(draft, names);
  assert.deepEqual(readMoneyPreferences(preferences, names), preferences);
  assert.deepEqual(parseMoneyPreferences({ ...preferences, habits: budgetDrafts(preferences, names) }, names).preferences, preferences);
  const selected = ["Smoking", "Nail biting"];
  const restored = readMoneyPreferences(preferences, selected);
  assert.deepEqual(restored.habits.map((habit) => habit.name), ["Smoking"]);
  assert.equal(budgetDrafts(restored, selected)[1].amount, "");
});

test("handles zero-cost habits and invalid saved metadata without fabricating savings", () => {
  const result = parseMoneyPreferences({ currency: "EUR", reduction: 100, habits: [{ name: "Nail biting", amount: "0", purchases: "1", period: "day" }] }, ["Nail biting"]);
  assert.equal(calculateSavings(result.preferences).yearlySavings, 0);
  assert.equal(readMoneyPreferences({ habits: [{ name: "Nail biting", amountMinor: -100, purchases: 2, period: "day" }] }, ["Nail biting"]).habits.length, 0);
  assert.deepEqual(readMoneyPreferences(null, ["Smoking"]), { currency: "EUR", reduction: 50, habits: [] });
});

test("bunq returns to Money and only allows known app destinations", () => {
  for (const destination of ["/money", "/profile/bunq", "/onboarding/card"]) assert.equal(bunqReturnTo(destination), destination);
  for (const destination of ["https://example.com", "//example.com", "/money?next=evil", null]) assert.equal(bunqReturnTo(destination), "/onboarding/card");
});

test("skipping a habit persists without an amount and excludes it from calculations", () => {
  const input = { ...draft, habits: [{ name: "Smoking", skipped: true }, draft.habits[1]] };
  const { preferences } = parseMoneyPreferences(input, names);
  assert.deepEqual(preferences.habits[0], { name: "Smoking", skipped: true });
  assert.deepEqual(readMoneyPreferences(preferences, names), preferences);
  assert.equal(budgetDrafts(preferences, names)[0].skipped, true);
  assert.equal(calculateSavings(preferences).monthlySpending, 5000);
  assert.deepEqual(calculateSavings(preferences).breakdown.map((habit) => habit.name), ["Late-night snacks"]);
  const restoredDraft = { ...preferences, habits: budgetDrafts(preferences, names) };
  restoredDraft.habits[0].skipped = false;
  assert.ok(parseMoneyPreferences(restoredDraft, names).error);
  restoredDraft.habits[0].amount = "2.50";
  assert.ok(parseMoneyPreferences(restoredDraft, names).preferences);
});

test("all habits can be skipped, while an invalid skip flag cannot bypass validation", () => {
  const { preferences } = parseMoneyPreferences({ ...draft, habits: names.map((name) => ({ name, skipped: true })) }, names);
  assert.equal(preferences.habits.length, names.length);
  assert.equal(calculateSavings(preferences).yearlySavings, 0);
  assert.deepEqual(calculateSavings(preferences).breakdown, []);
  assert.equal(calculateStreakSavings(preferences, 30), 0);
  assert.ok(parseMoneyPreferences({ ...draft, habits: [{ name: "Smoking", skipped: "true" }, draft.habits[1]] }, names).error);
});

test("streak savings use daily, weekly and average monthly spending, excluding skipped habits", () => {
  const preferences = { currency: "DKK", reduction: 100, habits: [
    { name: "Coffee", amountMinor: 500, purchases: 2, period: "day" },
    { name: "Smoking", amountMinor: 7000, purchases: 1, period: "week" },
    { name: "Gaming", amountMinor: 36500, purchases: 1, period: "month" },
    { name: "Nail biting", skipped: true },
  ] };
  // 10 + 10 + 12 per day, for a 7-day streak.
  assert.equal(calculateStreakSavings(preferences, 7), 22400);
  assert.equal(calculateStreakSavings(preferences, 0), 0);
  assert.equal(calculateStreakSavings(preferences, -1), 0);
  assert.equal(calculateStreakSavings(preferences, NaN), 0);
  assert.equal(formatMoney(calculateStreakSavings(preferences, 7), "DKK"), "DKK\u00a0224.00");
  assert.equal(formatMoney(calculateStreakSavings(preferences, 7), "EUR"), "€224.00");
  const expired = liveStreak({ ...newUserStats, streak_days: 7, last_check_in: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString() });
  assert.equal(calculateStreakSavings(preferences, expired.stats.streak_days), 0);
});
