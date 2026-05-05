# Operator UI Chart Catalog

**Surface:** Deal Workspace → Pricing tab (Surface 2 in the platform spec)
**Library:** Vega-Altair → Vega-Lite JSON → react-vega in the React shell
**Version:** v1
**Owner:** Selwyn Theo
**Companion file:** `chart_catalog.py` (runnable Python module that produces all specs)

---

## How this catalog is structured

Five charts. For each, this doc gives:

1. **What it shows and when** — UX intent
2. **Data contract** — exact DataFrame columns the chart function expects
3. **Visual encoding** — what each mark, channel, and color means
4. **Design rationale** — why this chart, why these encodings
5. **React integration** — how to embed in the Deal Workspace
6. **Edge cases** — what to handle in the calling code

The Python module is the source of truth. It produces five Vega-Lite JSON specs (`specs/*.vl.json`) that are framework-agnostic — drop them into react-vega, vega-embed, or any Vega-Lite renderer.

---

## Design tokens (mirrored from Tailwind)

These tokens are applied via Altair's `configure()` so every chart looks consistent:

| Token | Hex | Usage |
|---|---|---|
| Navy | `#0B2545` | Primary text, RM-proposal markers, axis titles |
| Teal | `#147A8B` | Recommended values, primary line series |
| Teal light | `#5EAEC0` | Confidence intervals, secondary lines |
| Win green | `#2A9D8F` | Won deals, price-down SHAP contributions |
| Loss red | `#C25450` | Lost deals, price-up SHAP contributions |
| Floor amber | `#E0A24C` | Cost-to-serve floor markers |
| Neutral | `#8A94A6` | Policy ceilings, cost components |
| CI fill | `#D5E8F0` | Confidence interval bands |
| Grid | `#E5E9EE` | Grid lines, axis domains |
| Background | `#FAFAFA` | Chart background |

Fonts: **JetBrains Mono** for axis labels and numerical text; **Source Serif 4** for titles and axis titles. Matches your stated preference for the operator UI.

---

## Chart 1 — Price Band

![Price Band](previews/price_band.png)

### What it shows and when

The headline visualization on the Pricing tab. For each requested service line, shows simultaneously: the model's recommended fee, its 80% confidence interval, the cost-to-serve floor, the policy ceiling, and the RM's currently-proposed fee.

This is the chart the RM looks at most. Five pieces of information per service line in one horizontal lane — comparable to a forest plot but with explicit decision context.

### Data contract

```python
price_band_df = pd.DataFrame([
    {
        "service_line":       "Custody",          # str — sort order: Custody, Asset Servicing, Fund Admin, Middle Office
        "recommended_bps":    3.4,                # float — model recommendation
        "ci_low_bps":         2.8,                # float — 80% CI lower
        "ci_high_bps":        4.1,                # float — 80% CI upper
        "floor_bps":          2.2,                # float — cost-to-serve floor (owner-maintained)
        "policy_ceiling_bps": 5.5,                # float — pricing policy max
        "proposed_bps":       3.6,                # float|None — RM's current proposal
    },
    # ... one row per service line in the requested bundle
])
```

### Visual encoding

| Mark | Encodes | Color |
|---|---|---|
| Horizontal bar (light fill) | `[ci_low_bps, ci_high_bps]` | Teal light |
| Filled circle | `recommended_bps` | Teal, navy stroke |
| Vertical tick (solid) | `floor_bps` | Floor amber |
| Vertical tick (dashed) | `policy_ceiling_bps` | Neutral grey |
| Filled diamond | `proposed_bps` | Navy |

### Design rationale

