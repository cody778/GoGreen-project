import { createCookie } from "react-router";
import { accessibilityOptions } from "./accessibility";

const accessibilityCookie = createCookie("accessibility", {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  maxAge: 60 * 60 * 24 * 365,
});

function toOptionNames(selected: unknown) {
  return Array.isArray(selected)
    ? accessibilityOptions.map((option) => option.name).filter((name) => selected.includes(name))
    : [];
}

export async function readAccessibility(request: Request) {
  const saved: unknown = await accessibilityCookie.parse(request.headers.get("Cookie"));
  return toOptionNames(saved);
}

export function serializeAccessibility(selected: FormDataEntryValue[]) {
  return accessibilityCookie.serialize(toOptionNames(selected));
}
