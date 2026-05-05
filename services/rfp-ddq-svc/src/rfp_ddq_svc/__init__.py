"""Equinox rfp-ddq-svc — combined DDQ + initial-quote pricing service.

Walking-skeleton expedient that subsumes the production-target ddq-svc and
pricing-svc into a single FastAPI process backed by embedded DuckDB. Per
spec v3 §6 + §11 row 9. Production deployment splits into two services.
"""

__version__ = "0.1.0"
