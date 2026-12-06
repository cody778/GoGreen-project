import { useState } from "react";
import { useNavigate } from "react-router";
import type { Route } from "./+types/onboarding-habits";
import { BackButton } from "../components/back-button";
import { StepProgress } from "../components/step-progress";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Your habits · Resetly" },
    { name: "description", content: "Pick the habits you want to break." },
  ];
}

export default function OnboardingHabits() {
  const [selectedHabits, setSelectedHabits] = useState(
    habits.filter((habit) => habit.selected).map((habit) => habit.name),
  );
  const navigate = useNavigate();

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

      <div className="onboarding-actions">
        <button
          type="button"
          className="button"
          disabled={selectedHabits.length === 0}
          onClick={() => navigate("/onboarding/card")}
        >
          Continue · {selectedHabits.length} selected
        </button>
      </div>
    </main>
  );
}

const habits = [
  { name: "Doomscrolling", icon: "/onboarding/phone.svg", selected: true },
  { name: "Vaping", icon: "/onboarding/cigarette.svg", selected: false },
  { name: "Alcohol", icon: "/onboarding/wine.svg", selected: true },
  { name: "Sugar", icon: "/onboarding/candy.svg", selected: false },
  { name: "Gaming", icon: "/onboarding/gamepad.svg", selected: false },
  { name: "Caffeine", icon: "/onboarding/coffee.svg", selected: false },
  { name: "Staying up late", icon: "/onboarding/moon.svg", selected: false },
  { name: "Impulse buying", icon: "/onboarding/cart.svg", selected: false },
];
