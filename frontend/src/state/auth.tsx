import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import {
  googleLoginRequest,
  loginRequest,
  logoutRequest,
  meRequest,
  registerRequest,
  saveTokens,
} from "../lib/authApi";
import type { ApiUser } from "../lib/authApi";
import { createDemoSnapshot, createSnapshot } from "../data/seed";
import type { TrackId } from "../types/landing";

/**
 * Account state for the app.
 *
 * Signing in and signing up go to the FastAPI backend; the tokens it returns
 * are stored so a reload can resume the session. Lesson progress is still kept
 * per account in localStorage, keyed by the API user id, and the demo account
 * stays local because it carries prepared three-month history.
 */

const ACCOUNTS_KEY = "dilp.accounts.v1";
const SESSION_KEY = "dilp.session.v1";
const PENDING_KEY = "dilp.pending-signup.v1";
const DEMO_ACCOUNT_ID = "demo-rhema";

export type Gender = "female" | "male";

export interface Account {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  password: string;
  gender: Gender;
  avatarModel?: Gender;
  /** Uploaded profile photograph, stored as a data URL. */
  photo?: string;
  trackId: TrackId;
  cohort: string;
  joined: string;
  plan: "sponsored" | "demo";
}

export interface SignupInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  gender: Gender;
  photo?: string;
}

export interface AuthResult {
  ok: boolean;
  error?: string;
}

export const DEMO_EMAIL = "rhema@dilp.demo";
export const DEMO_PASSWORD = "rhema1234";

export const DEFAULT_TRACK: TrackId = "frontend";
export const COHORT = "Cohort 2";

/** Track ids in this app and the slugs the API stores. */
const TRACK_SLUGS: Record<TrackId, string> = {
  frontend: "frontend-development",
  backend: "backend-development",
  data: "data-analysis",
  product: "product-design",
  cyber: "cybersecurity",
};

function slugFor(trackId: TrackId): string {
  return TRACK_SLUGS[trackId];
}

function trackForSlug(slug: string | null | undefined): TrackId | undefined {
  const ids = Object.keys(TRACK_SLUGS) as TrackId[];
  return ids.find((id) => TRACK_SLUGS[id] === slug);
}

/** One progress key per account, so learners never overwrite each other. */
export function learnerStorageKey(accountId: string): string {
  return `dilp.learner.v2.${accountId}`;
}

function demoAccount(): Account {
  return {
    id: DEMO_ACCOUNT_ID,
    firstName: "Rhema",
    lastName: "Adeyemi",
    name: "Rhema Adeyemi",
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    gender: "female",
    avatarModel: "female",
    trackId: DEFAULT_TRACK,
    cohort: COHORT,
    joined: "2026-09-02",
    plan: "demo",
  };
}

function readAccounts(): Account[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Account[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: Account[]): void {
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    /* storage unavailable: the session still works in memory */
  }
}

