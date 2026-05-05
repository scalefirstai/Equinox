"""Initial-quote pricing endpoints. Per spec v3 §8 (Phase 1 — comparables + cost-floor)."""

from __future__ import annotations

from datetime import date

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from ..db import DbDep

router = APIRouter(tags=["pricing"])


class Deal(BaseModel):
    id: str
    account_name: str
    prospect_type: str
    service_lines: list[str]
    aum_usd_m: float | None
    stage: str
    quoted_fee_bps: float | None
    close_date: date | None
    competitor: str | None
    loss_reason: str | None


class Comparable(BaseModel):
    deal: Deal
    similarity: float


def _row_to_deal(row: tuple) -> Deal:
    return Deal(
        id=row[0],
        account_name=row[1],
        prospect_type=row[2],
        service_lines=[s for s in str(row[3]).split(",") if s],
        aum_usd_m=float(row[4]) if row[4] is not None else None,
        stage=row[5],
        quoted_fee_bps=float(row[6]) if row[6] is not None else None,
        close_date=row[7],
        competitor=row[8],
        loss_reason=row[9],
    )


@router.get("/deals/{deal_id}", response_model=Deal)
async def get_deal(deal_id: str, conn: DbDep) -> Deal:
    row = conn.execute(
        """
        SELECT id, account_name, prospect_type, service_lines, aum_usd_m, stage,
               quoted_fee_bps, close_date, competitor, loss_reason
        FROM deals WHERE id = ?
        """,
        [deal_id],
    ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail=f"Deal not found: {deal_id}")
    return _row_to_deal(row)


@router.get("/deals", response_model=list[Deal])
async def list_deals(conn: DbDep, stage: str | None = None) -> list[Deal]:
    if stage:
        rows = conn.execute(
            """
            SELECT id, account_name, prospect_type, service_lines, aum_usd_m, stage,
                   quoted_fee_bps, close_date, competitor, loss_reason
            FROM deals WHERE stage = ? ORDER BY close_date DESC NULLS LAST
            """,
            [stage],
        ).fetchall()
    else:
        rows = conn.execute(
            """
            SELECT id, account_name, prospect_type, service_lines, aum_usd_m, stage,
                   quoted_fee_bps, close_date, competitor, loss_reason
            FROM deals ORDER BY close_date DESC NULLS LAST
            """
        ).fetchall()
    return [_row_to_deal(r) for r in rows]


@router.get("/comparables/{deal_id}", response_model=list[Comparable])
async def comparables(deal_id: str, conn: DbDep, top_k: int = 5) -> list[Comparable]:
    """Walking-skeleton comparables: same prospect_type + overlapping service_lines + AUM proximity.

    Production target (spec v3 §8): deal-classification clustering on the full
    SF feature set. Replace when SF data + classification model are in place.
    """
    base = conn.execute(
        "SELECT prospect_type, service_lines, aum_usd_m FROM deals WHERE id = ?",
        [deal_id],
    ).fetchone()
    if base is None:
        raise HTTPException(status_code=404, detail=f"Deal not found: {deal_id}")

    base_type, base_lines_str, base_aum = base
    base_aum_f: float | None = float(base_aum) if base_aum is not None else None
    base_lines = {s for s in str(base_lines_str).split(",") if s}

    rows = conn.execute(
        """
        SELECT id, account_name, prospect_type, service_lines, aum_usd_m, stage,
               quoted_fee_bps, close_date, competitor, loss_reason
        FROM deals WHERE id != ? AND stage IN ('won', 'lost')
        """,
        [deal_id],
    ).fetchall()

    scored: list[Comparable] = []
    for row in rows:
        d = _row_to_deal(row)
        type_score = 1.0 if d.prospect_type == base_type else 0.0
        overlap = len(base_lines.intersection(set(d.service_lines)))
        union = len(base_lines.union(set(d.service_lines))) or 1
        line_score = overlap / union  # Jaccard
        if base_aum_f and d.aum_usd_m:
            ratio = min(base_aum_f, d.aum_usd_m) / max(base_aum_f, d.aum_usd_m)
            aum_score = ratio
        else:
            aum_score = 0.0
        similarity = 0.4 * type_score + 0.4 * line_score + 0.2 * aum_score
        if similarity > 0:
            scored.append(Comparable(deal=d, similarity=round(similarity, 3)))

    scored.sort(key=lambda c: c.similarity, reverse=True)
    return scored[:top_k]


