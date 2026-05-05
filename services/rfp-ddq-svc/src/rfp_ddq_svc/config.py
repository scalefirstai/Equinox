"""Runtime settings. Override via env vars (RFP_DDQ_*) or .env."""

from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


def _default_db_path() -> str:
    return str(Path(__file__).resolve().parent.parent.parent / "data" / "equinox.duckdb")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="RFP_DDQ_", env_file=".env", extra="ignore")

    service_name: str = "rfp-ddq-svc"
    log_level: str = Field(default="INFO")

    # DuckDB (per spec v3 §11 row 11). ":memory:" used in tests.
    duckdb_path: str = Field(default_factory=_default_db_path)


settings = Settings()
