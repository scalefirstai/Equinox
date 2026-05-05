"""DuckDB connection and idempotent seed bootstrap.

The seed.sql ships realistic fake data for the walking skeleton. It is
designed to be run on every startup — `CREATE TABLE IF NOT EXISTS` and
`ON CONFLICT DO NOTHING` keep it idempotent.
"""

from __future__ import annotations

import threading
from pathlib import Path
from typing import Annotated

import duckdb
import structlog
from fastapi import Depends

from .config import settings

logger = structlog.get_logger(service=settings.service_name)

_DB_LOCK = threading.Lock()
_DB: duckdb.DuckDBPyConnection | None = None


def _seed_path() -> Path:
    return Path(__file__).resolve().parent.parent.parent / "data" / "seed.sql"


def _bootstrap(conn: duckdb.DuckDBPyConnection) -> None:
    sql = _seed_path().read_text()
    conn.execute(sql)


def get_db() -> duckdb.DuckDBPyConnection:
    """FastAPI dependency. Returns a process-wide DuckDB connection.

    Single global is acceptable for the walking skeleton — DuckDB cursors are
    safe for concurrent reads inside a single process. A production split
    will adopt a per-request connection or pool.
    """
    global _DB
    if _DB is None:
        with _DB_LOCK:
            if _DB is None:
                path = settings.duckdb_path
                if path != ":memory:":
                    Path(path).parent.mkdir(parents=True, exist_ok=True)
                _DB = duckdb.connect(path)
                _bootstrap(_DB)
                logger.info("duckdb_initialized", path=path)
    return _DB


def reset_for_tests() -> None:
    """Drop the global connection so the next get_db() rebuilds against a fresh path."""
    global _DB
    with _DB_LOCK:
        if _DB is not None:
            _DB.close()
        _DB = None


DbDep = Annotated[duckdb.DuckDBPyConnection, Depends(get_db)]
"""FastAPI dependency type alias — `def handler(conn: DbDep): ...`"""
