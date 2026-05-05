# BNY RFP Response & Initial-Quote Pricing Platform — Technical Spec

**Context:** BNY Custody · Asset Servicing · Fund Admin · Middle Office
**Subject:** AI co-pilot for RFP response (DDQ) and initial-quote pricing
**Owner:** Selwyn Theo, Director of Technology, BNY Fund Services
**Date:** 2026-05-04
**Version:** v3 — supersedes v2 (scope tightened per RM input)
**Status:** Draft for expansion

---

## How to use this file

Source-of-truth markdown for the platform spec. Drop into a Claude Project; expand sections by reference. §11 is the live decision log.

**Scope clarifications (important):**

- **In scope:** RFP response + initial-quote pricing
- **Out of scope:** renewal repricing, ongoing client repricing, post-close margin tracking, internal billing integration
- **Primary capability:** DDQ response (the headline pain point)
- **Secondary capability:** initial-quote pricing — built in two phases, ML pricing contingent on data quality
- **Sources:** Salesforce, SharePoint/Excel, legacy DDQ repos only — no billing or cost-accounting integration

---

## 0. TL;DR

This platform is an AI co-pilot for BNY's RFP response process. Two scoped capabilities, in priority order:

- **DDQ response (primary).** RMs spend weeks copy-pasting from prior responses. The platform reduces this to days through retrieval over the historical response corpus + LLM drafting with strict citation enforcement + SME review workflow.
- **Initial-quote pricing (secondary).** Recommended price band per service line at RFP time, based on historical comparable deals from Salesforce. No renewals. No post-close margin tracking. Cost-to-serve floors are owner-maintained, not data-driven.

**Out of scope (explicit):**
- Renewal repricing and ongoing client repricing
- Post-close margin tracking and variance analysis
- Internal billing / cost-accounting integration
- Closed-loop ML on realized margin (not possible without billing data)

**Headline component choices:**

| Layer | Choice |
|---|---|
| Backend | **FastAPI (Python)** for ddq-svc, ml-svc, pricing-svc, dac-svc; **Spring Boot (Java)** for deal-svc, sf-sync-svc |
| UI | **React + TanStack + shadcn/ui** — three surfaces: DDQ Author (centerpiece), Deal Workspace, Cost-to-Serve Studio |
| BI | **Bruin DAC** for design-as-code dashboards; **Apache Superset** for ad-hoc; **Cube** as semantic layer |
| DDQ engine | **OpenSearch** hybrid retrieval + cross-encoder reranker + LLM with strict citation enforcement; SME review workflow |
| Pricing | **Phase 1:** comparables + rule-based floor (no model). **Phase 2:** XGBoost price-band model on SF data, contingent on data quality |

---

## 1. Honest Scope Discussion

The decisions made on scope have material implications worth surfacing up front.

### Implication 1 — DDQ is the centerpiece, not pricing

The pain point that justifies the build is DDQ response time. Pricing is a useful adjacent capability that benefits from sharing the same surfaces (deal context, RM workspace, source corpus) but it is not the value proposition. Time, attention, and engineering should reflect this — Phase 1 ships DDQ end-to-end before any ML pricing work begins.

### Implication 2 — No realized-margin data means no margin model

With internal billing out of scope, the platform cannot train a margin model. The ML side is constrained to:

- **Win-probability at quoted price.** Trained on (deal context, quoted fees, won/lost). Possible from Salesforce alone.
- **Recommended-price band.** Trained on historical won-deal fees, calibrated against win-probability. Possible from SF alone.
- **Deal-similarity / classification.** Possible from SF alone.

What is **not** possible:

- Margin forecast — requires billing data
- Modeled vs realized variance — requires billing data
- Closed-loop pricing improvement — ML can learn from win/loss but not margin

This is a material constraint. It does not invalidate the platform; it does mean the pricing side is fundamentally **an advisor based on historical quotes** rather than a profitability optimizer. Owner-maintained cost-to-serve floors carry the load that a margin model would otherwise carry.

### Implication 3 — RFP + initial-quote-only narrows the integration surface

Without renewals or post-close in scope, integration with downstream BNY systems (billing, contract management, account-servicing platforms) is unnecessary. Platform integrates only with Salesforce, SharePoint, and legacy DDQ repos. This simplifies Phase 0 and Phase 1 substantially.

### Implication 4 — Cost-to-serve must be owner-maintained, not data-driven

Without billing data, cost models in the Cost-to-Serve Studio are entirely maintained by service-line product owners. Realistic for an internal tool, but introduces operational discipline as a critical dependency: if owners do not refresh unit costs quarterly, floors drift and recommended prices become misleading. The platform's job is to make this maintenance painless and visible (freshness dashboards, alerts on stale data, version control on every change).

