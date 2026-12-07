import { useState } from "react";
import { data, Form, redirect, useNavigation } from "react-router";
import type { Route } from "./+types/onboarding-habits";
import { BackButton } from "../components/back-button";
import { StepProgress } from "../components/step-progress";
import { createSupabaseClient } from "../lib/supabase.server";

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    return redirect("/login", { headers });
  }

  return data(null, { headers });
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

  return redirect("/onboarding/card", { headers });
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Your habits · Resetly" },
    { name: "description", content: "Pick the habits you want to break." },
  ];
}

export default function OnboardingHabits({ actionData }: Route.ComponentProps) {
  const [selectedHabits, setSelectedHabits] = useState<string[]>([]);
  const navigation = useNavigation();
  const submitting = navigation.formMethod === "POST";

  function toggleHabit(name: string) {
    setSelectedHabits((names) =>
      names.includes(name) ? names.filter((other) => other !== name) : [...names, name],
    );
  }

  return (
    <main className="page onboarding">
      <BackButton to="/signup" />
      <StepProgress step={1} />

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
        <button type="button" className="habit-chip habit-chip-custom">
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
          {submitting ? "Saving…" : `Continue · ${selectedHabits.length} selected`}
        </button>
      </Form>
    </main>
  );
}

const habits = [
  { name: "Doomscrolling", icon: "/onboarding/phone.svg" },
  { name: "Vaping", icon: "/onboarding/cigarette.svg" },
  { name: "Alcohol", icon: "/onboarding/wine.svg" },
  { name: "Sugar", icon: "/onboarding/candy.svg" },
  { name: "Gaming", icon: "/onboarding/gamepad.svg" },
  { name: "Caffeine", icon: "/onboarding/coffee.svg" },
  { name: "Staying up late", icon: "/onboarding/moon.svg" },
  { name: "Impulse buying", icon: "/onboarding/cart.svg" },
];
