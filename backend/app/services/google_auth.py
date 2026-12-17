"""Google ID token checks for sign-in.

Google Identity Services hands the browser a signed ID token. The server asks
Google's tokeninfo endpoint to verify it, then checks that it was issued for
this app and that the address is confirmed.
"""

from __future__ import annotations

import json
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

from app.core.config import settings
from app.core.errors import UnauthorizedError, ValidationFailedError

_TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo"
_ISSUERS = {"accounts.google.com", "https://accounts.google.com"}


def verify_google_id_token(id_token: str) -> dict[str, Any]:
    """Return the token claims, or raise when the token is not valid for us."""
    if not settings.google_enabled:
        raise ValidationFailedError(
            "Google sign-in is not set up on this server.", code="google_not_configured"
        )

    query = urllib.parse.urlencode({"id_token": id_token.strip()})
    try:
        with urllib.request.urlopen(f"{_TOKENINFO_URL}?{query}", timeout=10) as response:
            claims = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise UnauthorizedError("Google sign-in could not be verified.", code="google_token_invalid") from exc
    except (urllib.error.URLError, TimeoutError, ValueError) as exc:
        raise UnauthorizedError(
            "Could not reach Google to verify sign-in. Try again.", code="google_unreachable"
        ) from exc

    if claims.get("aud") != settings.google_client_id.strip():
        raise UnauthorizedError("Google sign-in could not be verified.", code="google_token_invalid")
    if claims.get("iss") not in _ISSUERS:
        raise UnauthorizedError("Google sign-in could not be verified.", code="google_token_invalid")
    if str(claims.get("email_verified", "")).lower() != "true":
        raise UnauthorizedError("That Google address is not verified.", code="google_email_unverified")
    if not claims.get("sub") or not claims.get("email"):
        raise UnauthorizedError("Google sign-in could not be verified.", code="google_token_invalid")
    return claims
