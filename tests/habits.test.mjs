import assert from "node:assert/strict";
import test from "node:test";
import { getHabit, parseHabitSelection } from "../app/lib/habits.ts";

test("keeps custom habits alongside presets when saving and loading again", () => {
  const saved = parseHabitSelection(["Smoking", "Nail biting", "Skipping breakfast"]);
  assert.deepEqual(saved, { habits: ["Smoking", "Nail biting", "Skipping breakfast"] });
  assert.deepEqual(parseHabitSelection(saved.habits), saved);
  assert.deepEqual(saved.habits.map(getHabit).map((habit) => habit.name), saved.habits);
  assert.equal(getHabit("Smoking").icon, "/onboarding/cigarette.svg");
  assert.ok(getHabit("Nail biting").icon);
});

test("normalizes whitespace and removes duplicates regardless of case", () => {
  assert.deepEqual(
    parseHabitSelection(["  nail   biting  ", "NAIL BITING", "smoking", " Smoking "]),
    { habits: ["nail biting", "Smoking"] },
  );
});

test("keeps international habit names and normalizes equivalent Unicode", () => {
  assert.deepEqual(
    parseHabitSelection(["Cafe\u0301 after dinner", "Café after dinner", "夜更かし"]),
    { habits: ["Café after dinner", "夜更かし"] },
  );
});

test("rejects an empty selection and blank names instead of silently saving", () => {
  for (const values of [[], [""], ["   "], ["Smoking", "\t\n"]]) {
    assert.ok(parseHabitSelection(values).error);
  }
});

test("enforces the name length limit on the server", () => {
  assert.deepEqual(parseHabitSelection(["a".repeat(60)]), { habits: ["a".repeat(60)] });
  assert.ok(parseHabitSelection(["a".repeat(61)]).error);
});

test("rejects uploaded files and other non-text values", () => {
  for (const value of [new File(["habit"], "habit.txt"), null, 123, {}]) {
    assert.ok(parseHabitSelection([value]).error);
  }
});
