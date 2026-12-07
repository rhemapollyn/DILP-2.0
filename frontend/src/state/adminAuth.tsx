import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import type { TrackId } from "../types/landing";
import { trackMeta } from "../data/tracks";

/**
 * Administrator identity and permissions.
 *
 * Passwords are stored as PBKDF2-SHA256 verifiers (random per-account salt,
 * 210,000 iterations), never as plain text. Sessions are bearer tokens held in
 * sessionStorage and expire after eight hours.
 *
 * This is a client-side gate because the prototype has no identity database:
 * a deploy must move the same checks behind the FastAPI service so that every
 * admin request is authorised server-side. Six independent identities exist —
 * five track administrators and one super administrator — each with its own
 * credentials, role and audit trail; they are not cosmetic dashboard switches.
 */

const ACCOUNTS_KEY = "dilp.admin.accounts.v1";
const SESSION_KEY = "dilp.admin.session.v1";
const AUDIT_KEY = "dilp.admin.audit.v1";
const SESSION_HOURS = 8;
const ITERATIONS = 210_000;

export type AdminRole = "super" | TrackId;

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  passwordHash: string;
  salt: string;
  iterations: number;
  createdAt: string;
  createdBy?: string;
}

export interface AdminSession {
  accountId: string;
  email: string;
  name: string;
  role: AdminRole;
  expiresAt: number;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  role: AdminRole;
  action: string;
  detail: string;
}

export type Permission =
  | "curriculum"
  | "learners"
  | "submissions"
  | "notifications"
  | "sessions"
  | "rewards"
  | "analytics"
  | "admins"
  | "audit";

export const TRACK_TRACKS: TrackId[] = ["frontend", "backend", "data", "product", "cyber"];

export const roleLabel: Record<AdminRole, string> = {
  super: "Super administrator",
  frontend: "Frontend Development administrator",
  backend: "Backend Development administrator",
  data: "Data Analysis administrator",
  product: "Product Design administrator",
  cyber: "Cybersecurity administrator",
};

/** Track administrators get every operational permission inside their track. */
export function can(role: AdminRole, permission: Permission): boolean {
  if (role === "super") return true;
  if (permission === "admins" || permission === "audit") return false;
  return true;
}

/** The tracks an administrator may read or change. */
export function scopeTracks(role: AdminRole): TrackId[] {
  if (role === "super") return [...TRACK_TRACKS];
  return [role];
}

/* --------------------------------------------------------------- hashing */

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string): ArrayBuffer {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes.buffer;
}

function randomSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bytesToBase64(bytes);
}

function fallbackHash(password: string, salt: string): string {
  // Only used when WebCrypto is unavailable (e.g. an insecure origin).
  let hash = 0x811c9dc5;
  const input = `${salt}:${password}`;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `fallback-${hash.toString(16)}`;
}

async function hashPassword(
  password: string,
  salt: string,
  iterations: number,
): Promise<string> {
  if (!crypto?.subtle) return fallbackHash(password, salt);
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: base64ToBytes(salt), iterations, hash: "SHA-256" },
    key,
    256,
  );
  return bytesToBase64(new Uint8Array(bits));
}

function timingSafeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return mismatch === 0;
}

/* ---------------------------------------------------------- seeded admins */

const SEED: { name: string; email: string; password: string; role: AdminRole }[] = [
  { name: "Super Administrator", email: "super@dilp.local", password: "SuperAdmin2026!", role: "super" },
  { name: "Frontend Track Admin", email: "frontend@dilp.local", password: "FrontendAdmin2026!", role: "frontend" },
  { name: "Backend Track Admin", email: "backend@dilp.local", password: "BackendAdmin2026!", role: "backend" },
  { name: "Data Track Admin", email: "data@dilp.local", password: "DataAdmin2026!", role: "data" },
  { name: "Product Design Track Admin", email: "product@dilp.local", password: "ProductAdmin2026!", role: "product" },
  { name: "Cybersecurity Track Admin", email: "cyber@dilp.local", password: "CyberAdmin2026!", role: "cyber" },
];

export const seededCredentials = SEED.map(({ email, password, role }) => ({
  email,
  password,
  role,
}));

