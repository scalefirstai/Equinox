"""Test fixtures — every test gets a fresh in-memory DuckDB."""

import os

import pytest

# Force in-memory DB BEFORE the rfp_ddq_svc.config Settings instance is built.
os.environ["RFP_DDQ_DUCKDB_PATH"] = ":memory:"

from fastapi.testclient import TestClient

from rfp_ddq_svc import db as db_module
from rfp_ddq_svc.main import app


@pytest.fixture(autouse=True)
def reset_db() -> None:
    db_module.reset_for_tests()


@pytest.fixture
def client() -> TestClient:
    return TestClient(app)
