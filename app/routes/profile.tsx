import { useEffect, useRef } from "react";
import { data, Form, Link, redirect, useNavigation } from "react-router";
import type { Route } from "./+types/profile";
import { TabBar } from "../components/tab-bar";
import { habits } from "../lib/habits";
import { cardStatsColumns, levelProgress, levelStages, liveStreak, newUserStats, type CardStats } from "../lib/streak";
import { createSupabaseClient } from "../lib/supabase.server";
import { removeBunqConnection } from "../lib/bunq-oauth.server";

type ProfileRow = {
  username: string;
  created_at: string;
};

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    throw redirect("/login", { headers });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, created_at")
    .eq("id", auth.user.id)
    .maybeSingle<ProfileRow>();

  const { data: saved } = await supabase
    .from("user_habits")
    .select("habits")
    .eq("user_id", auth.user.id)
    .maybeSingle<{ habits: string[] }>();

  const { data: row, error: statsError } = await supabase
    .from("card_stats")
    .select(cardStatsColumns)
    .eq("user_id", auth.user.id)
    .maybeSingle<CardStats>();

  const { data: people } = await supabase.rpc("friends_overview");
  const friendCount = ((people ?? []) as { relation: string }[]).filter((person) => person.relation === "friend").length;

  return data(
    {
      friendCount,
      stats: statsError ? null : liveStreak(row ?? newUserStats).stats,
      selectedHabits: saved?.habits ?? [],
      username: profile?.username ?? "Username",
      joined: profile?.created_at ?? auth.user.created_at,
    },
    { headers },
  );
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  if (request.method !== "POST" || request.headers.get("Origin") !== new URL(request.url).origin) {
    return new Response("Invalid request.", { status: 403, headers });
  }
  const intent = (await request.formData()).get("intent");
  if (intent !== "delete" && intent !== "logout") {
    return data({ intent: null, error: "Invalid request." }, { status: 400, headers });
  }
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return redirect("/login", { headers });

  if (intent === "delete") {
    try {
      await removeBunqConnection(auth.user.id);
      const { error } = await supabase.rpc("delete_account");
      if (error) throw error;
    } catch {
      return data(
        { intent, error: "We couldn’t delete your account. Please try again." },
        { status: 500, headers },
      );
    }
  }

  const { error } = await supabase.auth.signOut({ scope: "local" });

  if (error && intent !== "delete") {
    return data(
      { intent, error: "We couldn’t log you out. Please try again." },
      { status: 500, headers },
    );
  }

  return redirect("/", { status: 303, headers });
}

export function headers({ loaderHeaders, actionHeaders }: Route.HeadersArgs) {
  return actionHeaders.has("Cache-Control") ? actionHeaders : loaderHeaders;
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Profile · Resetly" },
    { name: "description", content: "Your streak, habits and settings." },
  ];
}

