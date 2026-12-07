import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";

import { useAdminAuth } from "../state/adminAuth";

/** Blocks admin screens unless the administrator has signed in this session. */
export default function RequireAdmin({ children }: { children: ReactNode }) {
  const { session } = useAdminAuth();
  if (!session) return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
}
