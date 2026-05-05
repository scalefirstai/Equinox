# Equinox — CONTEXT

> Working context for the BNY Pricing Analytics & DDQ Platform. Seed file — the design grill (`/grill-design`) will expand this and create `docs/adr/0001-tech-stack.md`.

## Language

Programming language(s): **TBD** (decided in design grill).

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

- **Tech stack** not chosen (resolve in `/grill-design` → ADR-0001).
- **Deployment context** (BNY private cloud? on-prem? hybrid?) not specified — material for both security and privacy grills.
- **Data residency** constraints implied (custody = regulated) but not enumerated — needs explicit list before privacy grill.
- **Identity provider / authn surface** not specified — material for security grill.
- **Persistence layer(s)** for the analytics + ML surfaces not chosen — material for design grill.
- **DSAR / retention obligations** for fund-admin data not yet documented — material for privacy grill.

## Adoption state

- AgentNexus install method: **Claude Code plugin** (`/plugin install scalefirstai/AgentNexus`) — to be run by user.
- Workflows in scope: `/grill-me`, `/grill-design`, `/grill-security`, `/grill-privacy`.
- Out of scope (for now): `code-graph` CLI, `/software-security`, `/security-review`.