function readSession(): string | null {
  try {
    return window.localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

function writeSession(accountId: string | null): void {
  try {
    if (accountId) window.localStorage.setItem(SESSION_KEY, accountId);
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

export function readPendingSignup(): SignupInput | null {
  try {
    const raw = window.localStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SignupInput;
  } catch {
    return null;
  }
}

export function writePendingSignup(input: SignupInput | null): void {
  try {
    if (input) window.localStorage.setItem(PENDING_KEY, JSON.stringify(input));
    else window.localStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}

/** Cached copy of the account so the profile photo and avatar survive a reload. */
function cacheAccount(account: Account): void {
  const accounts = readAccounts();
  const index = accounts.findIndex((item) => item.id === account.id);
  if (index === -1) writeAccounts([...accounts, account]);
  else writeAccounts(accounts.map((item) => (item.id === account.id ? account : item)));
}

/**
 * Every newly registered learner starts an empty week 1. Only the demo
 * account receives prepared history — this is the rule that keeps a signup
 * from inheriting the demo's three-month progress.
 */
function seedProgress(account: Account): void {
  try {
    window.localStorage.setItem(
      learnerStorageKey(account.id),
      JSON.stringify(createSnapshot(account.trackId, false, account)),
    );
  } catch {
    /* ignore */
  }
}

/** Keeps the progress a returning learner already has and only fills gaps. */
function ensureProgress(account: Account): void {
  try {
    if (!window.localStorage.getItem(learnerStorageKey(account.id))) seedProgress(account);
  } catch {
    /* ignore */
  }
}

const DEMO_SNAPSHOT_VERSION = "3";
const DEMO_SNAPSHOT_KEY = "dilp.demo.snapshot.version";

function writeDemoSnapshot(account: Account): void {
  try {
    window.localStorage.setItem(
      learnerStorageKey(account.id),
      JSON.stringify(createDemoSnapshot(account)),
    );
    window.localStorage.setItem(DEMO_SNAPSHOT_KEY, DEMO_SNAPSHOT_VERSION);
  } catch {
    /* ignore */
  }
}

/** The demo account exists on demand and keeps a complete three-month history. */
function ensureDemoAccount(): Account {
  const accounts = readAccounts();
  const existing = accounts.find((item) => item.id === DEMO_ACCOUNT_ID);
  if (existing) {
    try {
      if (window.localStorage.getItem(DEMO_SNAPSHOT_KEY) !== DEMO_SNAPSHOT_VERSION) {
        writeDemoSnapshot(existing);
      }
    } catch {
      /* ignore */
    }
    return existing;
  }

  const account = demoAccount();
  writeAccounts([...accounts, account]);
  writeDemoSnapshot(account);
  return account;
}

/** Puts the demo account back to its prepared, final-Boss-Level state. */
export function resetDemoAccount(): void {
  const account = ensureDemoAccount();
  writeDemoSnapshot(account);
}

/** Maps the API user onto the account shape the screens already use. */
function accountFromApi(user: ApiUser, previous?: Account): Account {
  const [firstName = "", ...rest] = user.full_name.trim().split(/\s+/);
  const gender = previous?.gender ?? "female";
  return {
    id: String(user.id),
    firstName,
    lastName: rest.join(" "),
    name: user.full_name,
    email: user.email.toLowerCase(),
    password: "",
    gender,
    avatarModel: previous?.avatarModel ?? gender,
    photo: previous?.photo,
    trackId: trackForSlug(user.selected_track_slug) ?? previous?.trackId ?? DEFAULT_TRACK,
    cohort: previous?.cohort ?? COHORT,
    joined: (user.created_at ?? "").slice(0, 10) || new Date().toISOString().slice(0, 10),
    plan: "sponsored",
  };
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}

interface AuthContextValue {
  account: Account | null;
  pendingSignup: SignupInput | null;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signInWithGoogle: (idToken: string) => Promise<AuthResult>;
  startSignup: (input: SignupInput) => void;
  completeSignup: (trackId: TrackId) => Promise<AuthResult>;
  exploreDemo: () => Account;
  signOut: () => void;
  /** Persists profile changes for the signed-in learner. */
  updateProfile: (patch: Partial<Pick<Account, "photo" | "avatarModel" | "name">>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function accountForSession(): Account | null {
  const id = readSession();
  if (!id) return null;
  const accounts = readAccounts();
  return accounts.find((item) => item.id === id) ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(accountForSession);
  const [pendingSignup, setPendingSignup] = useState<SignupInput | null>(readPendingSignup);

  /** Resumes a backend session when only the tokens survived a reload. */
  useEffect(() => {
    if (account) return;
    let cancelled = false;
    void (async () => {
      const user = await meRequest();
      if (!user || cancelled) return;
      const cached = readAccounts().find((item) => item.id === String(user.id));
      const next = accountFromApi(user, cached);
      cacheAccount(next);
      ensureProgress(next);
      writeSession(next.id);
      setAccount(next);
    })();
    return () => {
      cancelled = true;
    };
    // The session is only resumed once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    const clean = email.trim().toLowerCase();

    // The demo account is local: it carries prepared history that no API user has.
    if (clean === DEMO_EMAIL && password === DEMO_PASSWORD) {
      const demo = ensureDemoAccount();
      writeSession(demo.id);
      setAccount(demo);
      return { ok: true };
    }

    try {
      const payload = await loginRequest(clean, password);
      const cached = readAccounts().find((item) => item.email === clean);
      const next = accountFromApi(payload.user, cached);
      saveTokens(payload.tokens);
      cacheAccount(next);
      ensureProgress(next);
      writeSession(next.id);
      setAccount(next);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: messageOf(error) };
    }
  }, []);

  const signInWithGoogle = useCallback(async (idToken: string): Promise<AuthResult> => {
    try {
      const payload = await googleLoginRequest(idToken);
      const email = payload.user.email.toLowerCase();
      const cached = readAccounts().find((item) => item.email === email);
      const next = accountFromApi(payload.user, cached);
      saveTokens(payload.tokens);
      cacheAccount(next);
      ensureProgress(next);
      writeSession(next.id);
      setAccount(next);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: messageOf(error) };
    }
  }, []);

  const startSignup = useCallback((input: SignupInput) => {
    writePendingSignup(input);
    setPendingSignup(input);
  }, []);

  const completeSignup = useCallback(async (trackId: TrackId): Promise<AuthResult> => {
    const pending = readPendingSignup();
    if (!pending) return { ok: false, error: "Your application details are missing. Start again." };

    try {
      const payload = await registerRequest({
        email: pending.email.trim(),
        full_name: `${pending.firstName.trim()} ${pending.lastName.trim()}`.trim(),
        password: pending.password,
        selected_track_slug: slugFor(trackId),
      });

      const next = accountFromApi(payload.user);
      // The API does not store the avatar choices, so keep them on the account.
      next.gender = pending.gender;
      next.avatarModel = pending.gender;
      next.photo = pending.photo;
      next.trackId = trackId;
      next.plan = "sponsored";

      saveTokens(payload.tokens);
      cacheAccount(next);
      seedProgress(next);
      writePendingSignup(null);
      setPendingSignup(null);
      writeSession(next.id);
      setAccount(next);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: messageOf(error) };
    }
  }, []);

  const exploreDemo = useCallback(() => {
    const account = ensureDemoAccount();
    writeSession(account.id);
    setAccount(account);
    return account;
  }, []);

  const signOut = useCallback(() => {
    void logoutRequest();
    writeSession(null);
    setAccount(null);
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<Pick<Account, "photo" | "avatarModel" | "name">>) => {
      setAccount((current) => {
        if (!current) return current;
        const next = { ...current, ...patch };
        writeAccounts(readAccounts().map((item) => (item.id === next.id ? next : item)));
        return next;
      });
    },
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      account,
      pendingSignup,
      signIn,
      signInWithGoogle,
      startSignup,
      completeSignup,
      exploreDemo,
      signOut,
      updateProfile,
    }),
    [
      account,
      pendingSignup,
      signIn,
      signInWithGoogle,
      startSignup,
      completeSignup,
      exploreDemo,
      signOut,
      updateProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