---

## 2. Goals and Personas

### Platform goals (revised)

- **Cut DDQ response time materially.** Target: 70% reduction in RM time per DDQ. Drafting becomes review, not authoring. **The headline goal.**
- **Pricing consistency at the initial-quote stage.** Same prospect profile + service bundle = same recommended price band, regardless of which RM owns the relationship.
- **Capture institutional knowledge in the response corpus.** Senior-RM and SME judgment encoded as approved-response patterns that survive turnover.
- **Audit-ready DDQ output.** Every answer has citations to source paragraphs. Every recommended price has comparable deals + cost-floor + policy guardrails as defensible rationale.

### Personas

| Persona | Daily surface | What they need |
|---|---|---|
| Relationship Manager | DDQ Author + Deal Workspace | Fast DDQ drafting with citations, recommended price band at RFP time, comparable deals |
| Client Service team | DDQ Author | Help RMs across multiple in-flight RFPs; chase SME reviews; submission packaging |
| SME (InfoSec, BCP, Compliance, Operations) | DDQ Author (review queue) | Targeted review of LLM-drafted answers in their domain; approve or edit |
| Service-line product owner (Custody / Asset Servicing / Fund Admin / Middle Office) | Cost-to-Serve Studio | Maintain unit cost models, fee-schedule library, capability docs feeding both DDQ corpus and pricing floors |
| Sales leadership | Bruin DAC dashboards | Pipeline, RFP throughput, DDQ cycle times, win-rate |
| ML team | Model Studio (Phase 2+) | Train and monitor pricing models when data quality permits |
| Compliance / Audit | Read-only | Defensible source for every DDQ claim; price rationale; controls evidence |

---

## 3. Use Case Catalog

### DDQ Response (DDQ) — primary

| ID | Use case |
|---|---|
| DDQ-01 | Questionnaire intake — Word/Excel/PDF/portal export → parsed question structure with categories |
| DDQ-02 | Question retrieval — hybrid retrieval over prior responses, controls library, policy docs, capability docs, attestations |
| DDQ-03 | Draft generation — LLM drafts with inline citations to source paragraphs + audited control references |
| DDQ-04 | Consistency check — vs approved responses to similar questions in other deals; flag contradictions / stale refs |
| DDQ-05 | Reviewer workflow — RM edits → SME review → approval → submission package |
| DDQ-06 | Response library refresh — surface dependent answers when control/policy/capability changes |
| DDQ-07 | Submission packaging — prospect template, our PDF, vendor-portal-specific format |
| DDQ-08 | Bulk operations — "Draft all unanswered in this category" / "Apply approved-response pattern X to matching questions" |

### Initial-Quote Pricing (DP) — secondary

| ID | Use case |
|---|---|
| DP-01 | New RFP intake — capture prospect profile, service bundle, deadline; auto-classify against historical taxonomy |
| DP-02 | Comparable deals — top 10 most similar historical deals from Salesforce; structures, won/lost, fees |
| DP-03 | Cost-to-serve floor — build-up from owner-maintained unit costs |
| DP-04 | Recommended price band (Phase 2+) — ML model returns recommended fee + confidence + SHAP attribution |
| DP-05 | Pricing-policy check — discount > X% requires approval; below floor requires service-line head approval |
| DP-06 | Win/loss capture — outcome captured in Salesforce; accumulates training data for Phase 2 ML |

### Cross-cutting

| ID | Use case |
|---|---|
| DA-01 | Pipeline analytics — open RFPs by service line, region, deal size, RM, expected close |
| DA-02 | DDQ throughput — time-to-respond, draft acceptance rate, SME bottlenecks, citation density |
| DA-03 | Win/loss analytics from SF — by competitor, service line, deal size |
| DA-04 | Corpus health — approval coverage, supersession rate, freshness of cited sources |

---

## 4. Reference Architecture

| Tier | Stack | Responsibility |
|---|---|---|
| **UI** | React 18 + TS + Vite + TanStack + shadcn/ui + Tailwind + Plotly + AG Grid | 3 surfaces: DDQ Author (centerpiece), Deal Workspace, Cost-to-Serve Studio. Model Studio added Phase 2. |
| **BI** | Bruin DAC + Evidence + Apache Superset over Cube | Pipeline, win/loss, DDQ throughput, corpus health dashboards |
| **API** | FastAPI (ddq-svc, pricing-svc, ml-svc, dac-svc) + Spring Boot (deal-svc, sf-sync-svc) behind Kong | Python where ML/LLM/retrieval lives. Java where deal records and SF integration live. |
| **Orchestration** | ACE + Dagster | Corpus build, nightly indexing, capability-doc sync, SF data refresh |
| **ML / LLM** | OpenSearch + reranker + LLM gateway; XGBoost + SHAP + MLflow (Phase 2+) | DDQ retrieval and drafting (always). Pricing model added Phase 2 only when SF data quality permits. |
| **Data / Storage** | S3 (Iceberg) + Postgres + OpenSearch | S3 lake. Postgres OLTP. OpenSearch DDQ corpus. Neo4j dropped — not justified at this scope. |

