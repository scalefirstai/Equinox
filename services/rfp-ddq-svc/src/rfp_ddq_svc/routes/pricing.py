"""Deal Workbench + Cost-to-Serve endpoints. Per spec v3 §5/§6/§8 + §11 row 13."""

from __future__ import annotations

from datetime import date

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ..db import DbDep

router = APIRouter(tags=["pricing"])


# ---------------------------------------------------------------------------
# Deals
# ---------------------------------------------------------------------------


class Deal(BaseModel):
    id: str
    client: str
    segment: str          # Alts | AO | BBDI | IM
    lead: str
    deal_type: str        # New Business | Additional Business
    status: str           # Pricing Issued | In Progress | ...
    aum_usd_m: float
    ftes: int
    products: int
    activities: int


def _row_to_deal(row: tuple) -> Deal:
    return Deal(
        id=row[0],
        client=row[1],
        segment=row[2],
        lead=row[3],
        deal_type=row[4],
        status=row[5],
        aum_usd_m=float(row[6]),
        ftes=int(row[7]),
        products=int(row[8]),
        activities=int(row[9]),
    )


@router.get("/deals", response_model=list[Deal])
async def list_deals(conn: DbDep, status: str | None = None) -> list[Deal]:
    if status:
        rows = conn.execute(
            """
            SELECT id, client, segment, lead, deal_type, status,
                   aum_usd_m, ftes, products, activities
            FROM deals WHERE status = ? ORDER BY id
            """,
            [status],
        ).fetchall()
    else:
        rows = conn.execute(
            """
            SELECT id, client, segment, lead, deal_type, status,
                   aum_usd_m, ftes, products, activities
            FROM deals ORDER BY id
            """
        ).fetchall()
    return [_row_to_deal(r) for r in rows]


@router.get("/deals/{deal_id}", response_model=Deal)
async def get_deal(deal_id: str, conn: DbDep) -> Deal:
    row = conn.execute(
        """
        SELECT id, client, segment, lead, deal_type, status,
                   aum_usd_m, ftes, products, activities
        FROM deals WHERE id = ?
        """,
        [deal_id],
    ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail=f"Deal not found: {deal_id}")
    return _row_to_deal(row)


# ---------------------------------------------------------------------------
# Fee lines (per deal)
# ---------------------------------------------------------------------------


class FeeLine(BaseModel):
    id: int
    deal_id: str
    line_seq: int
    product: str
    category: str
    activity: str
    fee_type: str       # Mandatory | Voluntary | Pass Through
    rate_type: str      # bps | USD | EUR
    floor_rate: float
    std_rate: float
    proposed_rate: float
    volume: float
    fees_usd_k: float           # annualized fee revenue in $thousands
    rev_share_pct: float        # share of this deal's total fees, computed via window function


@router.get("/fee-lines/{deal_id}", response_model=list[FeeLine])
async def list_fee_lines(deal_id: str, conn: DbDep) -> list[FeeLine]:
    """Fee lines for a deal, with rev_share_pct computed across the deal's total."""
    # 404 if the deal itself doesn't exist (cleaner than returning [] silently).
    deal_exists = conn.execute("SELECT 1 FROM deals WHERE id = ?", [deal_id]).fetchone()
    if deal_exists is None:
        raise HTTPException(status_code=404, detail=f"Deal not found: {deal_id}")

    rows = conn.execute(
        """
        SELECT id, deal_id, line_seq, product, category, activity, fee_type, rate_type,
               floor_rate, std_rate, proposed_rate, volume, fees_usd_k,
               100.0 * fees_usd_k / NULLIF(SUM(fees_usd_k) OVER (PARTITION BY deal_id), 0)
                 AS rev_share_pct
        FROM fee_lines
        WHERE deal_id = ?
        ORDER BY line_seq
        """,
        [deal_id],
    ).fetchall()
    return [
        FeeLine(
            id=int(r[0]),
            deal_id=r[1],
            line_seq=int(r[2]),
            product=r[3],
            category=r[4],
            activity=r[5],
            fee_type=r[6],
            rate_type=r[7],
            floor_rate=float(r[8]),
            std_rate=float(r[9]),
            proposed_rate=float(r[10]),
            volume=float(r[11]),
            fees_usd_k=float(r[12]),
            rev_share_pct=float(r[13]) if r[13] is not None else 0.0,
        )
        for r in rows
    ]


