# pricing-svc

FastAPI service wrapping ORE Python module. Endpoints: `POST /price`, `POST /price/portfolio`, `POST /sensitivities`, `POST /xva`. I/O convention: request bodies contain S3 URIs, not payloads.

Spec: §3 (Reference Architecture), §5 (Backend Specification → FastAPI services), §8 (Pricing flow).

**Status:** skeleton — implementation begins Phase 1 per spec §10.
