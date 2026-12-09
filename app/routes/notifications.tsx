import { data, Link, redirect } from "react-router";
import type { Route } from "./+types/notifications";
import { BackButton } from "../components/back-button";
import { TabBar } from "../components/tab-bar";
import { readBunqConnection } from "../lib/bunq-oauth.server";
import { cardStatsColumns, liveStreak, newUserStats, type CardStats } from "../lib/streak";
import { createSupabaseClient } from "../lib/supabase.server";

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw redirect("/login", { headers });

  const [{ data: stats, error }, bunq] = await Promise.all([
    supabase.from("card_stats").select(cardStatsColumns)
      .eq("user_id", auth.user.id).maybeSingle<CardStats>(),
    readBunqConnection(auth.user.id).then(
      (connection) => ({ connected: !!connection?.userId && !!connection.accessToken, unavailable: false }),
      () => ({ connected: false, unavailable: true }),
    ),
  ]);

  const notifications = [{
    id: "welcome",
    title: "Welcome to Resetly",
    message: "Your account is ready. Choose your habits and start building your streak.",
    icon: "/home/spark-large.svg",
    to: "/profile/habits",
  }];

  if (bunq.connected) {
    notifications.unshift({
      id: "bunq-connected",
      title: "bunq connected successfully",
      message: "Your bunq account is linked. View your cards and account settings.",
      icon: "/home/wallet.svg",
      to: "/profile/bunq",
    });
  }

  if (!error) {
    const { checkedInToday } = liveStreak(stats ?? newUserStats);
    notifications.unshift({
      id: "daily-check-in",
      title: checkedInToday ? "Daily check-in complete" : "Time for your daily check-in",
      message: checkedInToday
        ? "You’re done for today. Come back tomorrow to keep your streak going."
        : "Build your streak with a quick check-in on Home.",
      icon: checkedInToday ? "/home/star.svg" : "/home/bell.svg",
      to: "/home",
    });
  }

  return data({ notifications, unavailable: !!error || bunq.unavailable }, { headers });
}

export function headers({ loaderHeaders }: Route.HeadersArgs) {
  return loaderHeaders;
}

export function meta() {
  return [{ title: "Notifications · Resetly" }];
}

export default function Notifications({ loaderData }: Route.ComponentProps) {
  return (
    <main className="page notifications">
      <BackButton to="/home" />
      <header className="onboarding-header">
        <h1 className="screen-title">Notifications</h1>
        <p className="screen-intro">Your account updates and daily reminders.</p>
      </header>

      {loaderData.unavailable && (
        <p className="field-error" role="status">Some updates couldn’t be loaded. Please try again later.</p>
      )}

      <ul className="notification-list" aria-label="Notifications">
        {loaderData.notifications.map((notification) => (
          <li key={notification.id}>
            <Link to={notification.to} className="notification">
              <span className="quest-icon">
                <img src={notification.icon} alt="" width="24" height="24" />
              </span>
              <span className="profile-info">
                <span className="quest-title">{notification.title}</span>
                <span className="profile-note">{notification.message}</span>
              </span>
              <img src="/profile/chevron-right.svg" alt="" width="16" height="16" />
            </Link>
          </li>
        ))}
      </ul>

      <TabBar />
    </main>
  );
}
