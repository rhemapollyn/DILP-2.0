import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";

import { useAuth } from "../state/auth";

/**
 * Learner routes are private. Without a session the visitor is sent back to
 * the public splash page, which is where every visit starts.
 */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { account } = useAuth();
  const location = useLocation();

  if (!account) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}
