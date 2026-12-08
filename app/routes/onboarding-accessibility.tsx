import { data, Link, useFetcher, useLocation, useRouteLoaderData } from "react-router";
import type { Route } from "./+types/onboarding-accessibility";
import type { loader as rootLoader } from "../root";
import { BackButton } from "../components/back-button";
import { StepProgress } from "../components/step-progress";
import { accessibilityOptions, colorVisionOptions } from "../lib/accessibility";
import { serializeAccessibility } from "../lib/accessibility.server";

export async function action({ request }: Route.ActionArgs) {
  const selected = (await request.formData()).getAll("options");

  return data(null, { headers: { "Set-Cookie": await serializeAccessibility(selected) } });
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Accessibility · Resetly" },
    { name: "description", content: "Make Resetly easier to see, read and use." },
  ];
}

export default function OnboardingAccessibility() {
  const editing = useLocation().pathname.startsWith("/profile");
  const selected = useRouteLoaderData<typeof rootLoader>("root")?.accessibility ?? [];
  const colorMode = colorVisionOptions.find((option) => selected.includes(option.name))?.name ?? "";
  const fetcher = useFetcher();

  return (
    <main className="page onboarding">
      <BackButton to={editing ? "/profile" : "/onboarding/privacy"} />
      {!editing && <StepProgress step={4} />}

      <header className="onboarding-header">
        <h1 className="screen-title">{editing ? "Accessibility" : "Make it work for you"}</h1>
        <p className="screen-intro">
          {editing
            ? "Changes are saved on this device."
            : "Turn on what helps you. You can change this later in your profile."}
        </p>
      </header>

      <fetcher.Form
        method="post"
        className="accessibility-settings"
        onChange={(event) => fetcher.submit(event.currentTarget)}
      >
        <div className="settings">
          {accessibilityOptions.map((option) => (
            <label key={option.name}>
              <span className="profile-info">
                {option.label}
                <span className="profile-note">{option.note}</span>
              </span>
              <input
                type="checkbox"
                role="switch"
                className="toggle"
                name="options"
                value={option.name}
                defaultChecked={selected.includes(option.name)}
              />
            </label>
          ))}
        </div>
        <fieldset className="color-vision-settings">
          <legend className="section-title">Color blindness</legend>
          <p className="profile-note">Choose the palette that works best for you.</p>
          <div className="color-vision-options">
            {colorVisionOptions.map((option) => (
              <label key={option.name} className="color-vision-option">
                <input type="radio" name="options" value={option.name} defaultChecked={colorMode === option.name} />
                <span className="profile-info">
                  {option.label}
                  <span className="profile-note">{option.note}</span>
                </span>
                <span className="color-swatches" aria-hidden="true">
                  {option.colors.map((color) => <span key={color} style={{ background: color }} />)}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </fetcher.Form>

      {!editing && (
        <div className="onboarding-actions">
          <Link to="/home" className="button">Continue</Link>
        </div>
      )}
    </main>
  );
}
