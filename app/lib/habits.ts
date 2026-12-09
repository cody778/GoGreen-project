export const habits = [
  { name: "Doomscrolling", icon: "/onboarding/phone.svg" },
  { name: "Smoking", icon: "/onboarding/cigarette.svg" },
  { name: "Alcohol", icon: "/onboarding/wine.svg" },
  { name: "Sugar", icon: "/onboarding/candy.svg" },
  { name: "Gaming", icon: "/onboarding/gamepad.svg" },
  { name: "Caffeine", icon: "/onboarding/coffee.svg" },
  { name: "Staying up late", icon: "/onboarding/moon.svg" },
  { name: "Impulse buying", icon: "/onboarding/cart.svg" },
];

export const maxHabitNameLength = 60;

export function normalizeHabitName(name: string) {
  return name.normalize("NFC").trim().replace(/\s+/g, " ");
}

export function validateHabitName(name: string) {
  if (!name) return "Enter a habit name.";
  if (name.length > maxHabitNameLength) {
    return `Use ${maxHabitNameLength} characters or fewer for each habit.`;
  }
}

export function getHabit(name: string) {
  return habits.find((habit) => habit.name.toLowerCase() === name.toLowerCase()) ?? {
    name,
    icon: "/profile/pen-purple.svg",
  };
}

export function parseHabitSelection(values: unknown[]):
  | { habits: string[]; error?: never }
  | { habits?: never; error: string } {
  const selected: string[] = [];
  const seen = new Set<string>();

  for (const value of values) {
    if (typeof value !== "string") return { error: "Enter a valid habit name." };
    const name = normalizeHabitName(value);
    const error = validateHabitName(name);
    if (error) return { error };

    const habit = getHabit(name);
    const key = habit.name.toLowerCase();
    if (!seen.has(key)) {
      selected.push(habit.name);
      seen.add(key);
    }
  }

  return selected.length > 0
    ? { habits: selected }
    : { error: "Pick at least one habit." };
}