- **Horizontal layout, not vertical** — RMs read service-line names left-to-right; vertical orientation would force them to scan top-down through the labels.
- **Single fee axis shared across all lines** — lets the RM see at a glance whether one service line is anomalously priced relative to others. Custody and Asset Servicing fees are typically <5 bps; Fund Admin can be 5–12 bps. A common axis surfaces this contrast.
- **CI band, not error bars** — band reads better at the small heights this chart uses (46px per row).
- **Cost floor as solid amber tick** — amber chosen because RMs need to react to it (warning color) but not dramatically (not red); the rule is a constraint, not an error.
- **Policy ceiling as dashed neutral tick** — softer than the cost floor because it's an organizational rule rather than an economic floor.
- **Diamond for RM proposal** — distinct from the recommended-fee circle so the RM can see at a glance whether they're above, below, or on the model's recommendation.

### React integration

```tsx
import { VegaLite } from 'react-vega';
import priceBandSpec from './specs/price_band.vl.json';

function PriceBandChart({ deal, recommendations }) {
  // Build the dataset from server response
  const data = recommendations.map(rec => ({
    service_line:       rec.serviceLine,
    recommended_bps:    rec.recommendedBps,
    ci_low_bps:         rec.ciLowBps,
    ci_high_bps:        rec.ciHighBps,
    floor_bps:          rec.floorBps,
    policy_ceiling_bps: rec.policyCeilingBps,
    proposed_bps:       deal.proposedFees[rec.serviceLine] ?? null,
  }));

  // Inject data into the static spec
  const spec = { ...priceBandSpec, data: { values: data } };

  return <VegaLite spec={spec} actions={false} />;
}
```

### Edge cases

- **No RM proposal yet** — set `proposed_bps` to `null`; the diamond won't render (filtered via `isValid()`).
- **Floor > ceiling** (data error) — chart still renders but indicates a policy bug; surface as a validation error in the React layer before drawing.
- **Single service line** — chart still renders. `alt.Step(46)` keeps row height stable.
- **Recommended fee outside floor/ceiling** — the chart renders honestly; the calling React component should show a warning banner above the chart.

---

## Chart 2 — Comparable Deals Scatter

![Comparable Deals](previews/comparables.png)

### What it shows and when

The Comparables tab. Up to ~80 historical deals in a single scatter, with the current RFP highlighted. RM uses this to anchor their pricing intuition — "deals like this one closed at X bps; we lost the ones we priced above Y."

### Data contract

```python
comparables_df = pd.DataFrame([
    {
        "deal_id":       "D-0042",                       # str — for tooltip
        "aum_usd_m":     4200.0,                         # float — log-scaled x
        "total_fee_bps": 3.6,                            # float — y axis
        "outcome":       "won",                          # str — 'won' | 'lost'
        "competitor":    "State Street",                 # str|None
        "service_lines": "Custody, Fund Admin",          # str — comma-separated
        "similarity":    0.82,                           # float in [0,1] — sizes the marker
        "close_quarter": "2024-Q3",                      # str
    },
    # ... one row per comparable deal
])

current_deal = {
    "aum_usd_m":    4200.0,
    "proposed_bps": 3.8,
}
```

### Visual encoding

| Channel | Encodes | Notes |
|---|---|---|
| X (log scale) | `aum_usd_m` | Log because AUM spans 100M–50B; linear would crush most deals to the left edge |
| Y | `total_fee_bps` | Linear; bps already in a tight range |
| Color | `outcome` | Win green vs loss red — intuitive and accessibility-checked |
| Size | `similarity` | Larger = more similar to current deal |
| Diamond overlay | `current_deal` | Navy, large, with "Current RFP" annotation |

Legend-bound interactive selection: clicking "won" or "lost" in the legend dims the other group to 15% opacity.

### Design rationale

- **Log x-axis** — fund admin deals run from $100M boutiques to $50B sovereign wealth. Linear would put 95% of points in the left third.
- **Size = similarity, not deal value** — the RM cares about "which of these is most like my deal?" not "which is biggest." Big-but-irrelevant deals shouldn't dominate visually.
- **Won/lost color over a single hue gradient** — outcome is the most decision-relevant attribute.
- **Diamond for current deal** — same shape used in the price-band chart for the RM proposal. Visual consistency tells the RM "this is your decision" across charts.
- **Annotation "Current RFP"** — diamonds alone don't carry meaning; the label removes ambiguity.

