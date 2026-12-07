"""Vercel serverless entrypoint for the DILP FastAPI backend.

Vercel's Python runtime serves any ASGI application exposed as ``app`` in a
file under ``api/``. We put the backend on ``sys.path`` so its package imports
resolve, then re-export the already-built FastAPI instance.
"""

from __future__ import annotations

import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1] / "backend"
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

# Environment variables come from the Vercel project settings (os.environ);
# pydantic-settings reads them directly, so no .env file is needed here.
from app.main import app  # noqa: E402

__all__ = ["app"]
