import { useState } from "react";
import { data, Form, redirect, useNavigation, useSearchParams } from "react-router";
import type { Route } from "./+types/friends";
import { BackButton } from "../components/back-button";
import { levelFor } from "../lib/streak";
import { createSupabaseClient } from "../lib/supabase.server";

type Person = {
  username: string;
  streak_days: number;
  relation: "friend" | "incoming" | "outgoing" | "none";
};

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    throw redirect("/login", { headers });
  }

  const q = (new URL(request.url).searchParams.get("q") ?? "").trim();
  const [overview, search, { data: profile }] = await Promise.all([
    supabase.rpc("friends_overview"),
    q.length >= 2 ? supabase.rpc("search_users", { q }) : Promise.resolve({ data: [], error: null }),
    supabase.from("profiles").select("username").eq("id", auth.user.id).maybeSingle<{ username: string }>(),
  ]);
  const people = (overview.data ?? []) as Person[];

  return data(
    {
      q,
      username: profile?.username ?? auth.user.user_metadata.username ?? "",
      results: (search.data ?? []) as Person[],
      requests: people.filter((person) => person.relation === "incoming"),
      friends: people.filter((person) => person.relation === "friend"),
      unavailable: !!overview.error || !!search.error,
    },
    { headers },
  );
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    throw redirect("/login", { headers });
  }

  const formData = await request.formData();
  const intent = formData.get("intent");
  const username = String(formData.get("username") ?? "");
  const { error } =
    intent === "add"
      ? await supabase.rpc("send_friend_request", { target: username })
      : await supabase.rpc("respond_friend_request", { requester_name: username, accept: intent === "accept" });

  if (error) {
    return data({ error: "That didn’t work. Please try again." }, { status: 500, headers });
  }

  return data({ error: null }, { headers });
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Add friends · Resetly" },
    { name: "description", content: "Find friends and keep your streaks going together." },
  ];
}

export default function Friends({ loaderData, actionData }: Route.ComponentProps) {
  const { q, username, results, requests, friends, unavailable } = loaderData;
  const busy = useNavigation().formMethod === "POST";
  const [copied, setCopied] = useState(false);
  const fromLeaderboard = useSearchParams()[0].get("from") === "leaderboard";

  async function shareInvite() {
    const link = `${window.location.origin}/signup?invite=${encodeURIComponent(username)}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      window.prompt("Copy your invite link", link);
    }
  }

  return (
    <main className="page friends">
      <header className="friends-header">
        <BackButton to={fromLeaderboard ? "/leaderboard" : "/profile"} />
        <h1 className="screen-title">Add friends</h1>
      </header>

      <Form method="get" role="search">
        {fromLeaderboard && <input type="hidden" name="from" value="leaderboard" />}
        <label className="field-input">
          <img src="/friends/search.svg" alt="" width="20" height="20" />
          <input
            type="search"
            name="q"
            placeholder="Search by username"
            aria-label="Search by username"
            autoComplete="off"
            defaultValue={q}
          />
        </label>
      </Form>

      {unavailable && (
        <p className="activity-notice" role="status">
          Your friends couldn’t be loaded. Please try again.
        </p>
      )}
      {actionData?.error && (
        <p className="field-error" role="alert">{actionData.error}</p>
      )}

      {q.length >= 2 && (
        <section className="friends-section" aria-labelledby="results-title">
          <h2 id="results-title" className="section-title">Results</h2>
          {results.length === 0 ? (
            <p className="quest-note">No one found with that username.</p>
          ) : (
            <ul className="friends-list">
              {results.map((person) => (
                <PersonRow key={person.username} person={person}>
                  {person.relation === "none" && (
                    <Form method="post">
                      <input type="hidden" name="username" value={person.username} />
                      <button type="submit" name="intent" value="add" className="friend-add" disabled={busy}>
                        <img src="/home/plus.svg" alt="" width="16" height="16" />
                        Add
                      </button>
                    </Form>
                  )}
                  {person.relation === "outgoing" && <span className="quest-note">Requested</span>}
                  {person.relation === "incoming" && <span className="quest-note">Wants to add you</span>}
                  {person.relation === "friend" && <span className="quest-note">Friends</span>}
                </PersonRow>
              ))}
            </ul>
          )}
        </section>
      )}

      <button type="button" className="friends-invite" onClick={shareInvite} disabled={!username}>
        <span className="quest-icon">
          <img src="/onboarding/link.svg" alt="" width="20" height="20" />
        </span>
        <span>{copied ? "Invite link copied" : "Share invite link"}</span>
      </button>
      <p className="sr-only" role="status">{copied ? "Invite link copied" : ""}</p>

      <p className="friends-banner">
        <img src="/home/star.svg" alt="" width="20" height="20" />
        Earn +100 points for every friend who joins
      </p>

      {requests.length > 0 && (
        <section className="friends-section" aria-labelledby="requests-title">
          <h2 id="requests-title" className="section-title">Friend requests <span aria-hidden="true">·</span> {requests.length}</h2>
          <ul className="friends-list">
            {requests.map((person) => (
              <PersonRow key={person.username} person={person}>
                <Form method="post" className="friend-actions">
                  <input type="hidden" name="username" value={person.username} />
                  <button
                    type="submit"
                    name="intent"
                    value="decline"
                    className="friend-decline"
                    aria-label={`Decline ${person.username}`}
                    disabled={busy}
                  >
                    <img src="/friends/close.svg" alt="" width="18" height="18" />
                  </button>
                  <button
                    type="submit"
                    name="intent"
                    value="accept"
                    className="friend-accept"
                    aria-label={`Accept ${person.username}`}
                    disabled={busy}
                  >
                    <img src="/quests/check.svg" alt="" width="18" height="18" />
                  </button>
                </Form>
              </PersonRow>
            ))}
          </ul>
        </section>
      )}

      <section className="friends-section" aria-labelledby="friends-title">
        <h2 id="friends-title" className="section-title">Your friends <span aria-hidden="true">·</span> {friends.length}</h2>
        {friends.length === 0 ? (
          <p className="quest-note">No friends yet. Search for someone or share your invite link.</p>
        ) : (
          <ul className="friends-list">
            {friends.map((person) => (
              <PersonRow key={person.username} person={person}>
                <span className="rank-days">
                  <strong>{person.streak_days}</strong>
                  <span className="rank-unit" aria-hidden="true">d</span>
                  <span className="sr-inline"> days</span>
                </span>
              </PersonRow>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

function PersonRow({ person, children }: { person: Person; children: React.ReactNode }) {
  return (
    <li className="friend-row">
      <span className="avatar" aria-hidden="true">{person.username.slice(0, 2).toUpperCase()}</span>
      <span className="rank-name">
        <span>{person.username}</span>
        <span className="rank-handle"><span aria-hidden="true">@{person.username} · </span>Level {levelFor(person.streak_days)}</span>
      </span>
      {children}
    </li>
  );
}
