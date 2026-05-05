from fastapi.testclient import TestClient


def test_healthz(client: TestClient) -> None:
    resp = client.get("/healthz")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["service"] == "rfp-ddq-svc"


def test_readyz_reports_chunk_count(client: TestClient) -> None:
    resp = client.get("/readyz")
    assert resp.status_code == 200
    body = resp.json()
    # Seed loads 15 chunks; in-memory DB rebuilt every test.
    assert "ok" in body["db"]
    assert "chunks" in body["db"]
