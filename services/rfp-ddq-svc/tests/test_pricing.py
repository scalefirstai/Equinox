from fastapi.testclient import TestClient


def test_list_deals(client: TestClient) -> None:
    resp = client.get("/deals")
    assert resp.status_code == 200
    deals = resp.json()
    assert len(deals) >= 10
    assert all({"id", "account_name", "stage"}.issubset(d.keys()) for d in deals)


def test_list_deals_filtered_by_stage(client: TestClient) -> None:
    resp = client.get("/deals", params={"stage": "won"})
    assert resp.status_code == 200
    assert all(d["stage"] == "won" for d in resp.json())


def test_get_deal(client: TestClient) -> None:
    resp = client.get("/deals/DEAL-1001")
    assert resp.status_code == 200
    deal = resp.json()
    assert deal["id"] == "DEAL-1001"
    assert deal["account_name"] == "Acme Pension Trust"


def test_get_deal_404(client: TestClient) -> None:
    resp = client.get("/deals/DOES-NOT-EXIST")
    assert resp.status_code == 404


def test_comparables_for_pension_fund(client: TestClient) -> None:
    resp = client.get("/comparables/DEAL-1001")
    assert resp.status_code == 200
    comps = resp.json()
    assert len(comps) >= 1
    # DEAL-1001 is a PensionFund; top comparables should include other PensionFunds.
    types = [c["deal"]["prospect_type"] for c in comps[:3]]
    assert "PensionFund" in types
    # Similarities sorted desc.
    sims = [c["similarity"] for c in comps]
    assert sims == sorted(sims, reverse=True)


def test_comparables_404_for_unknown_deal(client: TestClient) -> None:
    resp = client.get("/comparables/DOES-NOT-EXIST")
    assert resp.status_code == 404


def test_unit_costs_full_list(client: TestClient) -> None:
    resp = client.get("/unit-costs")
    assert resp.status_code == 200
    rows = resp.json()
    assert len(rows) >= 12
    required = {"service_line", "component", "unit_cost_usd", "is_stale"}
    assert all(required.issubset(r.keys()) for r in rows)


def test_unit_costs_filtered_by_service_line(client: TestClient) -> None:
    resp = client.get("/unit-costs", params={"service_line": "FundAdmin"})
    assert resp.status_code == 200
    rows = resp.json()
    assert all(r["service_line"] == "FundAdmin" for r in rows)


def test_policy_check_runs(client: TestClient) -> None:
    resp = client.post(
        "/price/policy-check",
        json={"deal_id": "DEAL-1011", "proposed_fee_bps": 4.0},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["deal_id"] == "DEAL-1011"
    assert body["proposed_fee_bps"] == 4.0
    assert isinstance(body["notes"], list)


def test_policy_check_404(client: TestClient) -> None:
    resp = client.post(
        "/price/policy-check",
        json={"deal_id": "MISSING", "proposed_fee_bps": 4.0},
    )
    assert resp.status_code == 404
