from fastapi.testclient import TestClient


def test_retrieve_returns_relevant_chunks(client: TestClient) -> None:
    resp = client.post("/retrieve", json={"question": "What is your platform availability uptime?"})
    assert resp.status_code == 200
    body = resp.json()
    assert len(body["citations"]) >= 1
    assert all("chunk_id" in c for c in body["citations"])
    titles = " ".join(c["title"] for c in body["citations"]).lower()
    assert "availability" in titles or "uptime" in titles


def test_retrieve_filters_by_chunk_type(client: TestClient) -> None:
    resp = client.post(
        "/retrieve",
        json={"question": "data residency cross border", "chunk_types": ["qa_pair"]},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert all(c["chunk_type"] == "qa_pair" for c in body["citations"])


def test_retrieve_top_k(client: TestClient) -> None:
    resp = client.post("/retrieve", json={"question": "audit", "top_k": 2})
    assert resp.status_code == 200
    assert len(resp.json()["citations"]) <= 2


def test_retrieve_empty_when_no_match(client: TestClient) -> None:
    resp = client.post("/retrieve", json={"question": "zzzznonexistentterm"})
    assert resp.status_code == 200
    assert resp.json()["citations"] == []


def test_draft_with_citations_grounds_on_chunks(client: TestClient) -> None:
    resp = client.post(
        "/draft",
        json={"question": "What is your uptime?", "citations": ["QA-UPTIME-01"]},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert "[src:QA-UPTIME-01]" in body["draft"]
    assert any(c["chunk_id"] == "QA-UPTIME-01" for c in body["citations"])


def test_draft_without_citations_warns(client: TestClient) -> None:
    resp = client.post("/draft", json={"question": "Foo?", "citations": []})
    assert resp.status_code == 200
    assert "no citations" in resp.json()["draft"].lower()


def test_consistency_check_returns_no_conflicts(client: TestClient) -> None:
    resp = client.post(
        "/consistency-check",
        json={"draft": "Stub answer.", "fund_id": "fund-001", "sibling_fund_ids": []},
    )
    assert resp.status_code == 200
    assert resp.json()["conflicts"] == []
