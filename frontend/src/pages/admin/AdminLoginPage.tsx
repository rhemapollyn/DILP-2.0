import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";

import { Button } from "../../components/common/Button";
import { roleLabel, seededCredentials, useAdminAuth } from "../../state/adminAuth";

export default function AdminLoginPage() {
  const { session, signIn, ready } = useAdminAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showSeeds, setShowSeeds] = useState(false);

  if (session) return <Navigate to="/admin/dashboard" replace />;

  return (
    <div className="admin-login">
      <form
        className="admin-login__card"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setError(null);
          const result = await signIn(email, password);
          setBusy(false);
          if (!result.ok) {
            setError(result.error ?? "Sign in failed.");
            return;
          }
          navigate("/admin/dashboard", { replace: true });
        }}
      >
        <div className="admin-login__brand">
          <img src="/brand/dilp-mark.png" alt="DILP" />
          <span>
            <strong>DILP Administration</strong>
            <em>Cedars Productivity Centre</em>
          </span>
        </div>

        <h1>Administrator sign in</h1>
        <p className="admin-login__lede">
          Six administrator identities exist: one super administrator and one for each track. Track
          administrators can only act inside their own track; the super administrator manages every
          track, the reward rules and other administrator accounts.
        </p>

        <label className="admin-field">
          <span>Administrator email</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
            placeholder="frontend@dilp.local"
            required
          />
        </label>

        <label className="admin-field">
          <span>Password</span>
          <span className="admin-field__wrap">
            <input
              type={show ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              aria-label={show ? "Hide password" : "Show password"}
              onClick={() => setShow((current) => !current)}
            >
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </span>
        </label>

        {error && (
          <p className="admin-login__error" role="alert">
            {error}
          </p>
        )}

        <Button type="submit" variant="gold" block disabled={!ready || busy}>
          {busy ? "Verifying credentials…" : "Sign in to administration"}
        </Button>

        <button
          type="button"
          className="admin-login__seeds-toggle"
          onClick={() => setShowSeeds((value) => !value)}
          aria-expanded={showSeeds}
        >
          <KeyRound size={14} /> {showSeeds ? "Hide seeded accounts" : "Show seeded administrator accounts"}
        </button>

        {showSeeds && (
          <div className="admin-login__seeds">
            <p>
              These six accounts are seeded on first run for this prototype, each with its own
              PBKDF2-hashed password. Change or remove them before any real deployment.
            </p>
            <ul>
              {seededCredentials.map((item) => (
                <li key={item.email}>
                  <strong>{item.email}</strong>
                  <code>{item.password}</code>
                  <em>{roleLabel[item.role]}</em>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="admin-login__note">
          <ShieldCheck size={13} aria-hidden="true" /> Passwords are stored as PBKDF2-SHA256
          verifiers with a random salt per account. Sessions last eight hours and every sign-in,
          provisioning action and review is written to the administrator audit log.
        </p>
      </form>
    </div>
  );
}
