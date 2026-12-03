"""Unified environment configuration and path setup for Enterprise AI Operations Hub."""
from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

HUB_BACKEND_DIR = Path(__file__).resolve().parent.parent
HUB_DIR = HUB_BACKEND_DIR.parent
ROOT_DIR = HUB_DIR.parent
HUB_DATA_DIR = HUB_DIR / "data"
HUB_DATA_DIR.mkdir(parents=True, exist_ok=True)

# Load root .env if present (never overrides explicit environment variables)
_root_env = ROOT_DIR / ".env"
if _root_env.is_file():
    load_dotenv(dotenv_path=_root_env, override=False)

# Ensure isolated runtime storage paths are set before agent modules load
DEFAULT_EXPENSE_DB = str(HUB_DATA_DIR / "expenses.db")
DEFAULT_VERIDIAN_DB = str(HUB_DATA_DIR / "veridian_runtime.db")

os.environ.setdefault("EXPENSE_DB_PATH", DEFAULT_EXPENSE_DB)
os.environ.setdefault("VERIDIAN_RUNTIME_DB_PATH", DEFAULT_VERIDIAN_DB)

# Bridge Gemini / LLM key names cleanly without exposing secrets
_gemini_key = os.getenv("GEMINI_API_KEY") or os.getenv("LLM_API_KEY") or ""
if _gemini_key:
    os.environ.setdefault("GEMINI_API_KEY", _gemini_key)
    os.environ.setdefault("LLM_API_KEY", _gemini_key)

BACKEND_HOST = os.getenv("BACKEND_HOST", "127.0.0.1")
BACKEND_PORT = int(os.getenv("BACKEND_PORT", "8000"))
ENVIRONMENT = os.getenv("ENVIRONMENT", "development")

_raw_cors = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,http://127.0.0.1:8000",
)
CORS_ORIGINS = [x.strip() for x in _raw_cors.split(",") if x.strip()]
