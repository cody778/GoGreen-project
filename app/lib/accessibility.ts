export const accessibilityOptions = [
  { name: "dark-mode", label: "Dark mode", note: "Light text on a dark background" },
  { name: "large-text", label: "Bigger text", note: "Makes everything 35% larger" },
  { name: "high-contrast", label: "High contrast", note: "Stronger text and borders" },
  { name: "dyslexia-font", label: "Dyslexia-friendly font", note: "OpenDyslexic, with weighted letter shapes" },
] as const;

export const colorVisionOptions = [
  { name: "", label: "Default colors", note: "Original app palette", colors: ["#5943bc", "#805000"] },
  { name: "color-red-green", label: "Protanopia / Deuteranopia", note: "Blue and amber palette", colors: ["#005a8d", "#805000"] },
  { name: "color-blue-yellow", label: "Tritanopia", note: "Teal and rose palette", colors: ["#005c50", "#9b2451"] },
] as const;
