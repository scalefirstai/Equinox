"""
BNY Pricing Analytics — Operator UI Chart Catalog
==================================================

Vega-Altair chart specs for the Deal Workspace Pricing tab.

Each function returns an Altair Chart object. Call .to_dict() for the
Vega-Lite JSON spec that you embed in the React UI via react-vega
or vega-embed.

Conventions used across all charts:
  - Light theme, navy/teal palette, JetBrains Mono labels (per design tokens)
  - Tidy data input: every chart takes a DataFrame, never wide-format
  - Tooltips show formatted basis-points, dollars, percentages
  - All charts are <= 5000 rows; for larger, pre-aggregate via DuckDB or use VegaFusion

Charts in this catalog:
  1. price_band_chart          — Recommended fee + CI + floor + RM proposal per service line
  2. comparable_deals_scatter  — Historical deals by size vs bps, won/lost colored
  3. win_probability_curve     — P(win) vs proposed fee with current point highlighted
  4. shap_attribution_chart    — Per-feature contribution to recommended price
  5. fee_composition_bar       — Stacked composition of total proposed fee by service line

Each chart function takes a `theme` parameter ('light' default; 'dark' available
for Studio surfaces).
"""

from __future__ import annotations

import altair as alt
import pandas as pd

# ---------------------------------------------------------------------------
# Design tokens (mirror the Tailwind tokens used in the React shell)
# ---------------------------------------------------------------------------

NAVY = "#0B2545"
TEAL = "#147A8B"
TEAL_LIGHT = "#5EAEC0"
NAVY_LIGHT = "#3D5A80"
WIN_GREEN = "#2A9D8F"
LOSS_RED = "#C25450"
NEUTRAL = "#8A94A6"
FLOOR_AMBER = "#E0A24C"
CI_FILL = "#D5E8F0"  # teal_light at low alpha
GRID = "#E5E9EE"
TEXT = "#1A1A1A"
BG = "#FAFAFA"

LIGHT_CONFIG = {
    "background": BG,
    "view": {"stroke": "transparent"},
    "axis": {
        "labelColor": TEXT,
        "titleColor": NAVY,
        "labelFont": "JetBrains Mono, Consolas, monospace",
        "titleFont": "Source Serif 4, Georgia, serif",
        "labelFontSize": 11,
        "titleFontSize": 12,
        "titleFontWeight": 600,
        "gridColor": GRID,
        "domainColor": GRID,
        "tickColor": GRID,
    },
    "legend": {
        "labelColor": TEXT,
        "titleColor": NAVY,
        "labelFont": "JetBrains Mono, Consolas, monospace",
        "titleFont": "Source Serif 4, Georgia, serif",
    },
    "title": {
        "color": NAVY,
        "font": "Source Serif 4, Georgia, serif",
        "fontSize": 14,
        "fontWeight": 600,
        "anchor": "start",
    },
}


def _apply_theme(chart: alt.Chart, theme: str = "light") -> alt.Chart:
    """Apply BNY theme to any chart."""
    if theme == "light":
        return chart.configure(**LIGHT_CONFIG)
    # dark theme can be added later for Studio surfaces
    return chart


# ===========================================================================
# 1. PRICE-BAND CHART
# ===========================================================================

