# Equinox — CONTEXT

> Working context for the **BNY RFP Response & Initial-Quote Pricing Platform**. Spec: [`docs/requirements/BNY_RFP_DDQ_Platform_Spec_v3.md`](./docs/requirements/BNY_RFP_DDQ_Platform_Spec_v3.md) (v3, supersedes v1+v2). v1 archived under `docs/requirements/_archive/`.

## Domain

Per spec v3 §0:

- **Primary capability:** DDQ response — retrieval over historical response corpus + LLM drafting with strict citation enforcement + SME review. Headline goal: 70% reduction in RM time per DDQ.
- **Secondary capability:** initial-quote pricing — Phase 1 = comparables + cost-floor (no model); Phase 2 = optional XGBoost band model contingent on Salesforce data quality.
- **Out of scope:** renewals, ongoing repricing, post-close margin tracking, billing integration.
- **Sources:** Salesforce, SharePoint, legacy DDQ repos only.

## Language and stack

- TypeScript (UI) · Python (FastAPI services + Phase 2 ML) · Java (Spring Boot deal-svc, sf-sync-svc — deferred until post-skeleton)
- UI (per spec v3 §4 + §11 row 10): React 18 + Vite + TanStack + **Material UI v6** + Plotly + AG Grid. Theming via `apps/web/src/theme/` with **Avenir Next** + BNY palette (sourced from bny.com production CSS).
- Storage (walking-skeleton, per §11 row 11): **embedded DuckDB** at `services/rfp-ddq-svc/data/equinox.duckdb`, gitignored, seeded from `data/seed.sql`. Production trio (S3 Iceberg + Postgres + OpenSearch) deferred.

## Domain glossary

- **DDQ** — Due Diligence Questionnaire (sent by prospects/regulators to RFP respondents)
- **RFP** — Request for Proposal (prospect issues an RFP; RM responds with proposal + DDQ answers + pricing)
- **RM** — Relationship Manager (primary platform user)
- **SME** — Subject Matter Expert (InfoSec / BCP / Compliance / Operations — review queue)
- **Service lines** — Custody, Asset Servicing, Fund Admin, Middle Office (the four BNY product areas in scope)
- **Cost-to-serve** — owner-maintained unit-cost build-up; floor for recommended pricing (no billing data → no automated reconciliation)
- **Citation grounding** — every LLM-drafted claim must point to a chunk_id; uncited claims are rejected by the validator

## Surfaces (per v3 §5)

1. **DDQ Author (centerpiece)** — left = questionnaire tree; center = drafting editor with inline citations; right = source viewer. Bulk operations + SME review queue + submission packaging.
2. **Deal Workspace** — RFP intake; Pricing tab shows comparable deals + cost floor + policy guardrails (Phase 1) and recommended price band (Phase 2).
3. **Cost-to-Serve Studio** — service-line owners maintain unit costs; freshness dashboards.
4. **Model Studio** — Phase 2+ only.

## Services (per v3 §6)

Production target:
- **FastAPI:** ddq-svc (centerpiece), pricing-svc, ml-svc (Phase 2), dac-svc
- **Spring Boot:** deal-svc, sf-sync-svc

**Walking-skeleton stage** (per §11 row 9): single combined `services/rfp-ddq-svc/` (FastAPI + DuckDB) subsumes ddq + pricing. Production deployment must split per §6 — trigger conditions documented in §11 row 9.

## Out-of-scope ScaleFirst components

External / given (do not build, do not threat-model): ACE (orchestration tier in v3 §4), the rest of the family (RECON-AI, ContextSubstrate, AgentVault, SecureFlow, ACCEL-DSL, ElectronDSL) is referenced in the broader BNY context but not directly in v3.

## Live opens (cross-reference v3 §11)

- §11 row 1 — DDQ corpus quality (Risk #1)
- §11 row 2 — Salesforce data capture quality (gates Phase 2 ML)
- §11 row 3 — Cost-model drift without billing
- §11 row 4 — LLM gateway (internal vs Anthropic / OpenAI)
- §11 row 5 — Compliance review of LLM-drafted content
- §11 row 6 — RM adoption + UX
- §11 row 7 — Phase 2 viability gate
- §11 row 8 — Power BI parallel run

Decided 2026-05-04: row 9 (combined rfp-ddq-svc), row 10 (MUI v6), row 11 (DuckDB embedded).

## Adoption state

- Walking-skeleton stage: UI shell ✓ (MUI + theme), `services/rfp-ddq-svc/` (FastAPI + DuckDB) being scaffolded.
- AgentNexus plugin install **blocked** (`/plugin install scalefirstai/AgentNexus` → "Marketplace not found", repo lacks `.claude-plugin/marketplace.json`). Workarounds: clone + run `scripts/install-claude-code.sh`, add `marketplace.json` upstream, or submit to https://claude.ai/settings/plugins/submit. Deferred — building first.
- Grills (`/grill-design`, etc.) deferred until walking skeleton lands.
