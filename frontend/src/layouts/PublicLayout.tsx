import { Outlet } from "react-router-dom";

/** App background wash shared by every public and learner screen. */
export default function PublicLayout() {
  return (
    <main className="app-surface">
      <Outlet />
    </main>
  );
}
