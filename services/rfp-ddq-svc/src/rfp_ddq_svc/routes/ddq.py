"""DDQ retrieval + drafting endpoints. Per spec v3 §7."""

from __future__ import annotations

import re
from datetime import datetime

from fastapi import APIRouter
from pydantic import BaseModel, Field

from ..db import DbDep

router = APIRouter(tags=["ddq"])


class RetrieveRequest(BaseModel):
    question: str
    service_line: str | None = Field(
        default=None, description="Optional filter: Custody, FundAdmin, etc."
    )
    chunk_types: list[str] | None = Field(
        default=None,
        description="Optional filter: control, capability, qa_pair, policy, boilerplate.",
    )
    top_k: int = Field(default=5, ge=1, le=20)


class Citation(BaseModel):
    chunk_id: str
    score: float
    source_uri: str
    chunk_type: str
    title: str
    excerpt: str
    approved_at: datetime
    approver: str


class RetrieveResponse(BaseModel):
    citations: list[Citation]
    query_tokens: list[str]


def _tokenize(question: str) -> list[str]:
    return [t for t in re.findall(r"\w+", question.lower()) if len(t) >= 4]


@router.post("/retrieve", response_model=RetrieveResponse)
async def retrieve(req: RetrieveRequest, conn: DbDep) -> RetrieveResponse:
    """Walking-skeleton retrieval: ILIKE-based scoring over ddq_chunks.

    Production target (spec v3 §7): BM25 + dense vector hybrid + cross-encoder
    rerank over OpenSearch. Replace this body when OpenSearch lands.
    """
    tokens = _tokenize(req.question) or [req.question.lower()]

    score_terms = " + ".join(
        ["CASE WHEN lower(content) LIKE ? THEN 2.0 ELSE 0.0 END" for _ in tokens]
        + ["CASE WHEN lower(title) LIKE ? THEN 1.5 ELSE 0.0 END" for _ in tokens]
    )
    where_terms = " OR ".join(
        ["lower(content) LIKE ?" for _ in tokens] + ["lower(title) LIKE ?" for _ in tokens]
    )

    extra_where: list[str] = ["superseded_by IS NULL", f"({where_terms})"]
    extra_params: list[object] = []
    if req.service_line:
        extra_where.append("(service_lines IS NULL OR service_lines LIKE ?)")
        extra_params.append(f"%{req.service_line}%")
    if req.chunk_types:
        placeholders = ",".join(["?"] * len(req.chunk_types))
        extra_where.append(f"chunk_type IN ({placeholders})")
        extra_params.extend(req.chunk_types)

    sql = f"""
        SELECT id, source_uri, chunk_type, title, content, approved_at, approver,
               ({score_terms}) AS score
        FROM ddq_chunks
        WHERE {' AND '.join(extra_where)}
        ORDER BY score DESC, approved_at DESC
        LIMIT ?
    """
    patterns = [f"%{t}%" for t in tokens] * 2  # for score
    where_patterns = [f"%{t}%" for t in tokens] * 2  # for where
    params = [*patterns, *where_patterns, *extra_params, req.top_k]

    rows = conn.execute(sql, params).fetchall()

    citations = [
        Citation(
            chunk_id=r[0],
            source_uri=r[1],
            chunk_type=r[2],
            title=r[3],
            excerpt=(r[4][:280] + "…") if len(r[4]) > 280 else r[4],
            approved_at=r[5],
            approver=r[6],
            score=float(r[7]),
        )
        for r in rows
        if float(r[7]) > 0
    ]

    return RetrieveResponse(citations=citations, query_tokens=tokens)


class DraftRequest(BaseModel):
    question: str
    citations: list[str] = Field(default_factory=list, description="chunk_ids to ground on.")


class CitationRef(BaseModel):
    chunk_id: str


class DraftResponse(BaseModel):
    draft: str
    citations: list[CitationRef]
    notes: str = "stub draft — Phase 1 wires LLM gateway with citation enforcement (spec v3 §7)"


@router.post("/draft", response_model=DraftResponse)
async def draft(req: DraftRequest, conn: DbDep) -> DraftResponse:
    """Walking-skeleton drafting: concatenate excerpts with citation markers.

    Real implementation calls the LLM gateway with the structured prompt
    described in spec v3 §7. The post-processing validator (citation
    grounding + numerical hallucination guard) is the load-bearing piece
    and ships before the LLM is wired up.
    """
    if not req.citations:
        return DraftResponse(
            draft=f"(no citations supplied — call /retrieve first) Question: {req.question}",
            citations=[],
        )

    placeholders = ",".join(["?"] * len(req.citations))
    rows = conn.execute(
        f"SELECT id, title, content FROM ddq_chunks WHERE id IN ({placeholders})",
        req.citations,
    ).fetchall()

    fragments = [f"[src:{r[0]}] {r[2][:200]}" for r in rows]
    body = " ".join(fragments) if fragments else "(no chunks matched the supplied citations)"
    return DraftResponse(
        draft=body, citations=[CitationRef(chunk_id=r[0]) for r in rows]
    )


class ConsistencyRequest(BaseModel):
    draft: str
    fund_id: str | None = None
    sibling_fund_ids: list[str] = Field(default_factory=list)


class Conflict(BaseModel):
    sibling_fund_id: str
    description: str


class ConsistencyResponse(BaseModel):
    conflicts: list[Conflict]
    notes: str = "stub — Phase 1 compares draft against approved sibling-fund answers"


@router.post("/consistency-check", response_model=ConsistencyResponse)
async def consistency_check(_req: ConsistencyRequest) -> ConsistencyResponse:
    return ConsistencyResponse(conflicts=[])