### React integration

```tsx
import { VegaLite } from 'react-vega';
import comparablesSpec from './specs/comparables.vl.json';

function ComparablesScatter({ deal, comparables }) {
  // The static spec already encodes the current-deal marker as a layer over
  // an embedded current-deal dataset. To make this dynamic, the cleanest path
  // is to override the spec's data values inline:

  const spec = {
    ...comparablesSpec,
    layer: comparablesSpec.layer.map((layer, idx) => {
      if (idx === 0) {
        // First layer is the historical scatter
        return { ...layer, data: { values: comparables } };
      }
      // Subsequent layers (current marker + annotation) reference the current deal
      return { ...layer, data: { values: [{
        aum_usd_m:    deal.aumUsdM,
        proposed_bps: deal.proposedBps,
      }] } };
    }),
  };

  return <VegaLite spec={spec} actions={false} />;
}
```

### Edge cases

- **Fewer than 5 comparables** — chart still renders. Consider showing a "Limited historical data" warning in the React layer if `comparables.length < 5`.
- **No current deal yet** (RM is still entering data) — pass `current_deal: null` to the Python builder; only the historical scatter renders.
- **Similarity all = 1.0** — happens if the similarity model isn't trained yet. All points become large; chart still readable.
- **>5000 rows** — Vega-Altair's default limit. If you ever exceed this in production, pre-aggregate via DuckDB to ~200 most-similar deals before passing to the chart.

---

## Chart 3 — Win Probability Curve

![Win Probability](previews/win_prob.png)

### What it shows and when

Phase 2 capability — driven by the win-probability ML model trained on (deal context, quoted fees, won/lost). The Pricing tab shows this curve and a fee slider; as the RM moves the slider, the navy point walks along the curve and the label updates.

This is the "scenario modeling" surface from the platform spec — visualized.

### Data contract

```python
win_prob_df = pd.DataFrame({
    "fee_bps":       [1.5, 1.6, 1.7, ...],   # float — candidate fee points (typically 50 evenly-spaced)
    "win_prob":      [0.95, 0.94, 0.93, ...], # float in [0,1] — predicted P(win)
    "ci_low":        [0.87, 0.86, 0.85, ...], # float — 80% CI lower
    "ci_high":       [1.00, 1.00, 0.99, ...], # float — 80% CI upper
    "expected_rev":  [0.42, 0.45, 0.48, ...], # float — fee_bps * win_prob, normalized [0,1]
})

proposed_bps = 3.8   # current slider position
floor_bps    = 2.2   # optional — adds amber rule
```

### Visual encoding

| Mark | Encodes | Color |
|---|---|---|
| Area band | `[ci_low, ci_high]` | Teal light, 25% opacity |
| Line | `win_prob` | Teal, monotone interpolation |
| Vertical rule (dashed) | `proposed_bps` | Navy |
| Filled circle | `(proposed_bps, win_prob_at_proposed)` | Navy |
| Text label | "60% at 3.8 bps" | Navy, bold |
| Vertical rule (solid, optional) | `floor_bps` | Floor amber |

### Design rationale

- **Single curve, not multiple service lines** — this chart represents the deal-level total fee. Per-service-line curves would be confusing; the price-band chart already breaks that down.
- **Monotone interpolation** — visually conveys that win prob decreases monotonically as fee increases. Linear would show jagged lines if the model output is noisy at sample points.
- **Inline label, not external legend** — the proposed-fee point is the most important fact in the chart; legends are for differentiating series.
- **Cost floor optional** — only relevant when the RM is testing fees near the floor. Showing it always would clutter the chart for normal scenarios.
- **Y axis fixed `[0, 1]`** — never auto-scale a probability axis; the visual sense of "high P(win)" must mean what the user expects.

### React integration

