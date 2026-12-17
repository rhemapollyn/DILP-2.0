/**
 * Client for the FastAPI auth endpoints. Tokens are kept in localStorage so a
 * reload can resume the session; the password is never stored.
 */

import { apiUrl } from "./apiBase";

const ACCESS_KEY = "dilp.api.access.v1";
const REFRESH_KEY = "dilp.api.refresh.v1";

const REQUEST_TIMEOUT_MS = 45_000;

export interface ApiUser {
  id: number;
  email: string;
  full_name: string;
  headline?: string | null;
  avatar_url?: string | null;
  timezone?: string;
  roles?: string[];
  selected_track_slug?: string | null;
  selected_track_name?: string | null;
  created_at: string;
}

export interface ApiTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface AuthPayload {
  user: ApiUser;
  tokens: ApiTokens;
}

export interface RegisterPayload {
  email: string;
  full_name: string;
  password: string;
  selected_track_slug?: string;
}

export function saveTokens(tokens: ApiTokens): void {
  try {
    window.localStorage.setItem(ACCESS_KEY, tokens.access_token);
    window.localStorage.setItem(REFRESH_KEY, tokens.refresh_token);
  } catch {
    /* storage unavailable: the session still works in memory */
  }
}

export function clearTokens(): void {
  try {
    window.localStorage.removeItem(ACCESS_KEY);
    window.localStorage.removeItem(REFRESH_KEY);
  } catch {
    /* ignore */
  }
}

export function cachedAccessToken(): string | null {
  try {
    return window.localStorage.getItem(ACCESS_KEY);
  } catch {
    return null;
  }
}

/** Exchanges the stored refresh token for a new pair. */
export async function refreshAccessToken(): Promise<boolean> {
  const payload = await refreshRequest();
  return payload !== null;
}

function refreshToken(): string | null {
  try {
    return window.localStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
}

/** Turns the API's error body into one sentence the form can show. */
async function errorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as {
      error?: { message?: string };
      detail?: string | { msg?: string }[];
    };
    if (body.error?.message) return body.error.message;
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail) && body.detail[0]?.msg) return body.detail[0].msg;
  } catch {
    /* not JSON */
  }
  if (response.status === 401) return "That email and password do not match an account.";
  if (response.status === 409) return "An account with that email already exists.";
  if (response.status >= 500) return "The server could not complete that request. Try again.";
  return `The server answered ${response.status}.`;
}

async function call(path: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(apiUrl(path), { ...init, signal: controller.signal });
  } catch {
    throw new Error("Could not reach the DILP server. Check your connection and try again.");
  } finally {
    window.clearTimeout(timer);
  }
}

function postJson(body: unknown): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

async function authResponse(response: Response): Promise<AuthPayload> {
  if (!response.ok) throw new Error(await errorMessage(response));
  return (await response.json()) as AuthPayload;
}

export async function loginRequest(email: string, password: string): Promise<AuthPayload> {
  const response = await call("/api/v1/auth/login", postJson({ email, password }));
  return authResponse(response);
}

export async function registerRequest(payload: RegisterPayload): Promise<AuthPayload> {
  const response = await call("/api/v1/auth/register", postJson(payload));
  return authResponse(response);
}

/** Signs in with the ID token Google Identity Services gives the browser. */
export async function googleLoginRequest(idToken: string): Promise<AuthPayload> {
  const response = await call("/api/v1/auth/google", postJson({ id_token: idToken }));
  return authResponse(response);
}

async function refreshRequest(): Promise<AuthPayload | null> {
  const token = refreshToken();
  if (!token) return null;
  try {
    const response = await call("/api/v1/auth/refresh", postJson({ refresh_token: token }));
    if (!response.ok) return null;
    const payload = (await response.json()) as AuthPayload;
    saveTokens(payload.tokens);
    return payload;
  } catch {
    return null;
  }
}

async function fetchMe(token: string): Promise<Response> {
  return call("/api/v1/users/me", { headers: { Authorization: `Bearer ${token}` } });
}

/** Reads the signed-in account, refreshing the access token once if needed. */
export async function meRequest(): Promise<ApiUser | null> {
  const token = cachedAccessToken();
  if (!token) return null;

  let response = await fetchMe(token);
  if (response.status === 401) {
    const refreshed = await refreshRequest();
    if (!refreshed) return null;
    response = await fetchMe(refreshed.tokens.access_token);
    if (response.ok) return (await response.json()) as ApiUser;
    return refreshed.user;
  }

  if (!response.ok) return null;
  return (await response.json()) as ApiUser;
}

/** Stateless on the server: the client just discards its tokens. */
export async function logoutRequest(): Promise<void> {
  const token = cachedAccessToken();
  try {
    if (token) {
      await call("/api/v1/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ refresh_token: refreshToken() }),
      });
    }
  } catch {
    /* signing out locally still has to succeed */
  } finally {
    clearTokens();
  }
}
