import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { createDemoSnapshot, createSnapshot } from "../data/seed";
import type { TrackId } from "../types/landing";

/**
 * Local account store for the prototype. Accounts, the active session and the
 * pending application live in localStorage so signing out and back in keeps
 * each learner's progress separate. The shape mirrors the future user API.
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

export const DEMO_EMAIL = "rhema@dilp.demo";
export const DEMO_PASSWORD = "rhema1234";

export const DEFAULT_TRACK: TrackId = "frontend";
export const COHORT = "Cohort 2";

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

function createId(email: string): string {
  const slug = email.split("@")[0].replace(/[^a-z0-9]/gi, "").toLowerCase();
  return `${slug || "learner"}-${Date.now().toString(36)}`;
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

interface AuthContextValue {
  account: Account | null;
  pendingSignup: SignupInput | null;
  signIn: (email: string, password: string) => { ok: boolean; error?: string };
  startSignup: (input: SignupInput) => void;
  completeSignup: (trackId: TrackId) => Account | null;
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

  const signIn = useCallback((email: string, password: string) => {
    const accounts = readAccounts();
    const found = accounts.find(
      (item) => item.email.toLowerCase() === email.trim().toLowerCase(),
    );
    if (!found) {
      return { ok: false, error: "No DILP account matches that email address." };
    }
    if (found.password !== password) {
      return { ok: false, error: "That password does not match this account." };
    }
    writeSession(found.id);
    setAccount(found);
    return { ok: true };
  }, []);

  const startSignup = useCallback((input: SignupInput) => {
    writePendingSignup(input);
    setPendingSignup(input);
  }, []);

  const completeSignup = useCallback((trackId: TrackId) => {
    const pending = readPendingSignup();
    if (!pending) return null;

    const email = pending.email.trim().toLowerCase();
    const accounts = readAccounts();
    const duplicate = accounts.find((item) => item.email.toLowerCase() === email);

    const account: Account =
      duplicate ?? {
        id: createId(email),
        firstName: pending.firstName.trim(),
        lastName: pending.lastName.trim(),
        name: `${pending.firstName.trim()} ${pending.lastName.trim()}`.trim(),
        email,
        password: pending.password,
        gender: pending.gender,
        avatarModel: pending.gender,
        photo: pending.photo,
        trackId,
        cohort: COHORT,
        joined: new Date().toISOString().slice(0, 10),
        plan: "sponsored",
      };

    account.trackId = trackId;

    if (!duplicate) {
      writeAccounts([...accounts, account]);
      seedProgress(account);
    } else {
      // A returning email keeps the progress it already has; only a missing
      // snapshot is initialised, so signing the form again cannot wipe a journey.
      writeAccounts(accounts.map((item) => (item.id === account.id ? account : item)));
      try {
        if (!window.localStorage.getItem(learnerStorageKey(account.id))) seedProgress(account);
      } catch {
        /* ignore */
      }
    }

    writePendingSignup(null);
    setPendingSignup(null);
    writeSession(account.id);
    setAccount(account);
    return account;
  }, []);

  const exploreDemo = useCallback(() => {
    const account = ensureDemoAccount();
    writeSession(account.id);
    setAccount(account);
    return account;
  }, []);

  const signOut = useCallback(() => {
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
      startSignup,
      completeSignup,
      exploreDemo,
      signOut,
      updateProfile,
    }),
    [account, pendingSignup, signIn, startSignup, completeSignup, exploreDemo, signOut, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