### Source systems (only three)

| Source | Integration | What it provides |
|---|---|---|
| **Salesforce CRM** | Bidirectional via SF APIs + CDC stream | Deal records, account context, win/loss outcomes, quoted fees. Platform reads context, writes back DDQ status and recommended-price links. |
| **SharePoint / Excel RM workbooks** | Indexed via Microsoft Graph API + SharePoint search | Historical fee schedules, prior RFPs not in legacy DDQ system, RM pricing notes, capability docs maintained by service-line owners |
| **Legacy DDQ response repositories** | One-time import + ongoing sync if active | Prior approved DDQ Q&A pairs — most valuable corpus material; tagged with deal, prospect type, service lines, date, approver, supersession |

**Note:** Service-line capability docs and the controls library (SOC reports, ISO 27001, regulatory attestations) live in SharePoint — part of the SharePoint integration, not separate sources. The Cost-to-Serve Studio writes its unit-cost models to Postgres directly — the studio is the system of record for that data.

### Component diagram (textual)

```
+-------------------------------------------------------------+
| UI:  DDQ Author | Deal Workspace | Cost-to-Serve Studio     |
|      (Model Studio added Phase 2)                           |
+-------------------------------------------------------------+
| BI:  Bruin DAC dashboards | Evidence | Superset             |
+-------------------------------------------------------------+
| Semantic Layer: Cube                                        |
+-------------------------------------------------------------+
| API Gateway: Kong  (OIDC, rate limit, audit)                |
|   FastAPI:  ddq-svc | pricing-svc | ml-svc | dac-svc        |
|   Spring Boot:  deal-svc | sf-sync-svc                      |
+-------------------------------------------------------------+
| Orchestration: ACE + Dagster                                |
|   corpus build | indexing | sf refresh | (training Phase 2) |
+-------------------------------------------------------------+
| DDQ Engine:  OpenSearch (BM25 + dense) | Reranker | LLM     |
| Pricing:     Comparables + Cost Floor (Phase 1)             |
|              + XGBoost/SHAP/MLflow (Phase 2)                |
+-------------------------------------------------------------+
| Storage:  S3 Iceberg | Postgres | OpenSearch                |
+-------------------------------------------------------------+
| Sources:  Salesforce | SharePoint | Legacy DDQ Repos        |
+-------------------------------------------------------------+
```

---

## 5. UI Specification

Three surfaces in Phase 1; Model Studio added in Phase 2 only if/when ML pricing ships.

### Surface 1 — DDQ Author (the centerpiece)

This is where 70% of platform usage happens. UX quality here is the platform's value proposition.

- **Top bar:** RFP context — prospect name, service bundle, deadline, overall progress (X of Y questions answered, Z awaiting SME).
- **Left pane:** questionnaire structure tree, often hundreds of questions across categories. Each question shows status badge: unanswered / drafted / SME-pending / approved.
- **Center pane:** working answer with inline citations. Editor is CodeMirror with citation-aware extensions — clicking a citation highlights the source passage in the right pane.
- **Right pane:** source viewer — shows cited paragraph in context. Toggleable to alternative retrieved passages so RM can choose a better source if the model picked poorly.
- **Drafting flow:** Select question → ddq-svc retrieves evidence → LLM drafts with citations → RM edits → SME route if compliance/infosec/operational → consistency check → save draft.
- **Bulk operations:** "Draft all unanswered in this category" / "Apply approved-response pattern X to all matching questions". **The time-saver primitives** — design carefully and instrument.
- **SME review queue:** for SME persona, separate view across all RFPs showing answers awaiting their review with priority by RFP deadline.
- **Submission:** export to original DDQ template (Word/Excel preserving question order and formatting), our standard PDF, or vendor-portal-specific format.

### Surface 2 — Deal Workspace (RFP intake + initial quote)

- **Layout:** left = active RFPs from SF; main = selected deal detail; right rail = comparable deals, cost floor, DDQ progress.
- **Tabs:** Overview, Pricing, DDQ link, Comparables, History.
- **Pricing tab (Phase 1):** up to 10 comparable historical deals + cost-to-serve floor + applicable pricing-policy guardrails. RM enters proposed fees; system shows whether they're above floor and within policy. **No model recommendation in Phase 1.**
- **Pricing tab (Phase 2):** adds recommended price band per service line + confidence interval + SHAP attribution + win-probability slider.
- **DDQ link:** clicking takes the RM into Surface 1 with the deal context preloaded.

