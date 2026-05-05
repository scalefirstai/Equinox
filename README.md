# Equinox — BNY RFP Response & Initial-Quote Pricing Platform

AI co-pilot for BNY's RFP response process. **Primary capability:** DDQ response — retrieval over historical corpus + LLM drafting with citation enforcement. **Secondary capability:** initial-quote pricing (comparables + cost-floor in Phase 1; ML band recommendation in Phase 2 if Salesforce data permits).

Spec: [`docs/requirements/BNY_RFP_DDQ_Platform_Spec_v3.md`](./docs/requirements/BNY_RFP_DDQ_Platform_Spec_v3.md) (v3 supersedes v1+v2). Context: [`CONTEXT.md`](./CONTEXT.md).

## Walking-skeleton stage

Currently building the minimum end-to-end loop: **React UI → `rfp-ddq-svc` → embedded DuckDB → back**. v3 spec separates `ddq-svc` and `pricing-svc`; the combined `rfp-ddq-svc` is a walking-skeleton expedient (decision recorded in spec §11 row 9). Production split scheduled.

## Layout

| Path | Purpose | Spec ref | Status |
|---|---|---|---|
| `apps/web/` | React 18 + TS + Vite + MUI v6 — three surfaces | §4, §5 | UI shell scaffolded |
| `services/rfp-ddq-svc/` | **Combined** FastAPI service (DDQ + pricing) over embedded DuckDB | §6 + §11 row 9 | scaffolding |
| `pipelines/` | Dagster — corpus build, indexing, SF refresh | §4 | placeholder |
| `semantic/` | Cube schemas | §4 | placeholder |
| `dashboards/` | Bruin DAC TSX/YAML — DDQ throughput, corpus health, pipeline | §9 Track A | placeholder |
| `reports/` | Evidence — RFP postmortems, QBRs | §9 Track B+ | placeholder |
| `models/` | XGBoost training scripts (Phase 2+) | §8 Phase 2 | placeholder |
| `charts/` | Helm charts | §6 | placeholder |
| `ci/` | Pipeline definitions | §6 | placeholder |
| `docs/` | RFCs, threat models, PIAs, ADRs; spec lives under `docs/requirements/` | — | spec only |

Deferred until post-skeleton (per spec §6): `services/pricing-svc/` (split out of rfp-ddq-svc), `services/ml-svc/` (Phase 2), `services/dac-svc/`, `services/deal-svc/` (Spring Boot), `services/sf-sync-svc/` (Spring Boot).

## Quick start (walking skeleton)

```bash
# 1. Backend — FastAPI + DuckDB
cd services/rfp-ddq-svc
uv sync --extra dev
uv run uvicorn rfp_ddq_svc.main:app --reload --port 8000

# 2. Frontend — Vite dev server (in another shell)
cd apps/web
npm install   # only first time
npm run dev   # http://localhost:5173
```

Visit http://localhost:5173. The home page hits `/healthz` on the service; the DDQ Author surface calls `/retrieve` against seeded DuckDB corpus and renders citations.

## Live decision log

See spec §11 (`BNY_RFP_DDQ_Platform_Spec_v3.md`).
