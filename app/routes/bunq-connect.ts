import { redirect, redirectDocument } from "react-router";
import type { Route } from "./+types/bunq-connect";
import { beginBunqAuthorization, getBunqOAuthConfig } from "../lib/bunq-oauth.server";
import { createSupabaseClient } from "../lib/supabase.server";
import { bunqReturnTo } from "../lib/bunq-return";

export function loader() {
  return redirect("/onboarding/card");
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  headers.set("Referrer-Policy", "no-referrer");
  if (request.method !== "POST" || request.headers.get("Origin") !== new URL(request.url).origin) {
    return new Response("Invalid request.", { status: 403, headers });
  }
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return redirect("/login", { headers });
  const returnTo = bunqReturnTo((await request.formData()).get("returnTo"));

  try {
    const config = getBunqOAuthConfig();
    if (new URL(request.url).origin !== new URL(config.redirectUri).origin) {
      return redirect(`${returnTo}?bunq=unavailable`, { headers });
    }
    const authorization = await beginBunqAuthorization(auth.user.id, returnTo);
    headers.append("Set-Cookie", authorization.cookie);
    return redirectDocument(authorization.url, { status: 303, headers });
  } catch {
    return redirect(`${returnTo}?bunq=unavailable`, { headers });
  }
}