def price_band_chart(
    data: pd.DataFrame,
    title: str = "Recommended Price Band by Service Line",
    theme: str = "light",
) -> alt.Chart:
    """
    Price-band visualization for the Pricing tab.

    Shows, per service line:
      - Confidence interval (band) of model recommendation
      - Recommended fee (point)
      - Cost-to-serve floor (rule)
      - Policy ceiling (rule, dashed)
      - RM's proposed fee (diamond marker)

    Expected DataFrame columns:
      service_line       (str)   — Custody, Asset Servicing, Fund Admin, Middle Office
      recommended_bps    (float) — model recommended fee in bps
      ci_low_bps         (float) — lower bound of 80% CI
      ci_high_bps        (float) — upper bound of 80% CI
      floor_bps          (float) — cost-to-serve floor
      policy_ceiling_bps (float) — pricing-policy max
      proposed_bps       (float) — RM's currently proposed fee (nullable)
    """

    base = alt.Chart(data).encode(
        y=alt.Y(
            "service_line:N",
            title=None,
            sort=["Custody", "Asset Servicing", "Fund Admin", "Middle Office"],
            axis=alt.Axis(labelLimit=200, labelPadding=10),
        ),
    )

    # 80% confidence interval as a horizontal band
    ci_band = base.mark_bar(
        height=14,
        color=CI_FILL,
        opacity=0.9,
    ).encode(
        x=alt.X("ci_low_bps:Q", title="Fee (basis points)", scale=alt.Scale(zero=False)),
        x2="ci_high_bps:Q",
        tooltip=[
            alt.Tooltip("service_line:N", title="Service line"),
            alt.Tooltip("ci_low_bps:Q", title="CI low",  format=".1f"),
            alt.Tooltip("ci_high_bps:Q", title="CI high", format=".1f"),
        ],
    )

    # Recommended point
    rec_point = base.mark_point(
        size=180,
        filled=True,
        color=TEAL,
        stroke=NAVY,
        strokeWidth=1.5,
    ).encode(
        x="recommended_bps:Q",
        tooltip=[
            alt.Tooltip("service_line:N", title="Service line"),
            alt.Tooltip("recommended_bps:Q", title="Recommended", format=".1f"),
        ],
    )

    # Cost floor as a vertical tick
    floor_rule = base.mark_tick(
        thickness=3,
        size=22,
        color=FLOOR_AMBER,
    ).encode(
        x="floor_bps:Q",
        tooltip=[
            alt.Tooltip("service_line:N", title="Service line"),
            alt.Tooltip("floor_bps:Q", title="Cost floor", format=".1f"),
        ],
    )

    # Policy ceiling as a dashed tick
    ceiling_rule = base.mark_tick(
        thickness=2,
        size=22,
        color=NEUTRAL,
        strokeDash=[3, 3],
    ).encode(
        x="policy_ceiling_bps:Q",
        tooltip=[
            alt.Tooltip("service_line:N", title="Service line"),
            alt.Tooltip("policy_ceiling_bps:Q", title="Policy ceiling", format=".1f"),
        ],
    )

    # RM proposed fee — diamond marker (only shows where non-null)
    proposed = base.transform_filter(
        "isValid(datum.proposed_bps)"
    ).mark_point(
        shape="diamond",
        size=200,
        filled=True,
        color=NAVY,
        stroke="white",
        strokeWidth=2,
    ).encode(
        x="proposed_bps:Q",
        tooltip=[
            alt.Tooltip("service_line:N", title="Service line"),
            alt.Tooltip("proposed_bps:Q", title="Your proposal", format=".1f"),
        ],
    )

    chart = (ci_band + rec_point + floor_rule + ceiling_rule + proposed).properties(
        title=title,
        width=600,
        height=alt.Step(46),
    )

    return _apply_theme(chart, theme)


# ===========================================================================
# 2. COMPARABLE-DEALS SCATTER
# ===========================================================================

