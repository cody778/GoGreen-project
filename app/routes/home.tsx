import type { Route } from "./+types/home";
import { CreditCard } from "../components/credit-card";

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
    </main>
  );
}