### Surface 3 — Cost-to-Serve Studio (service-line owners)

- **Layout:** per service line (Custody, Asset Servicing, Fund Admin, Middle Office), maintain unit-cost models and capability flags.
- **Unit costs:** editable cost components — per account, per transaction, per FX trade, per corporate action, per NAV strike, per share class, per jurisdiction. Versioned, effective-dated. Each row has "last reviewed" date and owner.
- **Capability flags:** supported markets, asset classes, fund structures, regulatory regimes. Drives "can BNY do this?" check + downstream DDQ answers.
- **Freshness dashboard:** highlights stale unit costs (not reviewed in N quarters) — operational discipline as a first-class UI concern given there's no billing data to auto-correct drift.

### Surface 4 — Model Studio (Phase 2+)

Added only when ML pricing ships. Standard MLflow registry browser, model detail, runs/drift/lineage tabs. Specifics deferred until Phase 2 commitment.

---

## 6. Backend Specification

### FastAPI services (Python)

| Service | Purpose |
|---|---|
| **ddq-svc (centerpiece)** | `POST /retrieve` (hybrid retrieval), `POST /draft` (LLM drafting with citation enforcement), `POST /consistency-check`, `POST /export`, `POST /corpus/refresh` |
| **pricing-svc** | Phase 1: `GET /comparables/{deal_id}`, `POST /price/floor`, `POST /price/policy-check`. Phase 2: `POST /price/recommend` |
| **ml-svc** | Phase 2 only. MLflow client wrapper. |
| **dac-svc** | Hosts Bruin DAC; compiles TSX/YAML; executes against Cube; returns rendered widgets |

### Spring Boot services (Java)

| Service | Purpose |
|---|---|
| **deal-svc** | Deal record CRUD over Postgres. Mirrors SF with platform-side enrichment (DDQ link, recommended-price snapshot, pricing-policy state). |
| **sf-sync-svc** | Salesforce bidirectional sync. Reads deal/account/contact context; writes back DDQ status and recommended-price links. CDC stream consumer. |

**Note:** approval-svc dropped from v2 — initial-quote-only scope means pricing approvals can be a state column on the deal record rather than a dedicated workflow service. Re-introduce only if approval workflows grow beyond a simple state machine.

### Cross-cutting

- **Kong API gateway:** OIDC, rate limit, request signing, audit log to S3
- **Inter-service:** sync = HTTP+mTLS; async = Kafka
- **Observability:** OpenTelemetry → Tempo + Loki + Prometheus + Grafana
- **Secrets:** HashiCorp Vault

---

## 7. DDQ Engine — Deep Specification

The platform's primary capability. Architecture below is the version that survives audit, scale, and adversarial testing — not a quick-and-dirty RAG.

### Corpus structure

- **Prior approved Q&A pairs.** From legacy DDQ repos and SharePoint. Tagged: deal, prospect type, service lines, date, approver, supersession links.
- **Controls library.** SOC 1 / SOC 2 / ISO 27001, regulatory attestations. Chunked at control-objective level with stable IDs that survive document re-issuance.
- **Capability docs.** Service-line owner-maintained authoritative documents. Versioned in SharePoint.
- **Policy docs.** InfoSec, privacy, BCP, code-of-conduct, etc.
- **Approved boilerplate.** Standard intros, "about BNY" content, team-credential statements.

### Corpus build pipeline

- **Document parsing.** Word, Excel, PDF (text + scanned-with-OCR), vendor-portal exports. Use unstructured.io or LlamaParse for layout-aware parsing; regex fallback for known templates.
- **Chunking.** Semantic-boundary chunking (paragraph-aware), not fixed-token. For controls library, chunk at the control-objective level. For Q&A pairs, chunk = entire question + answer + metadata.
- **Stable IDs.** Every chunk has an ID that survives source-document re-issuance — based on stable internal IDs (control objective ID, question ID, paragraph anchor) where possible, hash-based fallback otherwise. **Citations point to IDs, not file paths.**
- **Approval gating.** Only chunks from approved sources enter the active corpus. Unapproved drafts live in a quarantine index that the LLM never sees.
- **Supersession.** When a control attestation, policy, or capability is updated, old chunks are marked superseded — not deleted (audit) — and replaced. Citations to superseded chunks trigger refresh alerts.

### Retrieval pipeline (5 stages)

