# dac-svc

FastAPI service hosting the Bruin DAC server in-process. Compiles TSX/YAML dashboard definitions from `dashboards/`, executes against Cube, returns rendered widgets to the React shell.

Spec: §5 (Backend Specification → FastAPI services), §6 (BI Layer → Track A Bruin DAC).

**Status:** skeleton — implementation begins Phase 1 per spec §10.
