/**
 * Base URL for backend API calls.
 *
 * In development the Vite dev server proxies `/api` to the local backend, so an
 * empty base keeps requests same-origin. In production the app is static and
 * hosted apart from the API (for example on Vercel), so the base must be the
 * API origin, e.g. `https://dilp-api.onrender.com`.
 *
 * That value is normally baked in at build time from `VITE_API_BASE_URL`. If it
 * was not set, calling the app's own host would hit the static site, which has
 * no API routes, so on a real host we fall back to the API service name from
 * render.yaml instead of failing every request.
 */

const API_FALLBACK = "https://dilp-api.onrender.com";

const configured = (import.meta.env.VITE_API_BASE_URL ?? "").trim().replace(/\/+$/, "");

function isLocalHost(host: string): boolean {
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
}

function resolveBase(): string {
  if (configured) return configured;
  if (typeof window === "undefined") return "";
  return isLocalHost(window.location.hostname) ? "" : API_FALLBACK;
}

export const API_BASE = resolveBase();

export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}