def comparable_deals_scatter(
    data: pd.DataFrame,
    current_deal: dict | None = None,
    title: str = "Comparable Historical Deals",
    theme: str = "light",
) -> alt.Chart:
    """
    Scatter of historical comparable deals.

    Expected DataFrame columns:
      deal_id        (str)
      aum_usd_m      (float) — prospect AUM in millions
      total_fee_bps  (float) — quoted fee in bps
      outcome        (str)   — 'won' | 'lost'
      competitor     (str)   — competitor name (nullable)
      service_lines  (str)   — comma-separated service lines
      similarity     (float) — 0..1 similarity score to current deal
      close_quarter  (str)   — e.g. '2024-Q3'

    `current_deal` is an optional dict with keys aum_usd_m, proposed_bps —
    plotted as a navy diamond to anchor the RM's view.
    """

    selection = alt.selection_point(fields=["outcome"], bind="legend")

    base = alt.Chart(data).encode(
        x=alt.X(
            "aum_usd_m:Q",
            title="Prospect AUM ($M)",
            scale=alt.Scale(type="log", zero=False, padding=12),
            axis=alt.Axis(format="~s"),
        ),
        y=alt.Y(
            "total_fee_bps:Q",
            title="Quoted fee (bps)",
            scale=alt.Scale(zero=False, padding=12),
        ),
        color=alt.Color(
            "outcome:N",
            scale=alt.Scale(
                domain=["won", "lost"],
                range=[WIN_GREEN, LOSS_RED],
            ),
            legend=alt.Legend(title="Outcome", orient="top-right"),
        ),
        size=alt.Size(
            "similarity:Q",
            scale=alt.Scale(range=[60, 360], domain=[0, 1]),
            legend=alt.Legend(title="Similarity", orient="top-right"),
        ),
        opacity=alt.condition(selection, alt.value(0.85), alt.value(0.15)),
        tooltip=[
            alt.Tooltip("deal_id:N", title="Deal"),
            alt.Tooltip("aum_usd_m:Q", title="AUM ($M)", format=",.0f"),
            alt.Tooltip("total_fee_bps:Q", title="Fee (bps)", format=".1f"),
            alt.Tooltip("outcome:N", title="Outcome"),
            alt.Tooltip("competitor:N", title="Competitor"),
            alt.Tooltip("service_lines:N", title="Service lines"),
            alt.Tooltip("similarity:Q", title="Similarity", format=".0%"),
            alt.Tooltip("close_quarter:N", title="Closed"),
        ],
    )

    points = base.mark_point(filled=True, stroke="white", strokeWidth=0.8).add_params(selection)

    layers = [points]

    # Highlight the current deal if provided
    if current_deal is not None:
        current_df = pd.DataFrame([current_deal])
        current_marker = (
            alt.Chart(current_df)
            .mark_point(
                shape="diamond",
                size=400,
                filled=True,
                color=NAVY,
                stroke="white",
                strokeWidth=2.5,
            )
            .encode(
                x="aum_usd_m:Q",
                y="proposed_bps:Q",
                tooltip=[
                    alt.Tooltip("aum_usd_m:Q", title="Your AUM ($M)", format=",.0f"),
                    alt.Tooltip("proposed_bps:Q", title="Your proposal (bps)", format=".1f"),
                ],
            )
        )
        # Annotation label
        annotation = (
            alt.Chart(current_df)
            .mark_text(
                align="left",
                dx=12,
                dy=-12,
                fontWeight=600,
                color=NAVY,
                fontSize=11,
            )
            .encode(
                x="aum_usd_m:Q",
                y="proposed_bps:Q",
                text=alt.value("Current RFP"),
            )
        )
        layers += [current_marker, annotation]

    chart = alt.layer(*layers).properties(title=title, width=600, height=420)
    return _apply_theme(chart, theme)


# ===========================================================================
# 3. WIN-PROBABILITY CURVE
# ===========================================================================

