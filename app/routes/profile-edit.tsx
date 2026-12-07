import { data, Form, redirect, useNavigation } from "react-router";
import type { Route } from "./+types/profile-edit";
import { BackButton } from "../components/back-button";
import { Field } from "../components/field";
import { createSupabaseClient } from "../lib/supabase.server";
import { validateEmail, validatePassword, validateUsername } from "../lib/validation";

type EditErrors = {
  username?: string;
  email?: string;
  password?: string;
  currentPassword?: string;
  form?: string;
};

function getEditErrors(code?: string): EditErrors {
  switch (code) {
    case "user_already_exists":
    case "email_exists":
      return { email: "An account with this email already exists." };
    case "email_address_invalid":
      return { email: "This email can’t be used. Try another one." };
    case "weak_password":
      return { password: "Choose a stronger password." };
    case "same_password":
      return { password: "Choose a password you’re not already using." };
    case "invalid_credentials":
      return { currentPassword: "Wrong password." };
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return { form: "Too many attempts. Wait a moment and try again." };
    default:
      return { form: "We couldn’t save your changes. Please try again." };
  }
}

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, headers } = createSupabaseClient(request);
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    throw redirect("/login", { headers });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", auth.user.id)
    .maybeSingle<{ username: string }>();

  return data({ username: profile?.username ?? "", email: auth.user.email ?? "" }, { headers });
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const username = String(formData.get("username") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const currentPassword = String(formData.get("currentPassword") ?? "");

  const { supabase, headers } = createSupabaseClient(request);
  const fail = (errors: EditErrors, status = 400) =>
    data({ errors, emailPending: false }, { status, headers });

  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    throw redirect("/login", { headers });
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", auth.user.id)
    .maybeSingle<{ username: string }>();

  if (profileError || !profile) {
    return fail(getEditErrors(), 503);
  }

  const currentEmail = auth.user.email ?? "";
  const usernameChanged = username !== profile.username;
  const emailChanged = email.toLowerCase() !== currentEmail.toLowerCase();
  const errors: EditErrors = {};
  const usernameError = validateUsername(username);
  const emailError = validateEmail(email);
  const passwordError = password ? validatePassword(password) : undefined;

  if (usernameError) {
    errors.username = usernameError;
  }

  if (emailError) {
    errors.email = emailError;
  }

  if (passwordError) {
    errors.password = passwordError;
  }

  if ((emailChanged || password) && !currentPassword) {
    errors.currentPassword = "Enter your current password.";
  }

  if (Object.keys(errors).length > 0) {
    return fail(errors);
  }

  if (emailChanged || password) {
    const { error } = await supabase.auth.signInWithPassword({
      email: currentEmail,
      password: currentPassword,
    });

    if (error) {
      return fail(getEditErrors(error.code));
    }
  }

  if (usernameChanged) {
    const { data: updated, error } = await supabase
      .from("profiles")
      .update({ username })
      .eq("id", auth.user.id)
      .select("username");

    if (error?.code === "23505") {
      return fail({ username: "That username is taken." }, 409);
    }

    if (error || updated.length === 0) {
      return fail(getEditErrors(), 503);
    }
  }

  if (emailChanged || password) {
    const { data: updated, error } = await supabase.auth.updateUser({
      ...(emailChanged && { email }),
      ...(password && { password }),
    });

    if (error) {
      return fail(getEditErrors(error.code));
    }

    if (emailChanged && updated.user.email?.toLowerCase() !== email.toLowerCase()) {
      return data({ errors: {} as EditErrors, emailPending: true }, { headers });
    }
  }

  return redirect("/profile", { headers });
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Edit profile · Resetly" },
    { name: "description", content: "Change your name, email or password." },
  ];
}

export default function ProfileEdit({ loaderData, actionData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const submitting = navigation.formMethod === "POST";

  return (
    <main className="page signup">
      <BackButton to="/profile" />

      <header className="signup-header">
        <h1 className="screen-title">Edit profile</h1>
        <p className="screen-intro">Change your name, email or password.</p>
      </header>

      <Form method="post" className="signup-form" noValidate>
        <Field
          name="username"
          label="Username"
          type="text"
          autoComplete="username"
          icon="/signup/user.svg"
          defaultValue={loaderData.username}
          error={actionData?.errors.username}
        />
        <Field
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          icon="/signup/mail.svg"
          defaultValue={loaderData.email}
          error={actionData?.errors.email}
        />
        <Field
          name="password"
          label="New password"
          type="password"
          placeholder="Leave empty to keep it"
          autoComplete="new-password"
          icon="/signup/lock.svg"
          error={actionData?.errors.password}
        />
        <Field
          name="currentPassword"
          label="Current password (to change email or password)"
          type="password"
          placeholder="••••••••••"
          autoComplete="current-password"
          icon="/signup/lock.svg"
          error={actionData?.errors.currentPassword}
        />
        {actionData?.errors.form && (
          <p className="field-error" role="alert">
            {actionData.errors.form}
          </p>
        )}
        {actionData?.emailPending && (
          <p className="screen-intro" role="status">
            Check your inbox and confirm your new email to finish changing it.
          </p>
        )}
        <button type="submit" className="button signup-submit" disabled={submitting}>
          {submitting ? "Saving…" : "Save changes"}
        </button>
      </Form>
    </main>
  );
}
