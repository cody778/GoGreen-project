import { useEffect } from "react";

const images = Object.keys(import.meta.glob("/public/**/*.{svg,png}"))
  .map((path) => path.replace("/public", ""));

const colors = {
  primary: "var(--primary-500)",
  accent: "var(--accent-amber)",
  foreground: "var(--on-primary)",
};

export function ImageAssets() {
  useEffect(() => {
    function preload() {
      for (const src of images) {
        const image = new Image();
        image.fetchPriority = "low";
        image.decoding = "async";
        image.src = src;
      }
    }

    if ("requestIdleCallback" in window) {
      const idle = window.requestIdleCallback(preload);
      return () => window.cancelIdleCallback(idle);
    }

    const timer = setTimeout(preload, 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
      <defs>
        {Object.entries(colors).map(([name, color]) => (
          <filter key={name} id={`image-${name}`} colorInterpolationFilters="sRGB">
            <feFlood floodColor={color} />
            <feComposite in2="SourceGraphic" operator="in" />
          </filter>
        ))}
        {Object.entries(colors).filter(([name]) => name !== "foreground").map(([name, color]) => (
          <filter key={name} id={`artwork-${name}`} colorInterpolationFilters="sRGB">
            <feFlood floodColor={color} result="tint" />
            <feBlend in="tint" in2="SourceGraphic" mode="color" />
            <feComposite in2="SourceGraphic" operator="in" />
          </filter>
        ))}
      </defs>
    </svg>
  );
}