def win_probability_curve(
    data: pd.DataFrame,
    proposed_bps: float,
    floor_bps: float | None = None,
    title: str = "Win Probability vs Proposed Fee",
    theme: str = "light",
) -> alt.Chart:
    """
    Win-probability curve from EconML / XGBoost output.

    Expected DataFrame columns:
      fee_bps      (float) — candidate fee point
      win_prob     (float) — predicted P(win) in [0,1]
      ci_low       (float) — 80% CI lower bound
      ci_high      (float) — 80% CI upper bound
      expected_rev (float) — fee_bps * win_prob (expected value, normalized)

    proposed_bps locks the position of the highlight; the front-end updates
    this on slider input and re-renders.
    """

    base = alt.Chart(data)

    # Confidence band
    ci_band = base.mark_area(
        opacity=0.25,
        color=TEAL_LIGHT,
    ).encode(
        x=alt.X("fee_bps:Q", title="Proposed fee (bps)", scale=alt.Scale(zero=False)),
        y=alt.Y("ci_low:Q", title="P(win)", scale=alt.Scale(domain=[0, 1])),
        y2="ci_high:Q",
    )

    # Win-prob line
    line = base.mark_line(
        color=TEAL,
        strokeWidth=2.5,
        interpolate="monotone",
    ).encode(
        x="fee_bps:Q",
        y=alt.Y("win_prob:Q", scale=alt.Scale(domain=[0, 1])),
        tooltip=[
            alt.Tooltip("fee_bps:Q", title="Fee (bps)", format=".1f"),
            alt.Tooltip("win_prob:Q", title="P(win)", format=".0%"),
            alt.Tooltip("ci_low:Q", title="CI low", format=".0%"),
            alt.Tooltip("ci_high:Q", title="CI high", format=".0%"),
            alt.Tooltip("expected_rev:Q", title="Expected value (norm.)", format=".2f"),
        ],
    )

    # Vertical rule at proposed fee
    proposed_rule = (
        alt.Chart(pd.DataFrame({"fee_bps": [proposed_bps]}))
        .mark_rule(color=NAVY, strokeWidth=2, strokeDash=[4, 3])
        .encode(x="fee_bps:Q")
    )

    # Point at intersection of proposed fee and curve (interpolated)
    nearest = data.iloc[(data["fee_bps"] - proposed_bps).abs().argmin()]
    intersect_df = pd.DataFrame(
        {
            "fee_bps": [nearest["fee_bps"]],
            "win_prob": [nearest["win_prob"]],
        }
    )
    intersect_point = (
        alt.Chart(intersect_df)
        .mark_point(
            size=200,
            filled=True,
            color=NAVY,
            stroke="white",
            strokeWidth=2,
        )
        .encode(
            x="fee_bps:Q",
            y="win_prob:Q",
            tooltip=[
                alt.Tooltip("fee_bps:Q", title="Your fee (bps)", format=".1f"),
                alt.Tooltip("win_prob:Q", title="P(win) at this fee", format=".0%"),
            ],
        )
    )

    # Annotation showing the win-prob at the proposed point
    label_df = pd.DataFrame(
        {
            "fee_bps": [nearest["fee_bps"]],
            "win_prob": [nearest["win_prob"]],
            "label": [f"{nearest['win_prob']:.0%} at {nearest['fee_bps']:.1f} bps"],
        }
    )
    label = (
        alt.Chart(label_df)
        .mark_text(
            align="left",
            dx=10,
            dy=-12,
            fontWeight=600,
            color=NAVY,
            fontSize=11,
        )
        .encode(x="fee_bps:Q", y="win_prob:Q", text="label:N")
    )

    layers = [ci_band, line, proposed_rule, intersect_point, label]

    # Floor rule, optional
    if floor_bps is not None:
        floor_rule = (
            alt.Chart(pd.DataFrame({"fee_bps": [floor_bps]}))
            .mark_rule(color=FLOOR_AMBER, strokeWidth=2)
            .encode(x="fee_bps:Q")
        )
        floor_label = (
            alt.Chart(pd.DataFrame({"fee_bps": [floor_bps], "y": [0.05]}))
            .mark_text(
                align="left",
                dx=6,
                dy=0,
                fontSize=10,
                color=FLOOR_AMBER,
                fontWeight=600,
            )
            .encode(x="fee_bps:Q", y="y:Q", text=alt.value("Cost floor"))
        )
        layers += [floor_rule, floor_label]

    chart = alt.layer(*layers).properties(title=title, width=620, height=320)
    return _apply_theme(chart, theme)


# ===========================================================================
# 4. SHAP ATTRIBUTION CHART
# ===========================================================================

def shap_attribution_chart(
    data: pd.DataFrame,
    base_value_bps: float,
    title: str = "Why this price was recommended (top features)",
    theme: str = "light",
) -> alt.Chart:
    """
    Diverging horizontal bar of SHAP values for the recommended price.

    Expected DataFrame columns:
      feature       (str)   — human-readable feature name
      shap_value    (float) — contribution in bps; positive = pushed price up
      feature_value (str)   — the actual value of the feature, for tooltip

    base_value_bps is the model's expected value (E[y]) before features
    are applied. Shown as a subtitle.
    """

    # Sort by abs value, take top 8
    df = data.assign(abs_shap=data["shap_value"].abs()).sort_values(
        "abs_shap", ascending=False
    ).head(8)

    chart = (
        alt.Chart(df)
        .mark_bar(stroke="white", strokeWidth=0.8)
        .encode(
            x=alt.X(
                "shap_value:Q",
                title="Contribution to recommended fee (bps)",
                scale=alt.Scale(zero=True),
            ),
            y=alt.Y(
                "feature:N",
                sort=alt.SortField("abs_shap", order="descending"),
                title=None,
                axis=alt.Axis(labelLimit=240),
            ),
            color=alt.condition(
                "datum.shap_value > 0",
                alt.value(LOSS_RED),  # positive = pushes price up = costs the prospect
                alt.value(WIN_GREEN),  # negative = pushes price down
            ),
            tooltip=[
                alt.Tooltip("feature:N", title="Feature"),
                alt.Tooltip("feature_value:N", title="Value"),
                alt.Tooltip("shap_value:Q", title="Contribution (bps)", format="+.2f"),
            ],
        )
        .properties(
            title={
                "text": title,
                "subtitle": f"Base price: {base_value_bps:.1f} bps · "
                            "red = pushed price up, green = pushed price down",
            },
            width=560,
            height=alt.Step(28),
        )
    )

    return _apply_theme(chart, theme)


