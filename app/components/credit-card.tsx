import { MoneyAmount } from "./money-amount";

type CreditCardProps = {
  holder: string;
  lastFour: string;
  expiry: string;
  label?: string;
  saved?: string;
  savedLabel?: string;
  color?: "violet" | "ocean" | "berry";
};

export function CreditCard({ holder, lastFour, expiry, label = "Resetly · Habit card", saved, savedLabel = "Saved", color = "violet" }: CreditCardProps) {
  return (
    <section className={`credit-card card-${color}`} aria-label="Credit card">
      <img className="card-glow-pink" src="/home/card-glow-pink.svg" alt="" width="300" height="300" />
      <img className="card-glow-violet" src="/home/card-glow-violet.svg" alt="" width="300" height="300" />
      <img className="card-orbit" src="/home/card-orbit.svg" alt="" width="144" height="126" />

      <div className="card-top">
        <p className="card-label">{label}</p>
        <img src="/home/card-chip.svg" alt="" width="36" height="26" />
      </div>

      {saved && (
        <p className="card-saved">
          <span className="card-label">{savedLabel}</span>
          <MoneyAmount value={saved} />
        </p>
      )}

      <div className="card-details">
        <p className="card-number">
          <span aria-hidden="true">••••  ••••  ••••  {lastFour || "••••"}</span>
          <span className="sr-inline">{/^\d{4}$/.test(lastFour) ? `Card ending in ${lastFour}` : "Card number unavailable"}</span>
        </p>
        <div className="card-bottom">
          <span>{holder}</span>
          <span>
            <span aria-hidden="true">{expiry || "MM/YY"}</span>
            <span className="sr-inline">{expiry ? `Expires ${expiry}` : "Expiry unavailable"}</span>
          </span>
        </div>
      </div>
    </section>
  );
}
