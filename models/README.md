# models

ML training scripts. Targets: scikit-learn / XGBoost / LightGBM / CatBoost (tabular), Nixtla (time-series), PyMC / NumPyro (probabilistic). MLflow autolog wraps every run; registered models promote staging → production via BentoML build + KServe deploy with shadow traffic.

Spec: §3 (Reference Architecture → ML / Pricing tier), §8 (ML training flow), Appendix A.

**Status:** skeleton — first two models (price-challenge anomaly + fair-value matrix pricing) land Phase 2 per spec §10.