```tsx
import { VegaLite } from 'react-vega';
import winProbSpec from './specs/win_prob.vl.json';

function WinProbabilityCurve({ curveData, proposedBps, floorBps }) {
  // The static spec embeds proposed_bps and the highlighted point.
  // For interactive slider use, regenerate the spec on each slider change
  // by calling the FastAPI ml-svc which returns a fresh Vega-Lite spec
  // with the new proposed_bps baked in.

  // OR: keep the curve static and overlay the rule + point in React using
  // a separate, lightweight Vega spec that updates on slider input.
  // The second approach is faster (no server round-trip per slider tick).

  const spec = {
    ...winProbSpec,
    layer: winProbSpec.layer.map((layer, idx) => {
      // Layer 0,1 = CI band + curve (use curveData)
      // Layers 2,3,4 = proposed-fee rule + point + label (override with proposedBps)
      if (idx <= 1) return { ...layer, data: { values: curveData } };
      if (idx === 2) return { ...layer, data: { values: [{ fee_bps: proposedBps }] } };
      // Find nearest curve point to proposedBps
      const nearest = curveData.reduce((prev, curr) =>
        Math.abs(curr.fee_bps - proposedBps) < Math.abs(prev.fee_bps - proposedBps) ? curr : prev
      );
      if (idx === 3) return { ...layer, data: { values: [nearest] } };
      if (idx === 4) return { ...layer, data: { values: [{
        ...nearest,
        label: `${(nearest.win_prob * 100).toFixed(0)}% at ${nearest.fee_bps.toFixed(1)} bps`,
      }] } };
      return layer;
    }),
  };

  return <VegaLite spec={spec} actions={false} />;
}
```

### Edge cases

- **Model not yet trained (Phase 1)** — don't render this chart. Show a placeholder: "Win-probability model not yet available — see Comparables tab for historical context."
- **Curve is not monotonic** (model is noisy) — flag as a model-quality issue; the chart will still render but the interpretation breaks.
- **`proposed_bps` outside the curve domain** — clamp the highlight to the nearest endpoint and warn in React.
- **CI band crosses 0 or 1** — clip to `[0, 1]` (already done in demo data); a model that predicts >1 or <0 has a bug.

---

## Chart 4 — SHAP Attribution

![SHAP Attribution](previews/shap.png)

### What it shows and when

Below the Win Probability curve. Answers the question every RM (and Pricing Desk approver) asks: **"Why did the model recommend this price?"**

For SR 11-7 model risk and for general explainability, this is non-optional.

### Data contract

```python
shap_df = pd.DataFrame([
    {
        "feature":       "Complexity: derivatives, illiquid",  # str — human-readable
        "shap_value":    0.7,                                  # float — bps; positive = pushed price up
        "feature_value": "High",                               # str — actual feature value
    },
    # ... typically ~20 features; chart shows top 8 by |shap_value|
])

base_value_bps = 4.5  # E[y] before features applied (model's expected value)
```

### Visual encoding

| Channel | Encodes |
|---|---|
| X | `shap_value` — diverging around 0 |
| Y | `feature` (sorted by `|shap_value|`, descending) |
| Color | Conditional: red if `shap_value > 0`, green if `< 0` |
| Tooltip | Shows feature name, value, signed contribution |

### Design rationale

- **Diverging x-axis around 0** — makes the sign of contribution immediately readable.
- **Red = pushed price up, green = pushed price down** — counterintuitive at first (red usually = bad), but here it matches the framing for prospects: red is "more expensive for them, harder to win."
- **Top 8 features only** — SHAP often produces 30+ features with non-zero contributions; showing all of them dilutes the signal. Top 8 by absolute value retains explanation power without overwhelming.
- **Subtitle gives base price** — without this, the chart is meaningless. Recommended price = base value + sum of all SHAP contributions.
- **Feature values in the human-readable column** — "Prospect AUM ($4.2B)" not "feature_42 = 4200000000". Make features speak the RM's language.

### React integration

