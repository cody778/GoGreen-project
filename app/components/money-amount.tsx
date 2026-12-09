import { useEffect, useRef } from "react";

/** Keep the full amount readable on one line, including with wider accessibility fonts. */
export function MoneyAmount({ value }: { value: string }) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const text = textRef.current;
    if (!container || !text) return;
    const fit = () => {
      text.style.fontSize = "1em";
      const available = container.getBoundingClientRect().width;
      const width = text.getBoundingClientRect().width;
      if (available > 0 && width > available) {
        text.style.fontSize = `${available / width}em`;
      }
    };
    const observer = new ResizeObserver(fit);
    observer.observe(container);
    document.fonts.addEventListener("loadingdone", fit);
    fit();
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [value]);

  return <span ref={containerRef} className="money-amount"><span ref={textRef}>{value}</span></span>;
}
