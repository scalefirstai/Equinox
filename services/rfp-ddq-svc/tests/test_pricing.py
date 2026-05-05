from fastapi.testclient import TestClient

# ---------------------------------------------------------------------------
# Deals
# ---------------------------------------------------------------------------


def test_list_deals(client: TestClient) -> None:
    resp = client.get("/deals")
    assert resp.status_code == 200
    deals = resp.json()
    assert len(deals) == 6
    expected_keys = {"id", "client", "segment", "lead", "deal_type", "status",
                     "aum_usd_m", "ftes", "products", "activities"}
    assert all(expected_keys.issubset(d.keys()) for d in deals)


def test_list_deals_filtered_by_status(client: TestClient) -> None:
    resp = client.get("/deals", params={"status": "Pricing Issued"})
    assert resp.status_code == 200
    deals = resp.json()
    assert len(deals) == 4
    assert all(d["status"] == "Pricing Issued" for d in deals)


def test_get_deal(client: TestClient) -> None:
    resp = client.get("/deals/2026S-080892")
    assert resp.status_code == 200
    deal = resp.json()
    assert deal["id"] == "2026S-080892"
    assert deal["client"] == "Northwind Capital"
    assert deal["segment"] == "Alts"
    assert deal["aum_usd_m"] == 4200
    assert deal["activities"] == 142


def test_get_deal_404(client: TestClient) -> None:
    resp = client.get("/deals/DOES-NOT-EXIST")
    assert resp.status_code == 404


# ---------------------------------------------------------------------------
# Fee lines
# ---------------------------------------------------------------------------


def test_fee_lines_for_canonical_deal(client: TestClient) -> None:
    resp = client.get("/fee-lines/2026S-080892")
    assert resp.status_code == 200
    lines = resp.json()
    assert len(lines) == 18  # canonical deal has all 18 lines
    expected_keys = {"id", "deal_id", "line_seq", "product", "category", "activity",
                     "fee_type", "rate_type", "floor_rate", "std_rate", "proposed_rate",
                     "volume", "fees_usd_k", "rev_share_pct"}
    assert all(expected_keys.issubset(line.keys()) for line in lines)
    # Order by line_seq
    assert [line["line_seq"] for line in lines] == list(range(1, 19))
    # Rev share sums to ~100
    total_rev = sum(line["rev_share_pct"] for line in lines)
    assert 99.5 < total_rev < 100.5


def test_fee_lines_subset_for_smaller_deal(client: TestClient) -> None:
    resp = client.get("/fee-lines/2026S-080610")  # Halberd, 6 lines
    assert resp.status_code == 200
    assert len(resp.json()) == 6


def test_fee_lines_404_for_unknown_deal(client: TestClient) -> None:
    resp = client.get("/fee-lines/UNKNOWN")
    assert resp.status_code == 404


def test_fee_lines_first_line_matches_prototype(client: TestClient) -> None:
    """Daily NAV Calculation, the canonical first fee line."""
    resp = client.get("/fee-lines/2026S-080892")
    line = resp.json()[0]
    assert line["product"] == "Fund Accounting"
    assert line["activity"] == "Daily NAV Calculation"
    assert line["fee_type"] == "Mandatory"
    assert line["rate_type"] == "bps"
    assert line["proposed_rate"] == 1.1
    assert line["volume"] == 4200
    assert line["fees_usd_k"] == 462


# ---------------------------------------------------------------------------
# Complexity
# ---------------------------------------------------------------------------


def test_complexity_returns_six_dimensions_plus_composite(client: TestClient) -> None:
    resp = client.get("/complexity/2026S-080892")
    assert resp.status_code == 200
    c = resp.json()
    expected_keys = {"deal_id", "instrument", "valuation", "regulatory", "operational",
                     "data_interface", "change_velocity", "composite"}
    assert expected_keys.issubset(c.keys())
    # Prototype values for canonical deal
    assert c["instrument"] == 78
    assert c["regulatory"] == 82
    # Composite = round(avg(78,65,82,71,58,44)) = round(66.33) = 66
    assert c["composite"] == 66


def test_complexity_404(client: TestClient) -> None:
    resp = client.get("/complexity/UNKNOWN")
    assert resp.status_code == 404


# ---------------------------------------------------------------------------
# Reference deals
# ---------------------------------------------------------------------------


def test_reference_deals_list(client: TestClient) -> None:
    resp = client.get("/reference-deals")
    assert resp.status_code == 200
    refs = resp.json()
    assert len(refs) == 5
    # Sorted desc by similarity
    sims = [r["similarity"] for r in refs]
    assert sims == sorted(sims, reverse=True)
    # Mix of won / lost
    assert any(r["won"] for r in refs)
    assert any(not r["won"] for r in refs)


# ---------------------------------------------------------------------------
# Unit costs (Cost-to-Serve)
# ---------------------------------------------------------------------------


def test_unit_costs_full_list(client: TestClient) -> None:
    resp = client.get("/unit-costs")
    assert resp.status_code == 200
    rows = resp.json()
    assert len(rows) == 15
    required = {"service_line", "component", "unit_cost_usd", "is_stale"}
    assert all(required.issubset(r.keys()) for r in rows)


def test_unit_costs_filtered_by_service_line(client: TestClient) -> None:
    resp = client.get("/unit-costs", params={"service_line": "FundAdmin"})
    assert resp.status_code == 200
    rows = resp.json()
    assert all(r["service_line"] == "FundAdmin" for r in rows)