1. **BM25.** Lexical recall over OpenSearch. Effective for exact terms (control IDs, regulation references, jurisdiction names).
2. **Dense vector.** Embedding-based recall over the same corpus (e.g. BGE — OSS, no API dependency). Picks up semantic similarity.
3. **Hybrid fusion.** Reciprocal Rank Fusion of the two; top 30 candidates.
4. **Cross-encoder rerank.** BGE-reranker or similar; scores question-passage pairs; top 5–7 → LLM context.
5. **Source-type-aware filtering.** Compliance-flavored question → prioritize controls library. Capability-flavored → prioritize capability docs. Question-classifier (small fine-tuned model or LLM-based) sets weights.

### Drafting and citation enforcement

- **Structured prompt.** Question + retrieved passages with stable IDs + style guide + citation rules + cross-deal consistency hints.
- **Citation grounding.** LLM required to emit inline citation markers in a specific format (e.g. `[src:CTRL-AC-01-§3.2]`); post-processing validates every claim has a citation and that the citation maps to a real chunk; uncited claims are flagged or stripped.
- **Hallucination guards.** Numerical claims (uptime %, transaction volumes, AUM, employee counts) must come from a structured source — platform refuses to fabricate. SME review forced when numbers are uncertain. Number-extraction validator post-processes drafts.
- **Tone and style.** Style guide as system prompt; few-shot examples drawn from approved prior responses in the same category and same prospect type.

### Consistency check

- **Cross-deal consistency.** Compare draft to recently-approved answers to similar questions in other live or recent DDQs. Surface contradictions to RM with diff view.
- **Source freshness.** If draft cites a superseded chunk, flag with the new source and ask RM to re-draft against current source.
- **SME routing.** Question category drives SME assignment. Question-classifier routes: InfoSec → InfoSec SME, BCP → BCP SME, Compliance → Compliance SME, Operations → Operations SME (per service line).

### Where this materially differs from generic RAG

- **Citation is non-negotiable.** A DDQ answer without citation is worse than no answer — creates audit risk. Platform refuses to deliver uncited claims.
- **Source authority is structured.** Capability docs and controls library are authoritative; prior responses are reference. Retrieval ranks accordingly.
- **Approval is workflow, not vibe.** Every answer has approval state; corpus only ingests approved answers; loop is closed.
- **Hallucination on numbers is treated as a defect.** Numerical claims have a separate validator path. Standard RAG ignores this.

---

## 8. Initial-Quote Pricing — Two-Phase Approach

Pricing is the secondary capability. Two phases so Phase 1 ships value without depending on data quality that doesn't exist yet.

### Phase 1 — Comparables + cost-floor (no model)

Three components, no ML:

- **Comparable deals.** Up to 10 most similar historical deals from Salesforce, ranked by similarity (deal-classification model — small clustering on deal context features). Each: structure, quoted fees, won/lost, competitor (where known), close date.
- **Cost-to-serve floor.** Owner-maintained unit cost build-up from the Cost-to-Serve Studio. Per-line floor; total deal floor = sum across requested service lines.
- **Pricing-policy check.** Rule engine over RM-proposed fees. Discount > X% requires approval. Below floor requires service-line head approval. Above ceiling triggers RM warning.

RM proposes fees in the Pricing tab. System shows: comparable deals (anchor), floor (lower bound), policy guardrails (constraints), RM's number (decision). Defensible. No model needed.

### Phase 2 — ML price-band recommendation

Add only after Phase 1 has accumulated 3-6 months of platform usage and SF data quality has improved (capture-discipline work in Phase 0 + actual outcomes flowing in). Constrained to what SF data alone can support:

- **Win-probability model.** Trained on (deal context, quoted price, won/lost) from Salesforce. Powers a scenario-modeling slider in the Pricing tab.
- **Recommended-price band.** Per service line, given deal context, output recommended fee + confidence band, calibrated against win-probability. XGBoost or LightGBM with SHAP for explanation.
- **Deal classification (already in Phase 1).** In Phase 1 used for similarity, in Phase 2 also as a feature.

**Explicitly not in Phase 2:** margin forecast, modeled-vs-realized variance, closed-loop optimization on margin. All require billing data — out of scope.

### Avoiding the obvious failure modes

- **Survivorship bias.** Training only on won deals teaches the model BNY's prices are always optimal. Lost-deal data essential. Phase 0 capture-discipline must improve loss-reason and competitor-price capture.
- **RM-strategic-behavior bias.** Once RMs know the model exists, they will game it. Track override patterns; advisor not oracle; recommended prices are bands not points.
- **Cost-model drift.** Without billing reconciliation, owner-maintained unit costs will drift. Quarterly review cycle baked in; freshness dashboards; service-line head sign-off on changes.
- **Cold-start on new service lines.** New offerings have no history. Combine cost-to-serve floor + senior-RM elicited priors + explicit "new product" badge in UI.

