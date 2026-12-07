/**
 * Base URL for backend API calls.
 *
 * In development the Vite dev server proxies `/api` to the local backend, so
 * an empty base keeps requests same-origin. In production (split hosting)
 * set `VITE_API_BASE_URL` at build time to the backend origin, e.g.
 * `https://dilp-api.onrender.com`.
 */
export const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}