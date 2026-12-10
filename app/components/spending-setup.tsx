import { useEffect, useState } from "react";
import { Link, useFetcher } from "react-router";
import type { action } from "../routes/money";
import { BackButton } from "./back-button";
import { Field } from "./field";
import { getHabit } from "../lib/habits";
import {
  budgetDrafts, currencies, parseMoneyPreferences, spendingPeriods,
  type BudgetDraft, type Currency, type MoneyPreferences,
} from "../lib/money";

export function SpendingSetup({ names, preferences, editing, onDone }: {
  names: string[];
  preferences: MoneyPreferences;
  editing: boolean;
  onDone: () => void;
}) {
  const fetcher = useFetcher<typeof action>();
  const [currency, setCurrency] = useState<Currency>(preferences.currency);
  const [habits, setHabits] = useState(() => budgetDrafts(preferences, names));
  const [submitted, setSubmitted] = useState(false);
  const draft = { currency, reduction: 100, habits };
  const result = parseMoneyPreferences(draft, names);
  const saving = fetcher.state !== "idle";

  useEffect(() => {
    if (submitted && fetcher.state === "idle" && fetcher.data?.saved) onDone();
  }, [submitted, fetcher.state, fetcher.data, onDone]);

  function updateHabit(index: number, patch: Partial<BudgetDraft>) {
    setHabits((rows) => rows.map((row, i) => i === index ? { ...row, ...patch } : row));
  }

  return (
    <main className="page onboarding spending-setup">
      <BackButton to="/home" />
      <header className="onboarding-header">
        <h1 className="screen-title">What do you usually spend?</h1>
        <p className="screen-intro">A rough amount is fine. Skip any habit that doesn’t apply.</p>
      </header>
      <fetcher.Form method="post" className="signup-form" onSubmit={() => setSubmitted(true)}>
        <input type="hidden" name="settings" value={JSON.stringify(draft)} />
        <fieldset className="spending-setup-fields" disabled={saving}>
          <label className="spending-select">Currency
            <select aria-label="Currency" value={currency} onChange={(event) => setCurrency(event.target.value as Currency)}>
              {currencies.map((code) => <option key={code} value={code}>{code}</option>)}
            </select>
          </label>
          {habits.map((habit, index) => (
            <fieldset key={habit.name} className="habit-budget">
              <legend><img src={getHabit(habit.name).icon} alt="" width="20" height="20" />{habit.name}</legend>
              <label className="habit-skip">
                <input type="checkbox" aria-label={`${habit.name}: not applicable`} checked={habit.skipped ?? false}
                  onChange={(event) => updateHabit(index, { skipped: event.target.checked })} />
                Not applicable
              </label>
              {!habit.skipped && <>
              <Field label={`Amount per purchase (${currency})`} aria-label={`${habit.name}: amount per purchase`} inputMode="decimal" autoComplete="off"
                placeholder="0.00" value={habit.amount} required maxLength={8}
                onChange={(event) => updateHabit(index, { amount: event.target.value })} />
              <div className="habit-frequency">
                <Field label="How many times?" aria-label={`${habit.name}: purchases per period`} type="number" inputMode="numeric" min="1" max="100" step="1" required
                  value={habit.purchases} onChange={(event) => updateHabit(index, { purchases: event.target.value })} />
                <label className="spending-select">How often?
                  <select aria-label={`${habit.name}: frequency`} value={habit.period} onChange={(event) => updateHabit(index, { period: event.target.value as BudgetDraft["period"] })}>
                    {spendingPeriods.map((period) => <option key={period} value={period}>Per {period}</option>)}
                  </select>
                </label>
              </div>
              </>}
            </fieldset>
          ))}
          <p className="profile-note">No cost? Just enter 0.</p>
          {submitted && fetcher.data?.error && <p className="field-error" role="alert">{fetcher.data.error}</p>}
          {habits.every((habit) => habit.skipped || habit.amount.trim()) && result.error && <p className="field-error" role="status">{result.error}</p>}
          <button type="submit" className="button" disabled={!result.preferences || saving}>{saving ? "Saving…" : "Save and continue"}</button>
          {editing && <button type="button" className="button button-ghost" onClick={onDone}>Cancel</button>}
        </fieldset>
      </fetcher.Form>
      <Link to="/profile/habits" className="spending-edit">Edit habits</Link>
    </main>
  );
}