---

## 9. BI Layer — Power BI Replacement

Two-track approach — code-defined dashboards primary, drag-and-drop ad-hoc secondary, both reading the same Cube semantic layer.

### Track A — Bruin DAC dashboards (primary)

- **DDQ throughput.** Time-to-respond, draft acceptance rate, SME review cycle times, citation density per RFP.
- **Corpus health.** Approval coverage, supersession rate, freshness of cited sources, top stale citations.
- **RFP pipeline.** Open RFPs by stage, value, expected close, owner.
- **Win/loss analytics (from SF).** Win rate by service line, region, deal size, competitor, loss reason.
- **Pricing-policy compliance.** Override frequency, by RM, by category. Where policy may need updating.
- **Cost-model freshness.** Per service line — last review date, % of unit costs stale, owner ownership.

### Example DAC dashboard

```tsx
// platform/dashboards/ddq-throughput.tsx
export default (
  <Dashboard name="DDQ Throughput" connection="cube">
    <Row>
      <Metric name="Avg Cycle (days)"        col={3} cube="ddq.avg_cycle_days"/>
      <Metric name="Draft Acceptance Rate"   col={3} cube="ddq.draft_acceptance_rate" format="percent"/>
      <Metric name="Citation Density"        col={3} cube="ddq.avg_citations_per_answer"/>
      <Metric name="SMEs Pending"            col={3} cube="ddq.sme_pending_count"/>
    </Row>
    <Row>
      <BarChart  title="Cycle time by category"  col={6}
                 cube="ddq.cycle_by_category" x="category" y="avg_cycle"/>
      <LineChart title="Acceptance rate trend"   col={6}
                 cube="ddq.acceptance_rate_by_week" x="week" y="rate"/>
    </Row>
    <Row>
      <Table title="RFPs at risk (deadline < 7 days, < 80% answered)" col={12}
             cube="ddq.rfps_at_risk" />
    </Row>
  </Dashboard>
)
```

### Track B — Apache Superset

Drag-and-drop for ops analysts who would otherwise use Power BI. 40+ chart types, semantic layer, RLS, SQL Lab. Connects to Cube via Postgres-protocol SQL API.

### Track B+ — Evidence

Long-form: quarterly business reviews, RFP postmortems, win/loss analyses. Code-first, version-controlled, polished HTML/PDF.

---

## 10. Phased Build Plan

### Phase 0 (Month 0) — Foundations + SF capture-discipline
- Monorepo, CI/CD, identity, observability.
- Empty FastAPI + Spring Boot + React app round-tripping a deal record from SF.
- **SF capture-discipline work.** Audit current win/loss / competitor / price-gap capture in SF. Get loss-reason, competitor name, and price-gap (where known) reliably populated. **Without this, Phase 2 ML cannot work.**

### Phase 1 (Months 1–4) — DDQ end-to-end + initial pricing
- Corpus build pipeline (Word/Excel/PDF/portal export → chunked, ID-stable, approval-gated).
- ddq-svc with full 5-stage retrieval + LLM drafting + citation enforcement + consistency check.
- DDQ Author UI (Surface 1) — the centerpiece. Bulk operations included.
- Deal Workspace (Surface 2) showing comparable deals from SF + cost-to-serve floor + policy check. **No pricing model.**
- Cost-to-Serve Studio (Surface 3) for service-line owners.
- First Bruin DAC dashboards (DDQ throughput, corpus health, pipeline).
- **Outcome:** RMs draft DDQ responses with citations in days not weeks. RMs see comparable deals and cost floors at quote time. 70% DDQ time reduction targeted.

### Phase 2 (Months 5–8) — ML pricing (only if data quality permits)
- **Decision gate:** does SF data quality from Phase 0+1 work support model training?
- If yes: train v1 win-probability + recommended-price band. Deploy via BentoML. Add to Pricing tab. Add Model Studio (Surface 4).
- If no: extend Phase 1 — improve corpus, add bulk operations, improve consistency-check accuracy. Defer ML pricing to Phase 3.
- **Outcome (yes branch):** RMs see recommended price band on every RFP with confidence interval. Override patterns become a measurable signal.

### Phase 3 (Months 9–12) — Polish, scale, sunset
- Apache Superset for ad-hoc.
- Evidence for long-form RFP postmortems and quarterly business reviews.
- Excel-via-ODBC for power users.
- Power BI dashboard migration plan executed.
- Compliance review pack and SR-style governance documentation for ML models if shipped.
- **Outcome:** Power BI dashboards retired. All four BNY service lines supported. DDQ engine and pricing surface in steady state.

### Success metrics

