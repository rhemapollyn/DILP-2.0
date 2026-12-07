import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";

import { Mascot } from "../mascot/Mascot";

const facts = [
  "Five tracks, each taught with its own tools and projects",
  "Three months of guided lessons, practice and assessments",
  "Monthly Boss Levels that test real application",
  "Fully sponsored — no cost to the learner",
];

/** Brand panel + form column shared by the auth screens. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth__brand">
        <Link className="auth__brand-top" to="/" aria-label="DILP home">
          <img src="/brand/dilp-mark.png" alt="DILP — Digital Innovation and Leadership Program" />
          <span aria-hidden="true" />
          <img src="/brand/cedars-logo.png" alt="Cedars Productivity Centre" />
        </Link>

        <div className="auth__brand-copy">
          <p className="eyebrow">Digital Innovation &amp; Leadership Programme</p>
          <h2>
            Learn. Build. <span>Lead.</span>
          </h2>
          <p>
            The 3-month digital academy in Bonny Island. Lessons, practice, projects and
            Boss Levels — all in one place.
          </p>
        </div>

        <ul className="auth__facts">
          {facts.map((fact) => (
            <li key={fact}>
              <CheckCircle2 size={16} aria-hidden="true" />
              {fact}
            </li>
          ))}
        </ul>

        <div className="auth__mascot">
          <Mascot size="sm" mood="happy" />
          <p>
            <strong>Your guide</strong>
            <span>Celebrates every lesson, assessment and Boss Level you clear.</span>
          </p>
        </div>
      </aside>

      <main className="auth__panel">
        <Link className="auth__back" to="/">
          Back to home
        </Link>
        <div className="auth-card">{children}</div>
        <p className="auth__legal">
          Cedars Productivity Centre · DILP prototype. Accounts and progress are stored on this
          device only.
        </p>
      </main>
    </div>
  );
}
