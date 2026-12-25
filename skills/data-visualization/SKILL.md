---
name: data-visualization
description: Select and review charts for reports, dashboards, and analytics while verifying metric definitions, comparison validity, visual encoding, and accessible alternatives. Use to decide how data should be visualized, catch misleading charts, or design fallbacks; do not use for pure math, raw queries, visual styling alone, or chart-library API syntax lookups.
metadata:
  version: "1.0.0"
---

# Make Every Chart Answer One Question

`ui-design` coordinates overall UI work; this skill does not route back to it. Reuse the project's metric definitions, formatting rules, chart library, and theme. When asked only for chart selection, answer with the recommended chart type, rationale, and caveats — do not generate a page or document by default.

## Verify the Evidence First

Finish this sentence before picking a chart: **Who is comparing what, against which baseline, to make what decision?** From real fields and metric definitions, verify what each row represents, the time window and timezone, active filters, units, aggregation method, and denominator. Note the source and data cutoff; when a critical definition is missing, explain the impact rather than fabricating numbers or conclusions.

- Compare like with like. Compare today through 10:00 against yesterday through 10:00 — not all of yesterday; mark incomplete periods clearly. A rate moving from 20% to 25% is +5 percentage points and +25% relative growth. Never report relative percentage growth from a zero baseline.
- Recompute aggregate rates from additive numerators and denominators under the same scope — never average group percentages. Check deduplication before summing headcounts across groups. Do not sum daily inventory snapshots to claim an end-of-month balance.
- Plot true zeros as zero, leave missing measurements as gaps, label zero-denominator ratios as "N/A", and withhold restricted data. Separate estimates, forecasts, and actuals; draw uncertainty intervals only when supplied by the source or reliably computable.

## Let the Question Choose the Chart

| Question | Recommended form & boundaries |
|---|---|
| Exact lookup or comparing many columns | Use a table with units and clear headers. For a single metric, show the figure with a grounded comparison baseline. |
| Who is higher/lower, and by how much | Sorted bar chart starting at zero (keep natural order if one exists). For subtle differences, a dot plot with clear axis limits may work. |
| When did change happen | Line chart for continuous time; bar/column chart for discrete period totals. Space timestamps accurately and never bridge missing gaps with a line. Label zoomed y-axis ranges explicitly. |
| How parts make up a whole | Stacked percentage bar or composition bar only when categories are mutually exclusive and the whole is well-defined; show totals when comparing groups. Use separate bars for multi-select data instead of forcing 100%. |
| Distribution or relationship | Histogram with documented bin widths for distribution; scatter plot with units and sample scope for correlation — never imply causation. |

Keep units, scales, and series identities consistent across compared objects. When units differ, stack synchronized panels sharing a time axis instead of using dual axes to imply false correlation. When truncating rankings to Top N, state the scope and combine remaining items into "Other" only when mathematically valid.

## Keep the Task Completable Without Seeing the Chart

Make titles name the subject and time window, and tie takeaways back to exact values, baselines, and breakdowns. Pair color with direct labels, line styles, or marker shapes; make hover details reachable by keyboard and touch. Avoid making users tab through every dense data point — provide a navigable equivalent data table with units, timestamps, series, and missing-data notes. On narrow screens, thin axis ticks rather than silently dropping data. If chart rendering fails while data is available, keep the text summary and table.

Drive the chart, summary, and accessible fallback from the same filtered dataset; update them together on filter or drill-down and preserve the back path. Spot-check one raw point, one aggregate, and one edge case to confirm chart, table, tooltip, and narrative agree. On fetch failure, show a recovery path — never render it as "0 for this period".
