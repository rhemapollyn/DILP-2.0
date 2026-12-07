import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { LearnerSidebar } from "../components/learner/LearnerSidebar";
import { LearnerTopbar } from "../components/learner/LearnerTopbar";
import { LearnerProvider } from "../state/LearnerProvider";
import { CoinRewardLayer, CoinWalletModal } from "../components/gamification/CoinReward";

/** The shell that wraps every learner screen. */
function Shell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  return (
    <div className="shell">
      <LearnerSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && (
        <button
          type="button"
          className="shell__scrim"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <div className="shell__main">
        <LearnerTopbar onMenu={() => setMenuOpen(true)} />
        <div className="shell__content">
          <Outlet />
        </div>
      </div>
      <CoinRewardLayer />
      <CoinWalletModal />
    </div>
  );
}

/**
 * Authenticated learner shell: fixed sidebar, top bar and the scrolling
 * content column. Every learner screen renders inside this layout.
 */
export default function LearnerLayout() {
  return (
    <LearnerProvider>
      <Shell />
    </LearnerProvider>
  );
}