| Metric | Target |
|---|---|
| **DDQ response time per RFP** | **70% reduction by end of Phase 1 (the headline goal)** |
| LLM-drafted answer first-pass acceptance rate | 40% by end of Phase 1; 60% by end of Phase 3 |
| Citation density (citations per claim) | ≥1 always (uncited claims rejected by validator) |
| Pricing variance across RMs (same prospect profile) | 30% reduction by end of Phase 1; 50% by end of Phase 2 if ML ships |
| RFP throughput (RFPs / RM / month) | 2x by end of Phase 1 |
| Corpus approval coverage | 100% — only approved chunks served to LLM |
| Cost-model freshness | 90% of unit costs reviewed within last 2 quarters |

---

## 11. Risks and Open Decisions

> **Live decision log. Update inline as decisions land.**

| # | Risk / Decision | Status | Owner | Notes |
|---|---|---|---|---|
| 1 | DDQ corpus quality is the platform's quality | OPEN | TBD | Garbage in → confidently-cited garbage out. Strict approval gates; supersession links; quarterly corpus audits. **Risk #1.** |
| 2 | Salesforce data capture quality | OPEN | TBD | Loss-reason + competitor + price-gap fields typically poorly populated. Phase 0 capture-discipline is the gating constraint for any future ML pricing. If it doesn't happen, Phase 2 doesn't ship. |
| 3 | Cost-model drift without billing reconciliation | OPEN | Service-line owners + COO | Owners must keep unit costs current quarterly. Without billing, drift cannot be auto-detected. Mitigation: freshness dashboards, named ownership, COO-enforced quarterly review. |
| 4 | LLM gateway choice | OPEN | TBD | Internal vs Anthropic / OpenAI gateway. Decision needed before Phase 1. |
| 5 | Compliance review of generated content | OPEN | Compliance | LLM-drafted DDQ answers are externally-facing. Compliance must approve platform itself, prompts, and citation enforcement. Engage Phase 0. |
| 6 | RM adoption | OPEN | TBD | DDQ-Author UX is the difference between adoption and rejection. Spend disproportionately on Surface 1 polish. Run usability tests with senior RMs in Phase 0 with a clickable prototype. |
| 7 | Phase 2 viability gate | OPEN | TBD | Decision at end of Phase 1: does SF data support ML pricing? Build the gate in explicitly. Acceptable outcome: Phase 2 = no ML, deeper DDQ work instead. |
| 8 | Power BI parallel run | OPEN | TBD | Concrete dashboard-by-dashboard retirement plan; Phase 3 cutover; named owner per dashboard. |
| 9 | Walking-skeleton uses combined `rfp-ddq-svc` | DECIDED 2026-05-04 | Selwyn | For the walking-skeleton stage, ddq-svc and pricing-svc are subsumed into a single `services/rfp-ddq-svc/` (FastAPI + embedded DuckDB). Trade-off accepted: violates the §6 separation-of-concerns split. Production deployment must split into two services per §6 (ddq-svc on its own scaling envelope; pricing-svc on its own; different on-call rotations once ML pricing lands). Trigger to split: when the second of (a) ML pricing ships, (b) DDQ traffic + pricing traffic compete for capacity, (c) separate deploy cadences become necessary. |
| 10 | UI library: MUI v6 (carried from v1 §11 row 7) | DECIDED 2026-05-04 | Selwyn | UI is on Material UI v6 with BNY palette + Avenir Next typography (theme decisions documented in archived v1 §11 rows 7+8). v3 §4 still names shadcn/ui + Tailwind in the table but the actual implementation in `apps/web/` is MUI + emotion. v3 §4 should be updated to MUI when next revising. |
| 11 | DuckDB embedded for walking-skeleton storage | DECIDED 2026-05-04 | Selwyn | Walking-skeleton storage is embedded DuckDB at `services/rfp-ddq-svc/data/equinox.duckdb` (gitignored), seeded from `data/seed.sql`. Replaces the production trio (S3 Iceberg + Postgres + OpenSearch) for the skeleton stage only. Production migration: DDQ corpus → OpenSearch, deals/unit_costs → Postgres OLTP, S3 Iceberg analytical lake. DuckDB may remain as a local-dev convenience even post-migration. |
| 12 | UI surface map: 4 surfaces | DECIDED 2026-05-05 | Selwyn | Active Deals (overview / pipeline / KPIs) → click-through → Deal Workbench (per-deal detail with FeeLedger / ComplexityPanel / PriceCurve / ReferencePanel / SimulationPanel) · DDQ Author (centerpiece, spec §5 Surface 1) · Cost-to-Serve Studio (service-line owners, spec §5 Surface 3). Supersedes the v3 §5 enumeration of 3 surfaces — Deal Workspace splits into Active Deals + Deal Workbench. |
| 13 | Deal Workbench data shapes adopted from `docs/requirements/ux/pricing-workbench.jsx` | DECIDED 2026-05-05 | Selwyn | The interactive prototype at `docs/requirements/ux/pricing-workbench.jsx` is canonical for Deal Workbench data structures: deals (id/client/segment/lead/deal_type/status/aum_usd_m/ftes/products/activities), fee_lines (product/category/activity/fee_type/rate_type/floor/std/proposed/volume/fees/rev_share), complexity_subscores (instrument/valuation/regulatory/operational/data_interface/change_velocity), reference_deals (id/client/similarity/won/final_bps/complexity/ftes). Aesthetic of the prototype (warm parchment + Source Serif 4 + JetBrains Mono + editorial accents) **not** adopted — UI stays on MUI v6 + BNY corporate navy + Avenir Next per §11 row 10. The prototype's structure (DealSelector + DealHeader + 5 panels) is re-implemented in MUI primitives. |