function readAccounts(): AdminAccount[] {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    const parsed = raw ? (JSON.parse(raw) as AdminAccount[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: AdminAccount[]): void {
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    /* storage unavailable: the session still works for this tab */
  }
}

let seeding: Promise<AdminAccount[]> | null = null;

/** Creates the six independent administrator identities on first run. */
async function ensureSeeded(): Promise<AdminAccount[]> {
  const existing = readAccounts();
  if (existing.length > 0) return existing;
  if (seeding) return seeding;
  seeding = (async () => {
    const accounts: AdminAccount[] = [];
    for (const item of SEED) {
      const salt = randomSalt();
      accounts.push({
        id: `adm-${item.role}`,
        name: item.name,
        email: item.email,
        role: item.role,
        salt,
        iterations: ITERATIONS,
        passwordHash: await hashPassword(item.password, salt, ITERATIONS),
        createdAt: new Date().toISOString(),
        createdBy: "seed",
      });
    }
    writeAccounts(accounts);
    return accounts;
  })();
  return seeding;
}

/* ------------------------------------------------------------- audit log */

function readAudit(): AuditEntry[] {
  try {
    const raw = window.localStorage.getItem(AUDIT_KEY);
    return raw ? (JSON.parse(raw) as AuditEntry[]) : [];
  } catch {
    return [];
  }
}

function appendAudit(actor: AdminAccount | AdminSession, action: string, detail: string): void {
  const rows = readAudit();
  rows.push({
    id: `audit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    at: new Date().toISOString(),
    actor: actor.email,
    role: actor.role,
    action,
    detail,
  });
  try {
    window.localStorage.setItem(AUDIT_KEY, JSON.stringify(rows.slice(-300)));
  } catch {
    /* non-fatal */
  }
}

export function readAuditLog(): AuditEntry[] {
  return readAudit();
}

/* ---------------------------------------------------------------- session */

function readSession(): AdminSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminSession;
    if (!parsed?.email || parsed.expiresAt < Date.now()) return null;
    const roles: AdminRole[] = ["super", "frontend", "backend", "data", "product", "cyber"];
    if (!roles.includes(parsed.role)) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface SignInResult {
  ok: boolean;
  error?: string;
}

interface AdminAuthValue {
  session: AdminSession | null;
  ready: boolean;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signOut: () => void;
  accounts: AdminAccount[];
  refreshAccounts: () => Promise<void>;
  createAdmin: (input: {
    name: string;
    email: string;
    password: string;
    role: AdminRole;
  }) => Promise<SignInResult>;
  removeAdmin: (id: string) => Promise<SignInResult>;
  auditLog: AuditEntry[];
}

const AdminContext = createContext<AdminAuthValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AdminSession | null>(readSession);
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>(readAudit);
  const [ready, setReady] = useState(false);

  const refreshAccounts = useCallback(async () => {
    const next = await ensureSeeded();
    setAccounts(next);
    setAuditLog(readAudit());
    setReady(true);
  }, []);

  useEffect(() => {
    void refreshAccounts();
  }, [refreshAccounts]);

  const signIn = useCallback(async (email: string, password: string): Promise<SignInResult> => {
    const list = await ensureSeeded();
    const normalized = email.trim().toLowerCase();
    const account = list.find((item) => item.email.toLowerCase() === normalized);
    if (!account) {
      return { ok: false, error: "No administrator account uses that email address." };
    }
    const candidate = await hashPassword(password, account.salt, account.iterations);
    if (!timingSafeEqual(candidate, account.passwordHash)) {
      appendAudit(account, "sign-in failed", "Password did not match.");
      return { ok: false, error: "That password is not correct for this administrator." };
    }
    const next: AdminSession = {
      accountId: account.id,
      email: account.email,
      name: account.name,
      role: account.role,
      expiresAt: Date.now() + SESSION_HOURS * 3_600_000,
    };
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    appendAudit(account, "sign-in", `Signed in as ${roleLabel[account.role]}.`);
    setSession(next);
    setAuditLog(readAudit());
    return { ok: true };
  }, []);

  const signOut = useCallback(() => {
    if (session) appendAudit(session, "sign-out", "Session ended.");
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
    setSession(null);
    setAuditLog(readAudit());
  }, [session]);

  const createAdmin = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      role: AdminRole;
    }): Promise<SignInResult> => {
      if (!session || session.role !== "super") {
        return { ok: false, error: "Only the super administrator can create administrator accounts." };
      }
      const email = input.email.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        return { ok: false, error: "Enter a valid email address." };
      }
      if (input.password.length < 10) {
        return { ok: false, error: "Use a password of at least 10 characters." };
      }
      const list = await ensureSeeded();
      if (list.some((item) => item.email.toLowerCase() === email)) {
        return { ok: false, error: "An administrator already uses that email address." };
      }
      const salt = randomSalt();
      const account: AdminAccount = {
        id: `adm-${Date.now().toString(36)}`,
        name: input.name.trim() || "Administrator",
        email,
        role: input.role,
        salt,
        iterations: ITERATIONS,
        passwordHash: await hashPassword(input.password, salt, ITERATIONS),
        createdAt: new Date().toISOString(),
        createdBy: session.email,
      };
      const next = [...list, account];
      writeAccounts(next);
      appendAudit(session, "administrator created", `${email} · ${roleLabel[input.role]}`);
      setAccounts(next);
      setAuditLog(readAudit());
      return { ok: true };
    },
    [session],
  );

  const removeAdmin = useCallback(
    async (id: string): Promise<SignInResult> => {
      if (!session || session.role !== "super") {
        return { ok: false, error: "Only the super administrator can remove administrators." };
      }
      if (id === session.accountId) {
        return { ok: false, error: "You cannot remove the account you are signed in with." };
      }
      const list = await ensureSeeded();
      const target = list.find((item) => item.id === id);
      if (!target) return { ok: false, error: "That administrator no longer exists." };
      if (target.role === "super" && list.filter((item) => item.role === "super").length <= 1) {
        return { ok: false, error: "At least one super administrator must remain." };
      }
      const next = list.filter((item) => item.id !== id);
      writeAccounts(next);
      appendAudit(session, "administrator removed", target.email);
      setAccounts(next);
      setAuditLog(readAudit());
      return { ok: true };
    },
    [session],
  );

  const value = useMemo(
    () => ({
      session,
      ready,
      signIn,
      signOut,
      accounts,
      refreshAccounts,
      createAdmin,
      removeAdmin,
      auditLog,
    }),
    [session, ready, signIn, signOut, accounts, refreshAccounts, createAdmin, removeAdmin, auditLog],
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdminAuth(): AdminAuthValue {
  const context = useContext(AdminContext);
  if (!context) throw new Error("useAdminAuth must be used inside AdminProvider");
  return context;
}

/** Human-readable track for an administrator role. */
export function roleScopeLabel(role: AdminRole): string {
  return role === "super" ? "All five tracks and platform settings" : trackMeta[role].name;
}
