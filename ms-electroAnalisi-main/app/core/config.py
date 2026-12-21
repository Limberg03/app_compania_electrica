from dataclasses import dataclass
from functools import lru_cache
import os
from pathlib import Path

from dotenv import load_dotenv


def _as_bool(value: str | None, default: bool) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class Settings:
    service_api_key: str | None
    enforce_service_api_key: bool
    rate_limit_enabled: bool
    rate_limit_requests_per_window: int
    rate_limit_window_seconds: int
    log_level: str
    gemini_api_key: str | None
    gemini_model: str


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    project_root = Path(__file__).resolve().parents[2]
    load_dotenv(project_root / ".env")

    return Settings(
        gemini_api_key=os.getenv("GEMINI_API_KEY"),
        gemini_model=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"),
        service_api_key=os.getenv("SERVICE_API_KEY"),
        enforce_service_api_key=_as_bool(os.getenv("ENFORCE_SERVICE_API_KEY"), False),
        rate_limit_enabled=_as_bool(os.getenv("RATE_LIMIT_ENABLED"), True),
        rate_limit_requests_per_window=int(os.getenv("RATE_LIMIT_REQUESTS_PER_WINDOW", "60")),
        rate_limit_window_seconds=int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", "60")),
        log_level=os.getenv("LOG_LEVEL", "INFO").upper(),
    )