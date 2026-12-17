/**
 * Small authenticated fetch helper shared by every API call.
 *
 * Adds the bearer token, retries once after refreshing an expired access
 * token, and turns non-2xx answers into an Error carrying the API's message.
 */

import { apiUrl } from "./apiBase";
import { cachedAccessToken, refreshAccessToken } from "./authApi";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const TIMEOUT_MS = 45_000;

async function send(path: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(apiUrl(path), { ...init, signal: controller.signal });
  } catch {
    throw new ApiError("Could not reach the DILP server. Check your connection and try again.", 0);
  } finally {
    window.clearTimeout(timer);
  }
}

async function messageFor(response: Response): Promise<string> {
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
  if (response.status === 401) return "Please sign in again.";
  if (response.status === 403) return "You do not have access to that.";
  if (response.status === 404) return "That item no longer exists.";
  if (response.status >= 500) return "The server could not complete that request.";
  return `The server answered ${response.status}.`;
}

function withAuth(token: string | null, init: RequestInit): RequestInit {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return { ...init, headers };
}

/** Reads a JSON resource, refreshing the token once if it has expired. */
export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  let token = cachedAccessToken();
  let response = await send(path, withAuth(token, init));

  if (response.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      token = cachedAccessToken();
      response = await send(path, withAuth(token, init));
    }
  }

  if (!response.ok) throw new ApiError(await messageFor(response), response.status);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function apiGet<T>(path: string): Promise<T> {
  return apiRequest<T>(path, { method: "GET" });
}

export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method: "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function apiPut<T>(path: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, {
    method: "PUT",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
