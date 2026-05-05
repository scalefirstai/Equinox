# Equinox — BNY Pricing Analytics & DDQ Platform

Monorepo skeleton for the BNY Pricing Analytics + DDQ platform. Source-of-truth spec: [`docs/requirements/BNY_Platform_Spec.md`](./docs/requirements/BNY_Platform_Spec.md). Working context: [`CONTEXT.md`](./CONTEXT.md).

## Layout (per spec §9)

| Path | Purpose | Spec ref |
|---|---|---|
| `apps/web/` | React 18 + TS + Vite + MUI v6 — four operator surfaces | §3, §4 |
| `services/pricing-svc/` | FastAPI — wraps ORE | §5 |
| `services/ml-svc/` | FastAPI — MLflow client wrapper | §5 |
| `services/ddq-svc/` | FastAPI — retrieval + drafting | §5 |
| `services/dac-svc/` | FastAPI — Bruin DAC server | §5 |
| `services/canonical-svc/` | Spring Boot — canonical fund model CRUD | §5 |
| `services/ledger-svc/` | Spring Boot — overrides + audit | §5 |
| `pipelines/` | Dagster project | §3, §8 |
| `semantic/` | Cube schemas | §3, §7 |
| `dashboards/` | Bruin DAC TSX/YAML | §6 |
| `reports/` | Evidence project | §6 |
| `models/` | ML training scripts | §3, §8 |
| `features/` | Feast feature definitions | §3, §8 |
| `legend/` | FINOS Legend PURE models | §3, §9 |
| `morphir/` | FINOS Morphir methodology rules | §3 |
| `accel/` | ACCEL-DSL validation rules | §3 |
| `charts/` | Helm charts | §9 |
| `ci/` | Pipeline definitions | §9 |
| `docs/` | RFCs, threat models, PIAs, ADRs (AgentNexus targets) | — |

## Status

Skeleton — Phase 0 per spec §10. Only `apps/web/` has buildable scaffolding (MUI v6 + BNY theme + Avenir Next + four routed surface stubs). All other packages are placeholders awaiting their respective phase.

## Quick start

```bash
cd apps/web && npm install && npm run dev
```

Opens `http://localhost:5173` with the BNY-themed shell and four surface routes (NAV Oversight, FV Workbench, DDQ Author, Model Studio) as stubs.

## Live decision log

See [`docs/requirements/BNY_Platform_Spec.md` §11](./docs/requirements/BNY_Platform_Spec.md#11-risks-and-open-decisions).
