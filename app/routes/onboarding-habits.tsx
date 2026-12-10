import { useState } from "react";
import { data, Form, redirect, useNavigation } from "react-router";
import type { Route } from "./+types/onboarding-habits";
import { BackButton } from "../components/back-button";
import { StepProgress } from "../components/step-progress";
import { habits } from "../lib/habits";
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

  if (!isEditing(request)) {
    return data({ editing: false, selected: [] }, { headers });
  }

  const { data: saved, error } = await supabase
    .from("user_habits")
    .select("habits")
    .eq("user_id", auth.user.id)
    .maybeSingle<{ habits: string[] }>();

  if (error) {
    throw data("We couldn’t load your habits.", { status: 503, headers });
  }

  return data({ editing: true, selected: saved?.habits ?? [] }, { headers });
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    return redirect("/login", { headers });
  }

  const selected = (await request.formData()).getAll("habits");
  const { error } = await supabase.from("user_habits").upsert({
    user_id: auth.user.id,
    habits: habits.map((habit) => habit.name).filter((name) => selected.includes(name)),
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

export default function OnboardingHabits({ loaderData, actionData }: Route.ComponentProps) {
  const { editing } = loaderData;
  const [selectedHabits, setSelectedHabits] = useState<string[]>(loaderData.selected);
  const navigation = useNavigation();
  const submitting = navigation.formMethod === "POST";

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
        {habits.map((habit) => (
          <button
            key={habit.name}
            type="button"
            className="habit-chip"
            aria-pressed={selectedHabits.includes(habit.name)}
            onClick={() => toggleHabit(habit.name)}
          >
            <img src={habit.icon} alt="" width="20" height="20" />
            {habit.name}
          </button>
        ))}
        <button type="button" className="habit-chip habit-chip-custom" aria-disabled="true">
          <img src="/onboarding/plus.svg" alt="" width="20" height="20" />
          Add your own
        </button>
      </div>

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
          disabled={selectedHabits.length === 0 || submitting}
        >
          {submitting ? "Saving…" : <>{editing ? "Save" : "Continue"} <span aria-hidden="true">·</span> {selectedHabits.length} selected</>}
        </button>
      </Form>
    </main>
  );
}
