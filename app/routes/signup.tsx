import { Link } from "react-router";
import type { Route } from "./+types/signup";
import { BackButton } from "../components/back-button";
import { Field } from "../components/field";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Sign up · Resetly" },
    { name: "description", content: "Create your Resetly account." },
  ];
}

export default function SignUp() {
  return (
    <main className="page signup">
      <BackButton to="/" />

      <header className="signup-header">
        <h1 className="screen-title">Create your account</h1>
        <p className="screen-intro">Your streak starts the moment you join.</p>
      </header>

      {fields.map((field) => (
        <Field key={field.name} {...field} />
      ))}

      <Link to="/onboarding/habits" className="button signup-submit">Create account</Link>
      <p className="divider">or</p>
      <Link to="/404" className="button button-secondary">Continue with Apple</Link>
      <Link to="/404" className="button button-secondary">Continue with Google</Link>

      <p className="signup-login">
        Already have an account? <Link to="/home">Log in</Link>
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
];
