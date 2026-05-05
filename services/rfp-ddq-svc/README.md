# rfp-ddq-svc

Combined FastAPI service for the **walking-skeleton stage** — subsumes the production-target `ddq-svc` and `pricing-svc` into one process backed by **embedded DuckDB**. Per spec v3 §6 + §11 row 9.

Production deployment splits this into two services per spec §6. Trigger conditions for the split are recorded in §11 row 9.

## Surface

| Method | Path | Backed by | Notes |
|---|---|---|---|
| `GET` | `/healthz` | — | liveness |
| `GET` | `/readyz` | DuckDB | reports chunk count |
| `POST` | `/retrieve` | DuckDB ILIKE over `ddq_chunks` | walking-skeleton retrieval; production = OpenSearch BM25 + dense + reranker (spec §7) |
| `POST` | `/draft` | DuckDB | stub draft concatenating excerpts with `[src:CHUNK_ID]` markers; production = LLM gateway with citation enforcement |
| `POST` | `/consistency-check` | — | stub returning `conflicts: []` |
| `GET` | `/deals` | DuckDB `deals` | optional `?stage=won|lost|proposal|qualified` |
| `GET` | `/deals/{id}` | DuckDB | |
| `GET` | `/comparables/{id}` | DuckDB | weighted similarity = 0.4 × prospect_type match + 0.4 × Jaccard(service_lines) + 0.2 × AUM ratio |
| `GET` | `/unit-costs` | DuckDB `unit_costs` | optional `?service_line=Custody|AssetServicing|FundAdmin|MiddleOffice`; flags `is_stale` if not reviewed in 6mo |
| `POST` | `/price/policy-check` | DuckDB | floor (proxy) + average won-deal fee comparison + policy notes |

All DuckDB endpoints exercise real seed data — see `data/seed.sql`. The seed is idempotent (`CREATE TABLE IF NOT EXISTS` + `ON CONFLICT DO NOTHING`).

## Run

```bash
uv sync --extra dev
uv run uvicorn rfp_ddq_svc.main:app --reload --port 8000
```

DuckDB lives at `data/equinox.duckdb` (gitignored). Set `RFP_DDQ_DUCKDB_PATH=:memory:` to skip the on-disk file (tests do this).

```bash
curl http://localhost:8000/healthz
curl -X POST http://localhost:8000/retrieve \
  -H 'content-type: application/json' \
  -d '{"question":"What is your platform uptime?"}'
curl http://localhost:8000/comparables/DEAL-1001
curl http://localhost:8000/unit-costs?service_line=FundAdmin
```

## Test

```bash
uv run pytest -q
uv run ruff check .
```

## Spec mapping

- **Use cases:** DDQ-02 (retrieval), DDQ-03 (drafting), DDQ-04 (consistency), DP-01..DP-03 (intake / comparables / cost-floor), DP-05 (policy check). DDQ-01 (intake) and DDQ-05 (review workflow) are UI-side and Phase 1.
- **Schema:** `ddq_chunks`, `deals`, `unit_costs` — see `data/seed.sql`. Production migration: chunks → OpenSearch; deals → Postgres OLTP + SF mirror via `sf-sync-svc`; unit_costs → Postgres (Cost-to-Serve Studio is system of record).
