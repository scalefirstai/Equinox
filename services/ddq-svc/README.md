# ddq-svc

FastAPI service — DDQ retrieval and drafting. Endpoints: `POST /retrieve`, `POST /draft`, `POST /consistency-check`. Hybrid retrieval (BM25 + dense vector) over OpenSearch with cross-encoder rerank; LLM drafting with citation grounding.

Spec: §5 (Backend Specification → FastAPI services), §8 (DDQ retrieval flow).

**Status:** skeleton — implementation begins Phase 3 per spec §10.
