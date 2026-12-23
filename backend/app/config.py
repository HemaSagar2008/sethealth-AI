from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent

load_dotenv(PROJECT_ROOT / ".env")
load_dotenv(BASE_DIR / ".env")

DEFAULT_SQLITE = f"sqlite:///{(BASE_DIR / 'sethealth.db').as_posix()}"

DATABASE_URL: str = os.getenv("DATABASE_URL", DEFAULT_SQLITE)
JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "sethealth-dev-secret-change-in-production-2026")
JWT_ALGORITHM: str = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "720"))

CORS_ORIGINS: list[str] = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
    ).split(",")
    if origin.strip()
]

# AI Health Assistant configuration (server-side ONLY)
GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "").strip()
_RAW_AI_API_KEY: str = os.getenv("AI_API_KEY", "").strip()
_EXPLICIT_PROVIDER: str = os.getenv("AI_PROVIDER", "").strip().lower()

if _EXPLICIT_PROVIDER in ("gemini", "openai"):
    AI_PROVIDER: str = _EXPLICIT_PROVIDER
elif GEMINI_API_KEY:
    AI_PROVIDER = "gemini"
elif OPENAI_API_KEY:
    AI_PROVIDER = "openai"
else:
    AI_PROVIDER = "gemini"

if AI_PROVIDER == "openai":
    AI_API_KEY: str = _RAW_AI_API_KEY or OPENAI_API_KEY
    AI_MODEL: str = os.getenv("AI_MODEL", "gpt-4o-mini").strip()
else:
    AI_API_KEY = _RAW_AI_API_KEY or GEMINI_API_KEY
    AI_MODEL = os.getenv("AI_MODEL", "gemini-2.5-flash").strip()

# Initial demo admin account (overridable via environment variables)
ADMIN_EMAIL: str = os.getenv("DEFAULT_ADMIN_EMAIL", "admin@sethealth.org")
ADMIN_PASSWORD: str = os.getenv("DEFAULT_ADMIN_PASSWORD", "Admin@SetHealth2026")
ADMIN_NAME: str = os.getenv("DEFAULT_ADMIN_NAME", "SetHealth Admin")

# ML artifact paths
_env_ml_dir = os.getenv("ML_ARTIFACTS_DIR", "").strip()
ML_ARTIFACTS_DIR: Path = Path(_env_ml_dir) if _env_ml_dir else (PROJECT_ROOT / "ml" / "artifacts")
ML_MODEL_PATH: Path = ML_ARTIFACTS_DIR / "diabetes_logreg_calibrated.joblib"
ML_METRICS_PATH: Path = ML_ARTIFACTS_DIR / "metrics.json"
