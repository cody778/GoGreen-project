export function bunqReturnTo(value: unknown) {
  return value === "/money" || value === "/profile/bunq" ? value : "/onboarding/card";
}
