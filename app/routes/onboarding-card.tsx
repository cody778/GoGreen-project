import { useState } from "react";
import { data, Form, Link, redirect } from "react-router";
import type { Route } from "./+types/onboarding-card";
import { BackButton } from "../components/back-button";
import { CreditCard } from "../components/credit-card";
import { Field } from "../components/field";
import { StepProgress } from "../components/step-progress";

const requiredErrors = {
  name: "Enter your full name.",
  birthDate: "Enter your date of birth.",
  address: "Enter your address.",
  postalCode: "Enter your postal code.",
  city: "Enter your city.",
  country: "Enter your country.",
};

type FieldName = keyof typeof requiredErrors;

function validate(formData: FormData) {
  const errors: Partial<Record<FieldName, string>> = {};

  for (const name of Object.keys(requiredErrors) as FieldName[]) {
    if (!String(formData.get(name) ?? "").trim()) {
      errors[name] = requiredErrors[name];
    }
  }

  const adultSince = new Date();
  adultSince.setFullYear(adultSince.getFullYear() - 18);
  const birthDate = String(formData.get("birthDate") ?? "");

  if (birthDate && (birthDate < "1900-01-01" || Number.isNaN(Date.parse(birthDate)))) {
    errors.birthDate = "Enter a valid date of birth.";
  } else if (birthDate > adultSince.toISOString().slice(0, 10)) {
    errors.birthDate = "You must be at least 18 to get a card.";
  }

  return errors;
}

export async function action({ request }: Route.ActionArgs) {
  const errors = validate(await request.formData());

  if (Object.keys(errors).length > 0) {
    return data({ errors }, { status: 400 });
  }

  return redirect("/onboarding/privacy");
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Create your card · Resetly" },
    { name: "description", content: "Create your Resetly card." },
  ];
}

export default function OnboardingCard({ actionData }: Route.ComponentProps) {
  const [name, setName] = useState("");
  const [color, setColor] = useState<(typeof colors)[number]>("violet");

  return (
    <main className="page onboarding onboarding-card">
      <BackButton to="/onboarding/habits" />
      <StepProgress step={2} />

      <header className="onboarding-header">
        <h1 className="screen-title">Create your card</h1>
        <p className="screen-intro">
          Pay with it and see what your habits really cost. You can skip this step for now.
        </p>
      </header>

      <CreditCard holder={name.trim() || "Your name"} lastFour="••••" expiry="MM/YY" color={color} />

      <div className="field" role="radiogroup" aria-labelledby="card-color-label">
        <span id="card-color-label">Card color</span>
        <div className="card-colors">
          {colors.map((option) => (
            <input
              key={option}
              type="radio"
              name="card-color"
              className={`card-${option}`}
              aria-label={option}
              checked={color === option}
              onChange={() => setColor(option)}
            />
          ))}
        </div>
      </div>

      <Form method="post" className="signup-form" noValidate>
        <div className="card-form">
          <Field
            label="Full name"
            name="name"
            placeholder="First and last name"
            autoComplete="name"
            maxLength={32}
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={actionData?.errors.name}
          />
          {fields.map((field) => (
            <Field key={field.name} {...field} error={actionData?.errors[field.name]} />
          ))}
        </div>

        <div className="onboarding-actions">
          <button type="submit" className="button">Create card</button>
          <Link to="/onboarding/privacy" className="button button-ghost">Skip for now</Link>
        </div>
      </Form>
    </main>
  );
}

const fields = [
  {
    name: "birthDate",
    label: "Date of birth",
    type: "date",
    autoComplete: "bday",
  },
  {
    name: "address",
    label: "Address",
    placeholder: "Street and number",
    autoComplete: "street-address",
  },
  {
    name: "postalCode",
    label: "Postal code",
    placeholder: "Postal code",
    autoComplete: "postal-code",
  },
  {
    name: "city",
    label: "City",
    placeholder: "City",
    autoComplete: "address-level2",
  },
  {
    name: "country",
    label: "Country",
    placeholder: "Country",
    autoComplete: "country-name",
  },
] as const;

const colors = ["violet", "ocean", "berry"] as const;
