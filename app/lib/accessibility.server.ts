import { createCookie } from "react-router";
import { accessibilityOptions, colorVisionOptions } from "./accessibility";

const accessibilityCookie = createCookie("accessibility", {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  maxAge: 60 * 60 * 24 * 365,
});

function toOptionNames(selected: unknown) {
  if (!Array.isArray(selected)) return [];

  const options = accessibilityOptions.map((option) => option.name).filter((name) => selected.includes(name));
  const colors = colorVisionOptions.find((option) => option.name && selected.includes(option.name));
  return colors ? [...options, colors.name] : options;
}

export async function readAccessibility(request: Request) {
  const saved: unknown = await accessibilityCookie.parse(request.headers.get("Cookie"));
  return toOptionNames(saved);
}

export function serializeAccessibility(selected: FormDataEntryValue[]) {
  return accessibilityCookie.serialize(toOptionNames(selected));
}
