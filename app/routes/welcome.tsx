import { Link } from "react-router";
import type { Route } from "./+types/welcome";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Welcome · Resetly" },
    { name: "description", content: "Break bad habits. Together." },
  ];
}

export default function Welcome() {
  return (
    <main className="page welcome">
      <img className="ambient-glow" src="/welcome/ambient-glow.svg" alt="" width="640" height="640" />

      <div className="welcome-symbol" aria-hidden="true">
        <img className="welcome-glow" src="/welcome/symbol-glow.svg" alt="" width="260" height="260" />
        <img className="welcome-ring-1" src="/welcome/symbol-ring-1.svg" alt="" width="143" height="143" />
        <img className="welcome-ring-2" src="/welcome/symbol-ring-2.png" alt="" width="171.6" height="171.6" />
        <img className="welcome-ring-3" src="/welcome/symbol-ring-3.svg" alt="" width="200.2" height="200.2" />
        <img className="welcome-ring-4" src="/welcome/symbol-ring-4.png" alt="" width="228.8" height="228.8" />
        <img className="welcome-core" src="/welcome/symbol-core.svg" alt="" width="218.4" height="218.4" />
        <img className="welcome-spark-1" src="/welcome/spark-1.svg" alt="" width="15.6" height="15.6" />
        <img className="welcome-spark-2" src="/welcome/spark-2.svg" alt="" width="22.1" height="22.1" />
        <img className="welcome-spark-3" src="/welcome/spark-3.svg" alt="" width="18.2" height="18.2" />
        <img className="welcome-spark-4" src="/welcome/spark-4.svg" alt="" width="24.7" height="24.7" />
      </div>

      <h1 className="welcome-title">Resetly</h1>
      <p className="welcome-tagline">Break bad habits. Together.</p>
      <p className="welcome-intro">
        Keep your streak alive, climb the leaderboard and push your friends to stay strong.
      </p>

      <div className="welcome-actions">
        <Link to="/signup" className="button">Get started</Link>
        <Link to="/login" className="button button-ghost">I already have an account</Link>
      </div>
    </main>
  );
}
