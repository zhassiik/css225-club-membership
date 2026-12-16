"""Entry point for Vercel.

Vercel looks for a FastAPI `app` in this file. The real application lives in backend/app/main.py,
so we add backend/ to the import path and re-export the app from there.
For local development use `make run` instead.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "backend"))

from app.main import app  # noqa: E402  (import after changing sys.path)

__all__ = ["app"]
