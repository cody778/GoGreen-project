import type { Route } from "./+types/home";
import { CreditCard } from "../components/credit-card";

const streakDays = 7;
const milestoneDays = 14;

const transactions = [
  { id: 1, date: "1 Dec", description: "Coffee", amount: "−45.00" },
  { id: 2, date: "30 Nov", description: "Groceries", amount: "−238.50" },
  { id: 3, date: "29 Nov", description: "Metro", amount: "−24.00" },
];

export function meta({}: Route.MetaArgs) {
  return [
    { title: "My card · GoGreen" },
    { name: "description", content: "Your GoGreen card." },
  ];
}

export default function Home() {
  return (
    <main className="page">
      <CreditCard holder="Alex Morgan" lastFour="4242" expiry="08/29" />

      <section className="streak" aria-labelledby="streak-title">
        <div className="streak-labels">
          <h2 id="streak-title">{streakDays} day streak</h2>
          <span>{milestoneDays}-day milestone</span>
        </div>
        <progress
          value={streakDays}
          max={milestoneDays}
          aria-labelledby="streak-title"
          aria-valuetext={`${streakDays} of ${milestoneDays} days`}
        />
      </section>

      <table className="transactions">
        <caption>Recent transactions</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Description</th>
            <th scope="col">Amount</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
            <tr key={transaction.id}>
              <td>{transaction.date}</td>
              <td>{transaction.description}</td>
              <td>{transaction.amount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
