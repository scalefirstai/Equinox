"""Liveness + readiness endpoints."""

from fastapi import APIRouter
from pydantic import BaseModel

from . import __version__
from .config import settings
from .db import DbDep

router = APIRouter(tags=["health"])


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    db: str  # ok | error: <msg>


@router.get("/healthz", response_model=HealthResponse)
async def healthz() -> HealthResponse:
    return HealthResponse(
        status="ok", service=settings.service_name, version=__version__, db="not-checked"
    )


@router.get("/readyz", response_model=HealthResponse)
async def readyz(conn: DbDep) -> HealthResponse:
    try:
        result = conn.execute("SELECT COUNT(*) FROM ddq_chunks").fetchone()
        chunk_count = result[0] if result else 0
        db_status = f"ok ({chunk_count} chunks)"
    except Exception as exc:
        db_status = f"error: {exc}"
    return HealthResponse(
        status="ok", service=settings.service_name, version=__version__, db=db_status
    )