# ===========================================================================
# 5. FEE COMPOSITION BAR
# ===========================================================================

def fee_composition_bar(
    data: pd.DataFrame,
    title: str = "Total Fee Composition by Service Line",
    theme: str = "light",
) -> alt.Chart:
    """
    Stacked horizontal bar of total proposed fee, broken down by service-line
    component. Useful for the RM to see how each line contributes.

    Expected DataFrame columns:
      service_line   (str)
      component_bps  (float) — fee contribution in bps
      cost_bps       (float) — owner-maintained cost portion
      margin_bps     (float) — component_bps - cost_bps

    Renders one bar with each service line as a stacked segment.
    """

    # Pivot to long form for stacking by component
    long_df = pd.melt(
        data,
        id_vars=["service_line"],
        value_vars=["cost_bps", "margin_bps"],
        var_name="part",
        value_name="bps",
    )
    long_df["part_label"] = long_df["part"].map(
        {"cost_bps": "Cost-to-serve", "margin_bps": "Margin"}
    )

    chart = (
        alt.Chart(long_df)
        .mark_bar(stroke="white", strokeWidth=1.2)
        .encode(
            x=alt.X(
                "sum(bps):Q",
                title="Fee (bps)",
                stack="zero",
            ),
            y=alt.Y(
                "service_line:N",
                title=None,
                sort=["Custody", "Asset Servicing", "Fund Admin", "Middle Office"],
                axis=alt.Axis(labelLimit=200),
            ),
            color=alt.Color(
                "part_label:N",
                scale=alt.Scale(
                    domain=["Cost-to-serve", "Margin"],
                    range=[NEUTRAL, TEAL],
                ),
                legend=alt.Legend(title=None, orient="top"),
            ),
            order=alt.Order("part_label:N", sort="ascending"),
            tooltip=[
                alt.Tooltip("service_line:N", title="Service line"),
                alt.Tooltip("part_label:N", title="Component"),
                alt.Tooltip("bps:Q", title="bps", format=".1f"),
            ],
        )
        .properties(title=title, width=560, height=alt.Step(36))
    )

    return _apply_theme(chart, theme)


# ===========================================================================
# DEMO DATA + RENDER ALL CHARTS
# ===========================================================================

