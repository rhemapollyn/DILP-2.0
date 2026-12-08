"""Check a running DILP deployment end to end.

Usage:
    python scripts/verify_deploy.py https://your-backend.onrender.com
    python scripts/verify_deploy.py https://your-backend.onrender.com \\
        --frontend https://your-frontend.onrender.com

Optional:
    --email / --password   account used for the sign-in check

Checks performed:
    1. GET /                 -> backend answers (JSON index, or the app when
                                the backend also serves the built frontend)
    2. GET /docs             -> Swagger UI is available
    3. GET /api/v1/health    -> status ok and database ok  (proves the DB works)
    4. GET /api/v1/tracks    -> seeded curriculum is present
    5. POST /api/v1/auth/login -> demo account signs in and returns a token
    6. --frontend only:  GET / and GET /login on the static site return HTML

Exit code 0 means every check passed. Anything else means at least one failed.
Only the standard library is used, so it runs anywhere Python does.
"""

from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.request

TIMEOUT = 90  # a sleeping free-tier instance can take ~50s to wake


class Result:
    def __init__(self) -> None:
        self.failures = 0

    def check(self, ok: bool, label: str, detail: str = "") -> bool:
        mark = "PASS" if ok else "FAIL"
        line = f"[{mark}] {label}"
        if detail:
            line += f" - {detail}"
        print(line)
        if not ok:
            self.failures += 1
        return ok


def _lower(headers) -> dict[str, str]:
    """Header names are matched case-insensitively (servers vary)."""
    return {str(k).lower(): str(v) for k, v in (headers or {}).items()}


def request(base: str, path: str, *, method: str = "GET", body: dict | None = None):
    """Return (status, headers, text) without raising on HTTP errors."""
    url = base.rstrip("/") + path
    data = None
    headers = {"Accept": "application/json"}
    if body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
            return resp.status, _lower(resp.headers), resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as exc:
        return exc.code, _lower(exc.headers), exc.read().decode("utf-8", "replace")
    except urllib.error.URLError as exc:
        return 0, {}, str(exc.reason)


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify a DILP deployment.")
    parser.add_argument("base_url", help="backend URL")
    parser.add_argument("--frontend", default="", help="static site URL (optional)")
    parser.add_argument("--email", default="admin@dilp.local")
    parser.add_argument("--password", default="DilpDemo123!")
    args = parser.parse_args()

    base = args.base_url.rstrip("/")
    result = Result()
    print(f"Verifying {base}\n")

    # 1. The backend answers at the root. With two services this is the JSON
    #    API index; when one service also serves the build it is the app.
    status, headers, text = request(base, "/")
    content_type = headers.get("content-type", "")
    serves_app = "text/html" in content_type and ("<div id=\"root\"" in text or "<div id='root'" in text)
    api_index = "application/json" in content_type and '"docs"' in text
    result.check(
        status == 200 and (serves_app or api_index),
        "Backend answers at /",
        f"status={status or 'no connection'} content-type={content_type or 'none'} "
        f"({'app' if serves_app else 'api index' if api_index else 'unexpected'})",
    )
    if status == 0:
        print("       The host did not answer. Check the deploy is Live and the URL is right.")
    elif status == 200 and not serves_app and not api_index:
        print(f"       First 200 characters of the response: {text[:200]!r}")

    # 2. Swagger works.
    status, headers, text = request(base, "/docs")
    result.check(
        status == 200 and "text/html" in headers.get("content-type", ""),
        "GET /docs serves the API documentation",
        f"status={status or 'no connection'}",
    )

    # 4. Health: this is the Supabase check.
    status, _, text = request(base, "/api/v1/health")
    health = {}
    try:
        health = json.loads(text)
    except json.JSONDecodeError:
        pass
    db_ok = health.get("database") == "ok"
    result.check(
        status == 200 and health.get("status") == "ok" and db_ok,
        "Health reports the database is reachable",
        f"status={status or 'no connection'} database={health.get('database', 'unknown')}",
    )
    if status == 200 and not db_ok:
        print("       The app is running but cannot reach Postgres.")
        print("       Check DATABASE_URL: use the database's internal URL on Render,")
        print("       and URL-encode any special characters in the password.")

    # 5. Seeded curriculum.
    status, _, text = request(base, "/api/v1/tracks")
    try:
        tracks = json.loads(text)
    except json.JSONDecodeError:
        tracks = []
    track_list = tracks if isinstance(tracks, list) else []
    result.check(
        status == 200 and len(track_list) > 0,
        "Seeded learning tracks are present",
        f"status={status or 'no connection'} tracks={len(track_list)}",
    )
    if status == 200 and not track_list:
        print("       Migrations ran but the seed did not. Check the deploy log for")
        print("       the 'python -m app.db.seed' step.")

    # 6. Login with a demo account (proves writes/reads against the real database).
    status, _, text = request(
        base,
        "/api/v1/auth/login",
        method="POST",
        body={"email": args.email, "password": args.password},
    )
    token = ""
    try:
        payload = json.loads(text)
        token = (payload.get("tokens") or {}).get("access_token", "")
    except json.JSONDecodeError:
        pass
    result.check(
        status == 200 and bool(token),
        f"Demo account signs in ({args.email})",
        f"status={status or 'no connection'}",
    )
    if status not in (0, 200):
        print(f"       Response: {text[:200]!r}")

    # 6. The static site, when one is named.
    if args.frontend:
        site = args.frontend.rstrip("/")
        for path, label in (("/", "Frontend serves the app"), ("/login", "Frontend /login works (rewrite rule)")):
            status, headers, text = request(site, path)
            content_type = headers.get("content-type", "")
            is_html = "text/html" in content_type and ("<div id=\"root\"" in text or "<div id='root'" in text)
            result.check(
                status == 200 and is_html,
                label,
                f"status={status or 'no connection'} content-type={content_type or 'none'}",
            )
        if result.failures:
            print("       A missing /login means the /* -> /index.html rewrite is not configured.")

    print()
    if result.failures:
        print(f"{result.failures} check(s) failed.")
        return 1
    print(f"All checks passed. Open {args.frontend or base} in a browser and sign in.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
