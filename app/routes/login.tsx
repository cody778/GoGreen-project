import { data, Form, Link, redirect, useNavigation } from "react-router";
import type { Route } from "./+types/login";
import { BackButton } from "../components/back-button";
import { Field } from "../components/field";
import { createSupabaseClient } from "../lib/supabase.server";

type LoginErrors = {
  email?: string;
  password?: string;
  form?: string;
};

function validate(email: string, password: string) {
  const errors: LoginErrors = {};

  if (!email) {
    errors.email = "Enter your email.";
  }

  if (!password) {
    errors.password = "Enter your password.";
  }

  return errors;
}

function getLoginErrors(code?: string): LoginErrors {
  switch (code) {
    case "invalid_credentials":
      return { form: "Wrong email or password." };
    case "over_request_rate_limit":
      return { form: "Too many attempts. Wait a moment and try again." };
    default:
      return { form: "We couldn’t log you in. Please try again." };
  }
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const errors = validate(email, password);

  if (Object.keys(errors).length > 0) {
    return data({ errors }, { status: 400 });
  }

  const { supabase, headers } = createSupabaseClient(request);
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return data({ errors: getLoginErrors(error.code) }, { status: 400 });
  }

  return redirect("/home", { headers });
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Log in · Resetly" },
    { name: "description", content: "Log in to your Resetly account." },
  ];
}

export default function Login({ actionData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const submitting = navigation.formMethod === "POST";

  return (
    <main className="page signup">
      <BackButton to="/" />

      <header className="signup-header">
        <h1 className="screen-title">Welcome back</h1>
        <p className="screen-intro">Pick up your streak where you left off.</p>
      </header>

      <Form method="post" className="signup-form" noValidate>
        {fields.map((field) => (
          <Field key={field.name} {...field} error={actionData?.errors[field.name]} />
        ))}
        {actionData?.errors.form && (
          <p className="field-error" role="alert">
            {actionData.errors.form}
          </p>
        )}
        <button type="submit" className="button signup-submit" disabled={submitting}>
          {submitting ? "Logging in…" : "Log in"}
        </button>
      </Form>

      <p className="divider">or</p>
      <Link to="/404" className="button button-secondary" aria-disabled="true">Continue with Apple</Link>
      <Link to="/404" className="button button-secondary" aria-disabled="true">Continue with Google</Link>

      <p className="signup-login">
        Don’t have an account? <Link to="/signup">Sign up</Link>
      </p>
    </main>
  );
}

const fields = [
  {
    name: "email",
    label: "Email",
    type: "email",
    placeholder: "name@email.com",
    autoComplete: "username",
    icon: "/signup/mail.svg",
  },
  {
    name: "password",
    label: "Password",
    type: "password",
    placeholder: "••••••••••",
    autoComplete: "current-password",
    icon: "/signup/lock.svg",
  },
] as const;
