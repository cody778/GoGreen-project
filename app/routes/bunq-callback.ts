import { redirect } from "react-router";
import type { Route } from "./+types/bunq-callback";
import { bunqStateCookie, consumeBunqState, exchangeBunqCode, saveBunqConnection } from "../lib/bunq-oauth.server";
import { createBunqUserConnection } from "../lib/bunq.server";
import { createSupabaseClient } from "../lib/supabase.server";

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  headers.set("Referrer-Policy", "no-referrer");
  let returnTo = "/onboarding/card";

  try {
    headers.append("Set-Cookie", await bunqStateCookie().serialize("", { maxAge: 0 }));
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return redirect("/login", { headers });
    const destination = await consumeBunqState(request, auth.user.id);
    if (!destination) {
      return redirect("/onboarding/card?bunq=expired", { headers });
    }
    returnTo = destination;

    const params = new URL(request.url).searchParams;
    if (params.has("error")) {
      const reason = params.get("error") === "access_denied" ? "cancelled" : "failed";
      return redirect(`${returnTo}?bunq=${reason}`, { headers });
    }
    const code = params.get("code");
    if (!code || code.length > 4096 || params.getAll("code").length !== 1) {
      return redirect(`${returnTo}?bunq=failed`, { headers });
    }

    const accessToken = await exchangeBunqCode(code);
    const connection = await createBunqUserConnection(accessToken);
    await saveBunqConnection(auth.user.id, connection);
    return redirect(returnTo, { headers });
  } catch {
    return redirect(`${returnTo}?bunq=failed`, { headers });
  }
}