---

## 12. Bottom Line

This is fundamentally a **DDQ-response platform** with an initial-quote-pricing capability attached. Success is determined almost entirely by the quality of the DDQ Author surface (Surface 1) and the discipline of the corpus approval workflow.

**Two strategic decisions to get right early:**

- **DDQ Author UX.** Where 70% of platform usage happens. Bulk operations, citation grounding, SME-review workflow have to feel effortless. Spend disproportionately here.
- **Corpus approval discipline.** Platform output is only as good as the corpus. Approval workflow is the corpus's quality gate. Compromising on approval discipline to ship faster will destroy trust in citations, which is the platform's primary value.

The pricing capability is supporting, not central. Phase 1 ships pricing with comparables and cost-floor — no model. Phase 2 ML pricing is contingent on Salesforce data quality; if it doesn't materialize, that's an acceptable outcome and the team works on deepening DDQ instead.

---

## Appendix A — What Changed Across Versions

| Version | Scope error / correction |
|---|---|
| v1 | **Wrong domain entirely.** Built a security-pricing / NAV oversight platform (ORE, QuantLib, fund accounting). Misread "pricing" as security prices. |
| v2 | **Right domain, too broad scope.** Commercial deal pricing, but assumed full deal lifecycle (renewals, post-close margin tracking, billing integration). |
| v3 | **Right scope.** RFP response + initial-quote pricing only. DDQ-first. No billing integration. Cost-to-serve owner-maintained. ML pricing contingent on SF data quality. |

Components dropped between v2 and v3:
- approval-svc microservice (replaced by state column on deal record)
- Neo4j (not justified at this scope)
- Internal billing / cost-accounting integration
- Margin forecast model
- Closed-loop ML on realized margin
- Renewal repricing and post-close margin tracking use cases

Components added/strengthened:
- Honest scope discussion (§1) calling out implications of constraints
- Two-phase pricing approach with Phase 2 viability gate
- Cost-model freshness as a first-class platform concern
- DDQ-first phasing (Phase 1 ships DDQ end-to-end before any pricing ML)

---

## Appendix B — Suggested Expansion Prompts for Claude

- "Specify the DDQ corpus build pipeline in detail — document parsing strategies for each source format, chunking rules per source type, stable-ID generation scheme, approval-gating workflow."
- "Design the citation grounding mechanism end-to-end. Show the prompt template, the citation marker format, the post-processing validator, and what happens when a claim has no citation or cites a superseded chunk."
- "Write the SF capture-discipline plan for Phase 0. Field-by-field — what's required, what's currently captured, gap analysis, RM training plan."
- "Specify the cost-to-serve model for one service line in detail — say Fund Administration. What cost drivers, what unit costs, how does it produce a deal-level floor."
- "Design the SME review queue and routing logic. Question-classifier, SME assignment rules, escalation paths, reviewer SLAs."
- "Write the Compliance review pack for Phase 0 — what does Compliance need to see to approve LLM-drafted DDQ responses going to clients?"
- "Build the RM adoption plan. How do we get senior RMs to use the DDQ Author rather than fall back to copy-pasting? What's the change-management approach?"
- "Specify the Phase 2 viability gate. What metrics on SF data quality must be met? Who decides? What's the fallback plan?"
- "Generate the OpenAPI spec for ddq-svc end-to-end."
- "Generate Cube schemas for the DDQ throughput, corpus health, and pipeline dashboards."
- "Design the bulk-operations primitives in DDQ Author — exact UX flows for 'Draft all unanswered in category' and 'Apply approved-response pattern'."
- "Map the four BNY service lines (Custody, Asset Servicing, Fund Admin, Middle Office) to their distinctive cost drivers and DDQ question categories."

---

*— end of spec —*
