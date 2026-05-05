# ledger-svc

Spring Boot service. Override approval, NAV recalc trigger, double-entry audit. Owns ACID Postgres tables and the audit log written to S3 Parquet (WORM via Object Lock).

Spec: §5 (Backend Specification → Spring Boot services), §9 (Audit and access).

**Status:** skeleton — implementation begins Phase 1 per spec §10.
