type CreditCardProps = {
  holder: string;
  lastFour: string;
  expiry: string;
};

export function CreditCard({ holder, lastFour, expiry }: CreditCardProps) {
  return (
    <section className="credit-card" aria-label="Credit card">
      <svg
        className="card-chip"
        width="36"
        height="28"
        viewBox="0 0 36 28"
        fill="none"
        aria-hidden="true"
      >
        <rect x="0.5" y="0.5" width="35" height="27" rx="6" fill="#d5d1b3" />
        <path
          d="M13 1v7l-4 4v4l4 4v7M23 1v7l4 4v4l-4 4v7M1 14h8m18 0h8M13 8h10M13 20h10"
          stroke="#929780"
        />
      </svg>

      <p className="card-number" aria-label={`Card ending in ${lastFour}`}>
        •••• •••• •••• {lastFour}
      </p>

      <div className="card-bottom">
        <span>{holder}</span>
        <span aria-label={`Expires ${expiry}`}>{expiry}</span>
      </div>
    </section>
  );
}
