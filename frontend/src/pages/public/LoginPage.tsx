import { useCallback, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Play, Sparkles } from "lucide-react";

import { AuthShell } from "../../components/auth/AuthShell";
import { GoogleButton, GOOGLE_CLIENT_ID } from "../../components/auth/GoogleButton";
import { Button } from "../../components/common";
import { DEMO_EMAIL, DEMO_PASSWORD, useAuth } from "../../state/auth";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function LoginPage() {
  const navigate = useNavigate();
  const { account, signIn, signInWithGoogle, exploreDemo, signOut } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!emailPattern.test(email.trim())) {
      setError("Enter the email address you registered with.");
      return;
    }
    if (password.length < 6) {
      setError("Passwords are at least 6 characters.");
      return;
    }

    setBusy(true);
    const result = await signIn(email, password);
    setBusy(false);

    if (!result.ok) {
      setError(result.error ?? "Those details did not work.");
      return;
    }

    setError("");
    navigate("/dashboard");
  };

  const handleGoogle = useCallback(
    async (credential: string) => {
      setBusy(true);
      const result = await signInWithGoogle(credential);
      setBusy(false);
      if (!result.ok) {
        setError(result.error ?? "Google sign-in did not work.");
        return;
      }
      setError("");
      navigate("/dashboard");
    },
    [navigate, signInWithGoogle],
  );

  const handleGoogleError = useCallback((message: string) => setError(message), []);

  return (
    <AuthShell>
      {account ? (
        <div className="auth__signed-in">
          <p className="eyebrow">Active session</p>
          <h1>You&apos;re signed in as {account.firstName}</h1>
          <p>
            {account.email} · {account.plan === "demo" ? "Demo account" : "Learner account"}
          </p>
          <Button variant="gold" block iconRight={<ArrowRight size={16} />} onClick={() => navigate("/dashboard")}>
            Open my dashboard
          </Button>
          <Button
            variant="secondary"
            block
            onClick={() => {
              signOut();
              setEmail("");
              setPassword("");
            }}
          >
            Sign out
          </Button>
        </div>
      ) : (
        <>
          <p className="eyebrow">Sign in</p>
          <h1>Welcome back</h1>
          <p className="auth-card__lede">
            Sign in to pick up your lessons, practice and projects where you left them.
          </p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="login-email">Email address</label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                }}
                placeholder="you@example.com"
              />
            </div>

            <div className="field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError("");
                }}
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p className="auth__error" role="alert">
                {error}
              </p>
            )}

            <Button type="submit" variant="gold" block className="auth__submit" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          {GOOGLE_CLIENT_ID && (
            <div className="auth__google-wrap">
              <GoogleButton onCredential={handleGoogle} onError={handleGoogleError} />
            </div>
          )}

          <div className="auth__divider">
            <span>or</span>
          </div>

          <div className="auth__demo">
            <div className="auth__demo-head">
              <Sparkles size={16} aria-hidden="true" />
              <strong>Explore the demo account</strong>
            </div>
            <p>
              Open Rhema&apos;s completed three-month history — every lesson and assessment, Boss
              Levels 1–2 cleared, and the final Boss build ready to run through to graduation.
            </p>
            <Button
              variant="secondary"
              block
              icon={<Play size={15} />}
              onClick={() => {
                exploreDemo();
                navigate("/dashboard");
              }}
            >
              Explore demo account
            </Button>
            <p className="auth__demo-hint">
              Demo sign-in: {DEMO_EMAIL} / {DEMO_PASSWORD}
            </p>
          </div>

          <p className="auth__swap">
            New to DILP? <Link to="/signup">Apply for the next cohort</Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
