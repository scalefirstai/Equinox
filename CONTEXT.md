# Equinox — CONTEXT

> Working context for the BNY Pricing Analytics & DDQ Platform. Seed file — the design grill (`/grill-design`) will expand this and create `docs/adr/0001-tech-stack.md`.

## Language

Programming languages (per spec §3): **TypeScript** (UI), **Python** (FastAPI services + ML), **Java** (Spring Boot services).

UI stack (per spec §3, §4 — revised 2026-05-04, see §11 row 7): React 18 + Vite + TanStack + **Material UI v6** + Plotly + AG Grid. Theming via `apps/web/src/theme/` with **Avenir Next** + BNY palette. Tailwind and shadcn/ui were dropped.

Domain glossary:
- **NAV** — Net Asset Value
- **DDQ** — Due Diligence Questionnaire
- **Custody / Fund Admin / Middle Office** — BNY service lines this platform supports
- **Pricing analytics** — the analytical layer feeding NAV oversight, performance attribution, and regulatory reporting
- **Dashboards-as-Code** — versioned BI surface alongside UI/backend/ML

## Relationships

This platform is one workload inside the broader **ScaleFirst** ecosystem. The following components are referenced by the spec and treated as **external / given** (not in scope for grilling — assumed trusted dependencies):

- **ACE** — workflow orchestration
- **RECON-AI** — four-level reconciliation
- **ContextSubstrate** — executable ADRs
- **AgentVault** — agent trust registry
- **SecureFlow** — security enforcement
- **ACCEL-DSL** — regulatory rule language
- **ElectronDSL** — calculation DSL

Companion artifacts (referenced by spec, not yet in repo):
- `BNY_Pricing_Analytics_OSS_Research.docx` — seven-layer OSS landscape, ORE deep-dive, ACE-fit analysis

## Flagged ambiguities

The spec is detailed; most stack decisions are pinned. Live opens (cross-reference spec §11):

- **§11 row 1** — Cube as semantic layer pending Phase 0 capacity test against BNY volume + RLS.
- **§11 row 2** — Bruin DAC project maturity; mitigation = own a hard fork.
- **§11 row 4** — LLM gateway: internal vs external (governance).
- **§11 row 5** — Power BI parallel-run period.
- **§11 row 6** — Excel-heavy users via ODBC.
- ~~**§11 row 8** — BNY brand palette hex values~~ → DECIDED 2026-05-04 (extracted from bny.com production CSS).
- **§11 row 9** — Avenir Next licensing for web embedding (blocks production hosting; does not block dev).

Not in §11 yet, would need to be added if scoped:
- Deployment context (BNY private cloud vs on-prem vs hybrid) — implied K8s + ArgoCD in §9, but residency/region not pinned.
- DSAR / retention specifics for fund-admin data.

## Adoption state

- AgentNexus plugin install **blocked** — `/plugin install scalefirstai/AgentNexus` returns "Marketplace not found" because the AgentNexus repo lacks `.claude-plugin/marketplace.json` and isn't published to the official Anthropic marketplace. Workaround paths: (a) clone repo and run `scripts/install-claude-code.sh`, (b) add `marketplace.json` upstream, (c) submit to https://claude.ai/settings/plugins/submit. **Deferred** — building first.
- Direction shift: skipping the grills for now, going straight to Phase 0 / 1 implementation per spec §10.
- Monorepo skeleton scaffolded 2026-05-04 per spec §9. `apps/web/` is buildable (Vite + React 18 + TS + MUI v6 + TanStack Router/Query, BNY palette + Avenir Next theme, four surface stub routes). All other top-level packages have placeholder READMEs only.
