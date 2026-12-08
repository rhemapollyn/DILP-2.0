/**
 * Base URL for backend API calls.
 *
 * In development the Vite dev server proxies `/api` to the local backend, so an
 * empty base keeps requests same-origin. On Render the frontend and the API are
 * two services, so the base must be the API origin, e.g.
 * `https://dilp-api.onrender.com`.
 *
 * That value is normally baked in at build time from `VITE_API_BASE_URL`. If it
 * was not set, calling the app's own host would hit the static site, which has
 * no API routes, so on Render we fall back to the API service name from
 * render.yaml instead of failing every request.
 */

const API_FALLBACK = "https://dilp-api.onrender.com";

const configured = (import.meta.env.VITE_API_BASE_URL ?? "").trim().replace(/\/+$/, "");

function resolveBase(): string {
  if (configured) return configured;
  if (typeof window === "undefined") return "";
  const host = window.location.hostname;
  return host.endsWith(".onrender.com") && host !== "dilp-api.onrender.com" ? API_FALLBACK : "";
}

export const API_BASE = resolveBase();

export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}