```tsx
import { VegaLite } from 'react-vega';
import shapSpec from './specs/shap.vl.json';

function ShapAttribution({ shapValues, baseValueBps }) {
  const spec = {
    ...shapSpec,
    data: { values: shapValues },
    title: {
      ...shapSpec.title,
      subtitle: `Base price: ${baseValueBps.toFixed(1)} bps · ` +
                'red = pushed price up, green = pushed price down',
    },
  };
  return <VegaLite spec={spec} actions={false} />;
}
```

### Edge cases

- **SHAP unavailable** (e.g., model is a simple linear regression with permutation importance instead) — substitute with permutation importance; the chart contract is the same shape.
- **All SHAP values near 0** — surfaces a model quality problem; chart will render with very short bars.
- **Feature names with code-style identifiers** — invest in a feature-name dictionary so users see human text. The Cost-to-Serve Studio's capability flags should map directly to readable names.
- **>20 features all with similar |shap_value|** — model has too many low-importance features. Take top 8; the chart will still tell the right story, but consider feature selection on the model side.

---

## Chart 5 — Fee Composition Bar

![Fee Composition](previews/fee_comp.png)

### What it shows and when

The Pricing tab, beneath the price-band chart. Shows the RM's current proposed total fee broken into cost-to-serve and margin per service line. Answers: "Where is the margin coming from?"

### Data contract

```python
fee_comp_df = pd.DataFrame([
    {
        "service_line":  "Custody",   # str
        "component_bps": 3.6,         # float — total proposed fee
        "cost_bps":      2.2,         # float — owner-maintained cost
        "margin_bps":    1.4,         # float — derived: component_bps - cost_bps
    },
    # ... one row per service line
])
```

### Visual encoding

| Mark | Encodes | Color |
|---|---|---|
| Stacked bar segment 1 | `cost_bps` | Neutral grey |
| Stacked bar segment 2 | `margin_bps` | Teal |
| Y axis | `service_line` | Same sort as price-band chart |

### Design rationale

- **Stacked, not grouped** — total fee is the meaningful sum; stacking shows how it decomposes.
- **Cost first, margin second** — visual reading order (left to right) mirrors economic reading order (cost is the foundation, margin is built on top).
- **Same service-line sort as price-band chart** — RM scans the two charts together; consistent sort prevents cognitive overhead.
- **Neutral grey for cost** — cost is "table stakes"; not a thing the RM optimizes day-to-day. Margin is teal to draw the eye to the actionable component.
- **Negative margin** would render to the left of zero — surfaces below-floor pricing immediately; the calling React component should already be showing a policy violation banner in that case.

### React integration

```tsx
import { VegaLite } from 'react-vega';
import feeCompSpec from './specs/fee_comp.vl.json';

function FeeCompositionBar({ recommendations }) {
  // Pivot to long form for stacking — Vega-Lite spec expects this shape:
  const data = recommendations.flatMap(rec => [
    { service_line: rec.serviceLine, part: 'cost_bps',   bps: rec.costBps,   part_label: 'Cost-to-serve' },
    { service_line: rec.serviceLine, part: 'margin_bps', bps: rec.marginBps, part_label: 'Margin' },
  ]);
  const spec = { ...feeCompSpec, data: { values: data } };
  return <VegaLite spec={spec} actions={false} />;
}
```

### Edge cases

- **Margin is negative** (RM is below cost floor) — segment renders to the left of zero. Add a clear policy-violation banner in React; the chart alone is too subtle.
- **Cost = 0** (cost model not yet maintained for this service line) — full bar is teal margin. The Cost-to-Serve Studio's freshness dashboard should be flagging this; surface a "stale cost model" warning in the calling React component.
- **All zeros** — service line was selected but no fee proposed yet. Render the bar as 0-width (Vega-Lite handles this); consider showing a placeholder.

---

## Bringing it together — full Pricing tab layout

Suggested vertical stacking on the Pricing tab:

```
+---------------------------------------------------------------+
| [Service-bundle selector + RM-fee inputs]                     |
+---------------------------------------------------------------+
| Chart 1 — Price Band (per service line)                       |
+---------------------------------------------------------------+
| Chart 5 — Fee Composition (cost vs margin per line)           |
+---------------------------------------------------------------+
| Chart 3 — Win Probability Curve (Phase 2+)                    |
| Chart 4 — SHAP Attribution     (Phase 2+, side-by-side)       |
+---------------------------------------------------------------+
| Chart 2 — Comparable Deals Scatter                            |
+---------------------------------------------------------------+
```

This sequence walks the RM from the headline ("here's the recommendation") through the structure ("here's how it decomposes") through the rationale ("here's why and what happens if I move it") to the context ("here's how this fits historical deals"). It's the order of questions an RM actually asks.

---

## Operational notes

### Performance

All five charts are well under the 5,000-row Vega-Altair default. The largest (comparables scatter) is at most ~200 historical deals. No need for VegaFusion at this catalog's scope.

If the comparables dataset grows beyond 1,000 rows in production:
1. Pre-aggregate via DuckDB on the server (top-N by similarity).
2. If you must show all rows, add VegaFusion (server-side aggregation for Altair) — Apache 2.0, drop-in.

### Bruin DAC compatibility

These specs are pure Vega-Lite JSON, which means they also drop into Bruin DAC dashboards with minimal modification. The same `price_band.vl.json` could power the operator UI's Pricing tab AND a sales-leadership dashboard in DAC showing aggregate price-band distributions. The contract is:

- **Operator UI:** dynamic data per RFP, embedded via react-vega
- **Bruin DAC dashboard:** aggregate data via Cube, embedded via DAC's built-in Vega-Lite renderer

Define the visual encoding once, vary the data source.

### Theme switching

The `theme="light"` parameter in every function is the hook for adding a dark theme later (Studio surfaces preferred dark). Don't ship dark theme yet — your stated preference for the operator UI is light.

### Testing

Each chart function in `chart_catalog.py` is pure (DataFrame in, Chart out). Unit-testable with:

```python
def test_price_band_renders():
    df = demo_data()["price_band"]
    chart = price_band_chart(df)
    spec = chart.to_dict()
    assert spec["title"] == "Recommended Price Band by Service Line"
    assert len(spec["layer"]) == 5  # CI, point, floor, ceiling, proposed
```

Visual regression tests via `chart.save("snapshot.png")` and image diffing.

---

## Files in this delivery

| File | Purpose |
|---|---|
| `chart_catalog.py` | Runnable Python module — source of truth for all chart specs |
| `specs/price_band.vl.json` | Static Vega-Lite spec for the price-band chart |
| `specs/comparables.vl.json` | Static Vega-Lite spec for the comparables scatter |
| `specs/win_prob.vl.json` | Static Vega-Lite spec for the win-probability curve |
| `specs/shap.vl.json` | Static Vega-Lite spec for the SHAP attribution chart |
| `specs/fee_comp.vl.json` | Static Vega-Lite spec for the fee-composition bar |
| `previews/*.png` | Rendered preview of each chart at 120 ppi for review |

To regenerate everything: `python chart_catalog.py` from the catalog directory (requires `altair`, `pandas`, `vl-convert-python`).

---

## Suggested expansion prompts for Claude

- "Add a sixth chart for win-rate-by-RM heatmap (rows = RMs, columns = quarter, color = win rate)."
- "Adapt all five charts to a dark theme suitable for the Studio surfaces."
- "Generate a Storybook stories file showing each chart with three data scenarios (sparse, normal, edge-case)."
- "Specify the React component wrappers around each chart with TypeScript types matching the data contracts."
- "Build the Bruin DAC dashboard that uses Chart 1 (price band) at the aggregate level — distributions of recommended-vs-quoted across all open RFPs."
- "Write the visual regression test suite using image diffing."
- "Design Chart 6: a small-multiples grid of comparable-deal scatters split by service line."
