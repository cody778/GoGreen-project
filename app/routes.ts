import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/welcome.tsx"),
  route("home", "routes/home.tsx"),
  route("notifications", "routes/notifications.tsx"),
  route("money", "routes/money.tsx"),
  route("login", "routes/login.tsx"),
  route("signup", "routes/signup.tsx"),
  route("onboarding/habits", "routes/onboarding-habits.tsx"),
  route("onboarding/card", "routes/onboarding-card.tsx"),
  route("bunq/connect", "routes/bunq-connect.ts"),
  route("bunq/callback", "routes/bunq-callback.ts"),
  route("onboarding/privacy", "routes/onboarding-privacy.tsx"),
  route("onboarding/accessibility", "routes/onboarding-accessibility.tsx"),
  route("leaderboard", "routes/leaderboard.tsx"),
  route("friends", "routes/friends.tsx"),
  route("quests", "routes/quests.tsx"),
  route("profile", "routes/profile.tsx"),
  route("profile/edit", "routes/profile-edit.tsx"),
  route("profile/bunq", "routes/profile-bunq.tsx"),
  route("profile/habits", "routes/onboarding-habits.tsx", { id: "profile-habits" }),
  route("profile/accessibility", "routes/onboarding-accessibility.tsx", { id: "profile-accessibility" }),
] satisfies RouteConfig;
