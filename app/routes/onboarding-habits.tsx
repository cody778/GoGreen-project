import { useRef, useState } from "react";
import { data, Form, redirect, useNavigation } from "react-router";
import type { Route } from "./+types/onboarding-habits";
import { BackButton } from "../components/back-button";
import { Field } from "../components/field";
import { StepProgress } from "../components/step-progress";
import {
  getHabit,
  habits,
  maxHabitNameLength,
  normalizeHabitName,
  parseHabitSelection,
  validateHabitName,
} from "../lib/habits";
import { createSupabaseClient } from "../lib/supabase.server";

function isEditing(request: Request) {
  return new URL(request.url).pathname.startsWith("/profile");
}

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    return redirect("/login", { headers });
  }

  const { data: saved, error } = await supabase
    .from("user_habits")
    .select("habits")
    .eq("user_id", auth.user.id)
    .maybeSingle<{ habits: string[] }>();

  if (error) {
    throw data("We couldn’t load your habits.", { status: 503, headers });
  }

  return data({ editing: isEditing(request), selected: saved?.habits ?? [] }, { headers });
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    return redirect("/login", { headers });
  }

  const selected = parseHabitSelection((await request.formData()).getAll("habits"));
  if (selected.error) {
    return data({ error: selected.error }, { status: 400, headers });
  }

  const { error } = await supabase.from("user_habits").upsert({
    user_id: auth.user.id,
    habits: selected.habits,
  });

  if (error) {
    return data({ error: "We couldn’t save your habits. Please try again." }, { status: 500, headers });
  }

  return redirect(isEditing(request) ? "/profile" : "/onboarding/card", { headers });
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Your habits · Resetly" },
    { name: "description", content: "Pick the habits you want to break." },
  ];
}

export function headers({ loaderHeaders, actionHeaders }: Route.HeadersArgs) {
  return actionHeaders.has("Cache-Control") ? actionHeaders : loaderHeaders;
}

export default function OnboardingHabits({ loaderData, actionData }: Route.ComponentProps) {
  const { editing } = loaderData;
  const [selectedHabits, setSelectedHabits] = useState<string[]>(loaderData.selected);
  const [customHabits, setCustomHabits] = useState<string[]>(() =>
    loaderData.selected.filter((name) => !habits.some((habit) => habit.name === name)),
  );
  const [addingCustomHabit, setAddingCustomHabit] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customError, setCustomError] = useState<string>();
  const addButton = useRef<HTMLButtonElement>(null);
  const navigation = useNavigation();
  const submitting = navigation.formMethod === "POST";
  const availableHabits = [...habits, ...customHabits.map(getHabit)];

  function closeCustomHabit() {
    setAddingCustomHabit(false);
    setCustomName("");
    setCustomError(undefined);
    addButton.current?.focus();
  }

  function addCustomHabit() {
    const name = normalizeHabitName(customName);
    const error = validateHabitName(name);
    if (error) {
      setCustomError(error);
      return;
    }

    const existing = availableHabits.find((habit) => habit.name.toLowerCase() === name.toLowerCase());
    if (existing && selectedHabits.includes(existing.name)) {
      setCustomError("This habit is already selected.");
      return;
    }

    if (!existing) setCustomHabits((names) => [...names, name]);
    setSelectedHabits((names) => [...names, existing?.name ?? name]);
    closeCustomHabit();
  }

  function toggleHabit(name: string) {
    setSelectedHabits((names) =>
      names.includes(name) ? names.filter((other) => other !== name) : [...names, name],
    );
  }

  return (
    <main className="page onboarding">
      <BackButton to={editing ? "/profile" : "/signup"} />
      {!editing && <StepProgress step={1} />}

      <header className="onboarding-header">
        <h1 className="screen-title">What do you want to break?</h1>
        <p className="screen-intro">
          Pick one or more. Your habits stay private — friends only see your streak.
        </p>
      </header>

      <div className="habits">
        {availableHabits.map((habit) => (
          <button
            key={habit.name}
            type="button"
            className="habit-chip"
            aria-pressed={selectedHabits.includes(habit.name)}
            disabled={submitting}
            onClick={() => toggleHabit(habit.name)}
          >
            <img src={habit.icon} alt="" width="20" height="20" />
            <span>{habit.name}</span>
          </button>
        ))}
        <button
          ref={addButton}
          type="button"
          className="habit-chip habit-chip-custom"
          aria-expanded={addingCustomHabit}
          aria-controls="custom-habit-form"
          disabled={submitting}
          onClick={() => addingCustomHabit ? closeCustomHabit() : setAddingCustomHabit(true)}
        >
          <img src="/onboarding/plus.svg" alt="" width="20" height="20" />
          Add your own
        </button>
      </div>

      {addingCustomHabit && (
        <form
          id="custom-habit-form"
          className="custom-habit-form"
          aria-label="Add your own habit"
          onSubmit={(event) => {
            event.preventDefault();
            addCustomHabit();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              closeCustomHabit();
            }
          }}
        >
          <Field
            label="Habit name"
            name="customHabit"
            placeholder="e.g. Nail biting"
            autoFocus
            autoComplete="off"
            maxLength={maxHabitNameLength}
            value={customName}
            error={customError}
            onChange={(event) => {
              setCustomName(event.target.value);
              setCustomError(undefined);
            }}
          />
          <div className="custom-habit-actions">
            <button type="submit" className="button">Add habit</button>
            <button type="button" className="button button-secondary" onClick={closeCustomHabit}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <Form method="post" className="onboarding-actions">
        {selectedHabits.map((name) => (
          <input key={name} type="hidden" name="habits" value={name} />
        ))}
        {actionData && (
          <p className="field-error" role="alert">
            {actionData.error}
          </p>
        )}
        <button
          type="submit"
          className="button"
          disabled={selectedHabits.length === 0 || submitting || addingCustomHabit}
        >
          {submitting ? "Saving…" : <>{editing ? "Save" : "Continue"} <span aria-hidden="true">·</span> {selectedHabits.length} selected</>}
        </button>
      </Form>
    </main>
  );
}
