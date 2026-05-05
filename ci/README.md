# ci

CI/CD pipeline definitions. PR pipeline: lint → unit test → contract test (FastAPI/Spring against OpenAPI) → schema test (Cube + Legend) → preview env spin-up. Main pipeline: build container images → Cosign sign → push to internal registry → Helm chart bump → ArgoCD picks up. Model pipeline: MLflow webhook on stage transition triggers BentoML build → K8s deploy → smoke test → traffic flip.

Spec: §9 (CI/CD).

**Status:** skeleton — pipeline lands Phase 0 per spec §10.
