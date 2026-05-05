"""FastAPI application entrypoint for rfp-ddq-svc."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import structlog
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import __version__
from .config import settings
from .db import get_db
from .health import router as health_router
from .routes.ddq import router as ddq_router
from .routes.pricing import router as pricing_router

logger = structlog.get_logger(service=settings.service_name)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    logger.info("startup", version=__version__, db=settings.duckdb_path)
    get_db()  # eager init + seed
    yield
    logger.info("shutdown")


app = FastAPI(
    title="rfp-ddq-svc",
    version=__version__,
    description=(
        "Equinox combined RFP DDQ + initial-quote pricing service. "
        "Walking-skeleton stage per spec v3 §11 row 9."
    ),
    lifespan=lifespan,
)

# Permissive CORS for local dev (Vite proxy fronts this in normal use).
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(ddq_router)
app.include_router(pricing_router)
