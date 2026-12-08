import type { Route } from "./+types/money";
import { BackButton } from "../components/back-button";

type Spending = {
  habit: string;
  icon: string;
  amount: string;
  note: string;
  share: number;
};

type Purchase = {
  shop: string;
  date: string;
  amount: string;
  tag: string;
  needsReview?: boolean;
};

const spending: Spending[] = [
  { habit: "Smoking", icon: "cigarette", amount: "€18.90", note: "2 purchases", share: 40 },
  { habit: "Late-night snacks", icon: "candy", amount: "€28.70", note: "5 purchases", share: 60 },
  { habit: "Alcohol", icon: "wine", amount: "€0", note: "Clean all month", share: 0 },
];

const purchases: Purchase[] = [
  { shop: "McDonald's", date: "Today, 21:14", amount: "−€8.60", tag: "Late-night snacks" },
  { shop: "Liquor store", date: "Today, 18:02", amount: "−€23.40", tag: "Needs review", needsReview: true },
  { shop: "McDonald's", date: "Yesterday, 23:40", amount: "−€6.20", tag: "Late-night snacks" },
  { shop: "The Vape shop", date: "Yesterday, 16:25", amount: "−€12.90", tag: "Smoking" },
];

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Money · Resetly" },
    { name: "description", content: "See what you saved and what you spent on your habits." },
  ];
}

export default function Money() {
  return (
    <main className="page money">
      <img className="ambient-glow" src="/money/ambient-glow.svg" alt="" width="520" height="380" />
      <header className="money-header">
        <BackButton to="/home" />
        <h1 className="user-name">Money</h1>
      </header>

      <section className="balance" aria-label="Saved since your streak started">
        <div className="balance-text">
          <span className="balance-label">Saved since your streak started</span>
          <strong className="balance-number">€126</strong>
          <span className="balance-note">
            You used to spend about €3 a day on your habits. That's a new pair of sneakers.
          </span>
        </div>
      </section>

      <div className="section-head">
        <h2 className="section-title">Spent this month</h2>
        <strong className="section-title spending-total">€47.60</strong>
      </div>
      <ul className="spending">
        {spending.map((item) => (
          <li key={item.habit}>
            <div className="spending-row">
              <img src={`/money/${item.icon}.svg`} alt="" width="18" height="18" />
              <span className="quest-title">{item.habit}</span>
              <span className="spending-amount">
                <span className={item.share ? "quest-title" : "quest-title spending-total"}>{item.amount}</span>
                <span className="quest-note">{item.note}</span>
              </span>
            </div>
            <progress value={item.share} max={100} aria-label={`${item.habit} share of spending`} />
          </li>
        ))}
      </ul>

      <h2 className="section-title">Recent purchases</h2>
      <ul className="purchases">
        {purchases.map((purchase) => (
          <li key={purchase.date} className={purchase.needsReview ? "purchase purchase-review" : "purchase"}>
            <span className="purchase-icon">
              <img src="/money/store.svg" alt="" width="20" height="20" />
            </span>
            <span className="quest-text">
              <span className="quest-title">{purchase.shop}</span>
              <span className="quest-note">{purchase.date}</span>
            </span>
            <span className="purchase-amount">
              <span className="quest-title">{purchase.amount}</span>
              <span className="purchase-tag">{purchase.tag}</span>
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}