export default function Profile({ loaderData, actionData }: Route.ComponentProps) {
  const { username, joined, selectedHabits, stats, friendCount } = loaderData;
  const streakDays = stats?.streak_days ?? null;
  const statTiles = [
    { label: "Day streak", value: stats?.streak_days, color: "var(--primary-300)" },
    { label: "Best streak", value: stats?.best_streak, color: "var(--accent-amber)" },
    { label: "Points", value: stats?.points, color: "var(--accent-sky)" },
  ];
  const progress = levelProgress(streakDays ?? 0);
  const level = progress.level;
  const navigation = useNavigation();
  const submitting = navigation.formMethod === "POST";
  const deleteDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (actionData?.intent === "delete" && actionData.error && !deleteDialog.current?.open) {
      deleteDialog.current?.showModal();
    }
  }, [actionData]);

  return (
    <main className="page profile">
      <img
        src="/profile/ambient-glow.svg"
        className="ambient-glow"
        alt=""
        width="520"
        height="360"
      />

      <h1 className="page-title">Profile</h1>

      <div className="profile-user">
        <span className="avatar" aria-hidden="true">{username[0].toUpperCase()}</span>
        <div className="profile-info">
          <p className="user-name">{username}</p>
          <p className="profile-note">Joined {formatMonth(joined)}</p>
        </div>
        <Link to="/profile/edit" className="icon-button" aria-label="Edit profile">
          <img src="/profile/pen.svg" alt="" width="20" height="20" />
        </Link>
      </div>

      <ul className="profile-stats" aria-label="Your stats">
        {statTiles.map((stat) => (
          <li key={stat.label} data-label={stat.label}>
            <span className="user-name" style={{ color: stat.color }}>
              {stat.value?.toLocaleString("en-GB") ?? "—"}
              <span className="sr-inline"> {stat.label.toLowerCase()}</span>
            </span>          </li>
        ))}
      </ul>

      <div className="profile-heading">
        <h2>Your streak evolution</h2>
        <p className="profile-note">Level {level} of {levelStages.length}</p>
      </div>
      <section className="evolution" aria-label="Your streak evolution">
        <ol className="stages">
          {levelStages.map((stage, index) => (
            <li
              key={stage}
              className={index + 1 > level ? "stage-locked" : undefined}
              aria-current={index + 1 === level ? "step" : undefined}
            >
              <img src={`/profile/symbol-${index + 1}.svg`} alt="" width="56" height="56" />
              Day {stage}
            </li>
          ))}
        </ol>
        {streakDays === null ? (
          <p className="profile-note">Your streak couldn’t be loaded.</p>
        ) : (
          <div className="level-progress">
            <progress
              value={progress.value}
              max={progress.max}
              aria-label="Progress to the next level"
              aria-valuetext={`${Math.round((progress.value / progress.max) * 100)}%`}
            />
            <p className="profile-note">{progress.label}</p>
          </div>
        )}
      </section>

      <div className="profile-heading">
        <h2>My habits</h2>
      </div>
      <div className="habits">
        {habits
          .filter((habit) => selectedHabits.includes(habit.name))
          .map((habit) => (
            <span key={habit.name} className="habit-chip">
              <img src={habit.icon} alt="" width="20" height="20" />
              {habit.name}
            </span>
          ))}
        <Link to="/profile/habits" className="habit-chip habit-chip-custom">
          <img src="/profile/pen-purple.svg" alt="" width="20" height="20" />
          Edit habits
        </Link>
      </div>

      <div className="profile-heading">
        <h2>Settings</h2>
      </div>
      <div className="settings">
        <Link to="/profile/bunq">
          <img src="/home/wallet.svg" alt="" width="20" height="20" />
          <span>Card & bunq settings</span>
          <img src="/profile/chevron-right.svg" alt="" width="20" height="20" />
        </Link>
        <Link to="/friends" aria-label={`Friends, ${friendCount} ${friendCount === 1 ? "friend" : "friends"}`}>
          <img src="/profile/users.svg" alt="" width="20" height="20" />
          <span>Friends</span>
          <span className="profile-note">{friendCount}</span>
          <img src="/profile/chevron-right.svg" alt="" width="20" height="20" />
        </Link>
        <Link to="/profile/notifications">
          <img src="/home/bell.svg" alt="" width="20" height="20" />
          <span>Notifications</span>
          <img src="/profile/chevron-right.svg" alt="" width="20" height="20" />
        </Link>
        <Link to="/profile/accessibility">
          <img src="/profile/accessibility.svg" alt="" width="20" height="20" />
          <span>Accessibility</span>
          <img src="/profile/chevron-right.svg" alt="" width="20" height="20" />
        </Link>
        <button type="button" aria-disabled="true">
          <img src="/profile/shield.svg" alt="" width="20" height="20" />
          <span>Privacy policy</span>
          <img src="/profile/chevron-right.svg" alt="" width="20" height="20" />
        </button>
      </div>

      <div className="profile-actions">
        <Form method="post">
          <button
            type="submit"
            name="intent"
            value="logout"
            className="button button-secondary"
            disabled={submitting}
          >
            Log out
          </button>
        </Form>
        {actionData?.intent === "logout" && (
          <p className="field-error" role="alert">{actionData.error}</p>
        )}
        <button
          type="button"
          className="button button-ghost button-danger"
          disabled={submitting}
          onClick={() => deleteDialog.current?.showModal()}
        >
          Delete account
        </button>
      </div>

      <dialog ref={deleteDialog} className="confirm" aria-labelledby="delete-title" onCancel={(event) => {
        if (submitting) event.preventDefault();
      }}>
        <h2 id="delete-title" className="user-name">Delete your account?</h2>
        <p className="screen-intro">
          Your streak, points and habits will be gone for good. You can't undo this.
        </p>
        {actionData?.intent === "delete" && (
          <p className="field-error" role="alert">{actionData.error}</p>
        )}
        <Form method="post" className="profile-actions">
          <button type="button" className="button" disabled={submitting} onClick={() => deleteDialog.current?.close()}>
            Keep my account
          </button>
          <button
            type="submit"
            name="intent"
            value="delete"
            className="button button-ghost button-danger"
            disabled={submitting}
          >
            {submitting ? "Deleting…" : "Delete account"}
          </button>
        </Form>
      </dialog>

      <TabBar />
    </main>
  );
}

function formatMonth(date: string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

