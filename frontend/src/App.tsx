import { AuthProvider } from "./state/auth";
import { AdminProvider } from "./state/adminAuth";
import { LeadershipProvider } from "./state/LeadershipProvider";
import AppRoutes from "./routes/AppRoutes";

export default function App() {
  return (
    <AuthProvider>
      <AdminProvider>
        <LeadershipProvider>
          <AppRoutes />
        </LeadershipProvider>
      </AdminProvider>
    </AuthProvider>
  );
}
