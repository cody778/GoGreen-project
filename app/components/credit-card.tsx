type CreditCardProps = {
  holder: string;
  lastFour: string;
  expiry: string;
  color?: "violet" | "ocean" | "berry";
};

export function CreditCard({ holder, lastFour, expiry, color = "violet" }: CreditCardProps) {
  return (
    <section className={`credit-card card-${color}`} aria-label="Credit card">
      <img className="card-glow-pink" src="/home/card-glow-pink.svg" alt="" width="300" height="300" />
      <img className="card-glow-violet" src="/home/card-glow-violet.svg" alt="" width="300" height="300" />
      <img className="card-orbit" src="/home/card-orbit.svg" alt="" width="144" height="126" />

      <div className="card-top">
        <p className="card-label">GoGreen · Habit card</p>
        <img src="/home/card-chip.svg" alt="" width="36" height="26" />
      </div>

      <div className="card-details">
        <p className="card-number" aria-label={`Card ending in ${lastFour}`}>
          ••••  ••••  ••••  {lastFour}
        </p>
        <div className="card-bottom">
          <span>{holder}</span>
          <span aria-label={`Expires ${expiry}`}>{expiry}</span>
        </div>
      </div>
    </section>
  );
}