def demo_data() -> dict[str, pd.DataFrame]:
    """Realistic-ish demo data for all five charts."""

    price_band_df = pd.DataFrame(
        [
            {"service_line": "Custody",         "recommended_bps": 3.4, "ci_low_bps": 2.8, "ci_high_bps": 4.1, "floor_bps": 2.2, "policy_ceiling_bps": 5.5, "proposed_bps": 3.6},
            {"service_line": "Asset Servicing", "recommended_bps": 1.9, "ci_low_bps": 1.5, "ci_high_bps": 2.4, "floor_bps": 1.1, "policy_ceiling_bps": 3.5, "proposed_bps": 2.0},
            {"service_line": "Fund Admin",      "recommended_bps": 7.5, "ci_low_bps": 6.2, "ci_high_bps": 8.8, "floor_bps": 5.0, "policy_ceiling_bps": 12.0,"proposed_bps": 7.0},
            {"service_line": "Middle Office",   "recommended_bps": 4.2, "ci_low_bps": 3.5, "ci_high_bps": 4.9, "floor_bps": 2.8, "policy_ceiling_bps": 6.5, "proposed_bps": 4.5},
        ]
    )

    import numpy as np
    rng = np.random.default_rng(42)
    n_deals = 80
    aums = 10 ** rng.uniform(2.0, 4.7, n_deals)  # 100M to 50B
    fees = 4.5 + rng.normal(0, 1.4, n_deals) - 0.3 * np.log10(aums)
    outcomes = rng.choice(["won", "lost"], size=n_deals, p=[0.55, 0.45])
    competitors = rng.choice(["State Street", "Northern Trust", "JPM", "Citco", "—"], size=n_deals, p=[0.25, 0.25, 0.2, 0.15, 0.15])
    similarity = rng.beta(2.5, 1.5, n_deals)
    quarters = rng.choice(["2024-Q1", "2024-Q2", "2024-Q3", "2024-Q4", "2025-Q1", "2025-Q2"], size=n_deals)
    service_combos = ["Custody, Fund Admin", "Custody only", "Fund Admin, Asset Servicing", "Full stack", "Asset Servicing only"]
    service_lines = rng.choice(service_combos, size=n_deals)

    comparables_df = pd.DataFrame(
        {
            "deal_id": [f"D-{i:04d}" for i in range(n_deals)],
            "aum_usd_m": aums,
            "total_fee_bps": fees.clip(min=0.8),
            "outcome": outcomes,
            "competitor": competitors,
            "service_lines": service_lines,
            "similarity": similarity,
            "close_quarter": quarters,
        }
    )

    current_deal = {"aum_usd_m": 4200.0, "proposed_bps": 3.8}

    fee_grid = np.linspace(1.5, 8.0, 50)
    # Sigmoid-ish win prob: high at low fee, low at high fee
    win_prob = 1 / (1 + np.exp(1.6 * (fee_grid - 4.0)))
    ci_low = (win_prob - 0.08).clip(0, 1)
    ci_high = (win_prob + 0.08).clip(0, 1)
    expected_rev = fee_grid * win_prob / (fee_grid * win_prob).max()

    win_prob_df = pd.DataFrame(
        {
            "fee_bps": fee_grid,
            "win_prob": win_prob,
            "ci_low": ci_low,
            "ci_high": ci_high,
            "expected_rev": expected_rev,
        }
    )

    shap_df = pd.DataFrame(
        [
            {"feature": "Prospect AUM ($4.2B)",            "shap_value": -0.6, "feature_value": "$4.2B"},
            {"feature": "Asset mix: 60% fixed income",     "shap_value":  0.3, "feature_value": "60% FI"},
            {"feature": "Jurisdictions: 4",                "shap_value":  0.5, "feature_value": "4 jurisdictions"},
            {"feature": "Existing client relationship",    "shap_value": -0.4, "feature_value": "Yes"},
            {"feature": "Recent comp loss to State Street","shap_value": -0.3, "feature_value": "$3.2B deal Q1"},
            {"feature": "Service bundle: Custody+FA",      "shap_value":  0.2, "feature_value": "Custody, Fund Admin"},
            {"feature": "Complexity: derivatives, illiquid","shap_value":  0.7,"feature_value": "High"},
            {"feature": "Year-end push (Dec)",             "shap_value": -0.15,"feature_value": "Dec window"},
            {"feature": "Prospect tenure < 3 yrs",         "shap_value":  0.1, "feature_value": "1 yr"},
        ]
    )

    fee_comp_df = pd.DataFrame(
        [
            {"service_line": "Custody",         "component_bps": 3.6, "cost_bps": 2.2, "margin_bps": 1.4},
            {"service_line": "Asset Servicing", "component_bps": 2.0, "cost_bps": 1.1, "margin_bps": 0.9},
            {"service_line": "Fund Admin",      "component_bps": 7.0, "cost_bps": 5.0, "margin_bps": 2.0},
            {"service_line": "Middle Office",   "component_bps": 4.5, "cost_bps": 2.8, "margin_bps": 1.7},
        ]
    )

    return {
        "price_band": price_band_df,
        "comparables": comparables_df,
        "current_deal": current_deal,
        "win_prob": win_prob_df,
        "shap": shap_df,
        "fee_comp": fee_comp_df,
    }


def render_all() -> dict[str, dict]:
    """Build every chart and return their Vega-Lite JSON specs."""
    d = demo_data()
    charts = {
        "price_band":   price_band_chart(d["price_band"]),
        "comparables":  comparable_deals_scatter(d["comparables"], current_deal=d["current_deal"]),
        "win_prob":     win_probability_curve(d["win_prob"], proposed_bps=3.8, floor_bps=2.2),
        "shap":         shap_attribution_chart(d["shap"], base_value_bps=4.5),
        "fee_comp":     fee_composition_bar(d["fee_comp"]),
    }
    return {name: chart.to_dict() for name, chart in charts.items()}


if __name__ == "__main__":
    import json
    import os
    out_dir = "/home/claude/work/specs"
    os.makedirs(out_dir, exist_ok=True)

    specs = render_all()
    for name, spec in specs.items():
        with open(f"{out_dir}/{name}.vl.json", "w") as f:
            json.dump(spec, f, indent=2)
        print(f"  wrote {name}.vl.json  ({len(json.dumps(spec))} bytes)")
    print(f"\nTotal: {len(specs)} chart specs in {out_dir}")