class UnitCost(BaseModel):
    id: int
    service_line: str
    component: str
    unit_cost_usd: float
    unit_basis: str
    last_reviewed: date
    owner: str
    is_stale: bool  # not reviewed in last 6 months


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
            id=r[0],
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


class PolicyCheckRequest(BaseModel):
    deal_id: str
    proposed_fee_bps: float = Field(description="RM-proposed fee in basis points on AUM.")


class PolicyCheckResponse(BaseModel):
    deal_id: str
    proposed_fee_bps: float
    floor_fee_bps: float | None
    above_floor: bool | None
    discount_vs_average_won_bps: float | None
    notes: list[str]


@router.post("/price/policy-check", response_model=PolicyCheckResponse)
async def price_policy_check(req: PolicyCheckRequest, conn: DbDep) -> PolicyCheckResponse:
    """Walking-skeleton policy check: floor (cost-to-serve sum) + average won-deal fee.

    Real implementation (spec v3 §8 Phase 1): rule engine with discount > X% requires approval,
    below floor requires service-line head approval, above ceiling triggers RM warning.
    """
    deal = conn.execute(
        "SELECT prospect_type, service_lines, aum_usd_m FROM deals WHERE id = ?",
        [req.deal_id],
    ).fetchone()
    if deal is None:
        raise HTTPException(status_code=404, detail=f"Deal not found: {req.deal_id}")
    _, lines_str, aum_m = deal
    service_lines = [s for s in str(lines_str).split(",") if s]

    # Floor estimate: cheapest exemplar unit cost per service line, scaled to bps assuming
    # AUM = aum_usd_m. This is a rough walking-skeleton heuristic, not the production formula.
    floor_bps: float | None = None
    notes: list[str] = []
    if aum_m and service_lines:
        # Sum a placeholder per-service-line unit-cost-per-month, annualize, divide by AUM.
        floor_rows = conn.execute(
            f"""
            SELECT service_line, AVG(unit_cost_usd)
            FROM unit_costs
            WHERE service_line IN ({','.join(['?'] * len(service_lines))})
            GROUP BY service_line
            """,
            service_lines,
        ).fetchall()
        if floor_rows:
            annual_cost_per_account_proxy = sum(float(r[1]) * 12 for r in floor_rows)
            # Treat aum_usd_m as one large account for floor sketching purposes.
            floor_bps = round(
                (annual_cost_per_account_proxy / (float(aum_m) * 1_000_000)) * 10_000, 4
            )
            notes.append(
                f"Floor proxy from unit_costs across {len(floor_rows)} service line(s); "
                "production formula will be deal-shaped."
            )
        else:
            notes.append("No unit-cost data for the requested service lines.")

    avg_won = conn.execute(
        """
        SELECT AVG(quoted_fee_bps)
        FROM deals
        WHERE stage = 'won' AND service_lines = ?
        """,
        [lines_str],
    ).fetchone()
    avg_won_bps = float(avg_won[0]) if avg_won and avg_won[0] is not None else None
    discount: float | None = None
    if avg_won_bps is not None:
        discount = round(avg_won_bps - req.proposed_fee_bps, 3)
        direction = "below" if discount > 0 else "above"
        magnitude = abs(discount)
        notes.append(
            f"Proposed fee is {magnitude} bps {direction} average won-deal fee for same bundle."
        )

    above_floor: bool | None = None
    if floor_bps is not None:
        above_floor = req.proposed_fee_bps >= floor_bps
        if not above_floor:
            notes.append("Below floor — requires service-line head approval (per policy).")

    return PolicyCheckResponse(
        deal_id=req.deal_id,
        proposed_fee_bps=req.proposed_fee_bps,
        floor_fee_bps=floor_bps,
        above_floor=above_floor,
        discount_vs_average_won_bps=discount,
        notes=notes,
    )
