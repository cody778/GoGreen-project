import { data, Form, Link, redirect, useNavigation } from "react-router";
import type { Route } from "./+types/signup";
import { BackButton } from "../components/back-button";
import { Field } from "../components/field";
import { createSupabaseClient } from "../lib/supabase.server";

type SignUpErrors = {
  username?: string;
  email?: string;
  password?: string;
  form?: string;
};

function validate(username: string, email: string, password: string) {
  const errors: SignUpErrors = {};

  if (!username) {
    errors.username = "Enter a username.";
  } else if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    errors.username = "Use 3–20 letters, numbers or underscores.";
  }

  if (!email) {
    errors.email = "Enter your email.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email, like name@email.com.";
  }

  if (!password) {
    errors.password = "Enter a password.";
  } else if (password.length < 8) {
    errors.password = "Use at least 8 characters.";
  } else if (password.length > 72) {
    errors.password = "Use 72 characters or fewer.";
  }

  return errors;
}

function getSignUpErrors(code?: string): SignUpErrors {
  switch (code) {
    case "user_already_exists":
    case "email_exists":
      return { email: "An account with this email already exists." };
    case "email_address_invalid":
      return { email: "This email can’t be used. Try another one." };
    case "weak_password":
      return { password: "Choose a stronger password." };
    case "over_request_rate_limit":
      return { form: "Too many attempts. Wait a moment and try again." };
    default:
      return { form: "We couldn’t create your account. Please try again." };
  }
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const username = String(formData.get("username") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const errors = validate(username, email, password);

  if (Object.keys(errors).length > 0) {
    return data({ errors }, { status: 400 });
  }

  const { supabase, headers } = createSupabaseClient(request);
  const { data: available, error: usernameError } = await supabase.rpc("username_available", {
    name: username,
  });

  if (usernameError) {
    return data({ errors: getSignUpErrors() }, { status: 503 });
  }

  if (!available) {
    const errors: SignUpErrors = { username: "That username is taken." };
    return data({ errors }, { status: 409 });
  }

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username } },
  });

  if (error) {
    return data({ errors: getSignUpErrors(error.code) }, { status: 400 });
  }

  return redirect("/onboarding/habits", { headers });
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Sign up · Resetly" },
    { name: "description", content: "Create your Resetly account." },
  ];
}

export default function SignUp({ actionData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const submitting = navigation.formMethod === "POST";

  return (
    <main className="page signup">
      <BackButton to="/" />

      <header className="signup-header">
        <h1 className="screen-title">Create your account</h1>
        <p className="screen-intro">Your streak starts the moment you join.</p>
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
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </Form>

      <p className="divider">or</p>
      <Link to="/404" className="button button-secondary">Continue with Apple</Link>
      <Link to="/404" className="button button-secondary">Continue with Google</Link>

      <p className="signup-login">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </main>
  );
}

const fields = [
  {
    name: "username",
    label: "Username",
    type: "text",
    placeholder: "name",
    autoComplete: "username",
    icon: "/signup/user.svg",
  },
  {
    name: "email",
    label: "Email",
    type: "email",
    placeholder: "name@email.com",
    autoComplete: "email",
    icon: "/signup/mail.svg",
  },
  {
    name: "password",
    label: "Password",
    type: "password",
    placeholder: "••••••••••",
    autoComplete: "new-password",
    icon: "/signup/lock.svg",
  },
] as const;