# ---------------------------------------------------------------------------
# Complexity decomposition (per deal)
# ---------------------------------------------------------------------------


class Complexity(BaseModel):
    deal_id: str
    instrument: int
    valuation: int
    regulatory: int
    operational: int
    data_interface: int
    change_velocity: int
    composite: int      # rounded average of the six sub-scores


@router.get("/complexity/{deal_id}", response_model=Complexity)
async def get_complexity(deal_id: str, conn: DbDep) -> Complexity:
    row = conn.execute(
        """
        SELECT deal_id, instrument, valuation, regulatory, operational,
               data_interface, change_velocity
        FROM complexity_subscores WHERE deal_id = ?
        """,
        [deal_id],
    ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail=f"Complexity scores not found for: {deal_id}")
    sub = [int(row[i]) for i in range(1, 7)]
    return Complexity(
        deal_id=row[0],
        instrument=sub[0],
        valuation=sub[1],
        regulatory=sub[2],
        operational=sub[3],
        data_interface=sub[4],
        change_velocity=sub[5],
        composite=round(sum(sub) / 6),
    )


# ---------------------------------------------------------------------------
# Reference deals (global pool)
# ---------------------------------------------------------------------------


class ReferenceDeal(BaseModel):
    id: str
    client: str
    similarity: float
    won: bool
    final_bps: float
    complexity: int
    ftes: int


@router.get("/reference-deals", response_model=list[ReferenceDeal])
async def list_reference_deals(conn: DbDep) -> list[ReferenceDeal]:
    """Top-K nearest reference deals. For walking skeleton this returns the static pool;
    production will rank by similarity to the currently-selected deal (spec §8 Phase 2).
    """
    rows = conn.execute(
        """
        SELECT id, client, similarity, won, final_bps, complexity, ftes
        FROM reference_deals
        ORDER BY similarity DESC
        """
    ).fetchall()
    return [
        ReferenceDeal(
            id=r[0],
            client=r[1],
            similarity=float(r[2]),
            won=bool(r[3]),
            final_bps=float(r[4]),
            complexity=int(r[5]),
            ftes=int(r[6]),
        )
        for r in rows
    ]


# ---------------------------------------------------------------------------
# Unit costs (Cost-to-Serve Studio — unchanged from prior shape)
# ---------------------------------------------------------------------------


class UnitCost(BaseModel):
    id: int
    service_line: str
    component: str
    unit_cost_usd: float
    unit_basis: str
    last_reviewed: date
    owner: str
    is_stale: bool      # not reviewed in last 6 months


@router.get("/unit-costs", response_model=list[UnitCost])
async def list_unit_costs(conn: DbDep, service_line: str | None = None) -> list[UnitCost]:
    if service_line:
        rows = conn.execute(
            """
            SELECT id, service_line, component, unit_cost_usd, unit_basis, last_reviewed, owner,
                   (last_reviewed < (CURRENT_DATE - INTERVAL 6 MONTH)) AS is_stale
            FROM unit_costs WHERE service_line = ? ORDER BY id
            """,
            [service_line],
        ).fetchall()
    else:
        rows = conn.execute(
            """
            SELECT id, service_line, component, unit_cost_usd, unit_basis, last_reviewed, owner,
                   (last_reviewed < (CURRENT_DATE - INTERVAL 6 MONTH)) AS is_stale
            FROM unit_costs ORDER BY service_line, id
            """
        ).fetchall()
    return [
        UnitCost(
            id=int(r[0]),
            service_line=r[1],
            component=r[2],
            unit_cost_usd=float(r[3]),
            unit_basis=r[4],
            last_reviewed=r[5],
            owner=r[6],
            is_stale=bool(r[7]),
        )
        for r in rows
    ]
