import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Award,
  BookOpen,
  Compass,
  Flag,
  Gift,
  HelpCircle,
  LayoutDashboard,
  Library,
  LogOut,
  Radio,
  ShieldCheck,
  Trophy,
  User,
} from "lucide-react";

import { Modal } from "../common/Modal";
import { useLearner } from "../../state/LearnerProvider";
import { useAuth } from "../../state/auth";

const items = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, match: ["/dashboard"] },
  { to: "/learn", label: "My Learning", icon: BookOpen, match: ["/learn", "/assessments"] },
  { to: "/practice", label: "Practice Centre", icon: ShieldCheck, match: ["/practice"] },
  { to: "/projects", label: "Projects", icon: Flag, match: ["/projects"] },
  { to: "/leadership", label: "Leadership Sessions", icon: Radio, match: ["/leadership"] },
  { to: "/leaderboards", label: "Leaderboard", icon: Trophy, match: ["/leaderboards"] },
  { to: "/achievements", label: "Achievements", icon: Award, match: ["/achievements"] },
  { to: "/store", label: "Rewards Store", icon: Gift, match: ["/store"] },
  { to: "/resources", label: "Resources", icon: Library, match: ["/resources"] },
  { to: "/my-track", label: "My Track", icon: Compass, match: ["/my-track"] },
  { to: "/profile", label: "Profile", icon: User, match: ["/profile"] },
];

export function LearnerSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { track, level } = useLearner();
  const { signOut } = useAuth();
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <aside className={open ? "side is-open" : "side"}>
      <Link className="side__brand" to="/dashboard" onClick={onClose}>
        <img src="/brand/dilp-mark.png" alt="" />
        <span>
          <strong>DILP</strong>
          <em>by Cedars</em>
        </span>
      </Link>

      <nav className="side__nav" aria-label="Learner sections">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.match.some((path) => location.pathname.startsWith(path));
          return (
            <Link
              key={item.to}
              to={item.to}
              className={active ? "side__link is-active" : "side__link"}
              aria-current={active ? "page" : undefined}
              onClick={onClose}
            >
              <Icon size={21} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="side__footer">
        <Link className="side__track" to="/my-track" onClick={onClose}>
          <span className={`side__track-dot tone-${track.tone}`} aria-hidden="true" />
          <span>
            <strong>{track.shortName}</strong>
            <em>Level {level.level}</em>
          </span>
        </Link>
        <button type="button" className="side__help" onClick={() => setHelpOpen(true)}>
          <HelpCircle size={20} aria-hidden="true" />
          <span>Help</span>
        </button>
        <button
          type="button"
          className="side__help side__signout"
          onClick={() => {
            onClose();
            signOut();
            navigate("/");
          }}
        >
          <LogOut size={20} aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>

      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} eyebrow="Support" title="Need a hand?">
        <p className="shell-modal__copy">
          Your facilitator holds a drop-in session every Wednesday at 16:00. For anything
          blocking your progress, email the programme team and include your track and week.
        </p>
        <ul className="shell-modal__list">
          <li>
            <strong>Learning:</strong> lessons unlock weekly — pass the assessment to open the next week.
          </li>
          <li>
            <strong>Practice:</strong> every activity accepts a link to work done outside DILP.
          </li>
          <li>
            <strong>Boss Levels:</strong> open inside each month of My Learning once the
            month&apos;s assessment is passed.
          </li>
        </ul>
        <a className="btn btn--soft btn--block shell-modal__action" href="mailto:programme@cedars.example">
          Email the programme team
        </a>
      </Modal>
    </aside>
  );
}
