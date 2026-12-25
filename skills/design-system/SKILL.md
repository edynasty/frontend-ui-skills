---
name: design-system
description: Extract or evolve an existing product's design system by unifying semantic tokens, theme mappings, component variants, and consumer migrations across pages. Use for system audits, consolidating duplicate rules, or changing shared component contracts; do not use for single-page polish, applying existing components as-is, or looking up raw spec numbers.
metadata:
  version: "1.0.0"
---

# Evolve an Existing Design System

`ui-design` coordinates overall UI tasks; this skill does not pick a new visual style or re-route entry points. Reuse the project's design language, naming conventions, theme mechanism, and component library. For analysis-only tasks, return evidence-backed mappings and trade-offs. For implementation tasks, edit the real source of truth and affected consumers — do not generate standalone design docs, start a parallel component library, or introduce a new toolchain by default.

## Trace Where Rules Actually Come From

Trace backward from one typical usage and one maximally divergent usage: page -> shared component and variant -> theme mapping -> source primitive. Separate editable source files, generated outputs, third-party defaults, and local overrides. Check the active theme, scope, and cascade order instead of promoting the most frequent value to a standard.

Separate observations from recommendations. For example: "Both the table header and modal use 12px, but one is inline padding and the other is container padding." Ask: **When theme, density, or state changes, must both change together?** If not, do not merge their semantics. When working from screenshots alone, list candidate relationships only — never claim verified token names, exact source values, or reuse scope.

## Pick the Smallest Layer of Change

| Observation | Action |
|---|---|
| A rule for the same purpose already exists, and the page hardcodes a near-duplicate value | Update the consumer to reference the existing token or component prop, after ruling out intentional exceptions. |
| Multiple places express the same intent and should change together, but lack a shared name | Add a semantic role in the existing theme source and define its mapping for every supported theme. Leave a single local exception local. |
| Structure, behavior, and accessibility semantics match; only size or emphasis differs | Reuse the existing component's variant mechanism with clear defaults, supported states, and mutually exclusive combinations instead of stacking conflicting flags. |
| Appearance matches, but task or behavior differs | Share styling only rather than merging components. For example, a navigation link and a submit button can share emphasis styles while keeping distinct keyboard behavior and semantics. |

Express dependencies using the project's existing layering: **primitive value -> semantic role -> component-specific role (only when needed)**. For example, `action.primary.fill` and `text.link` might both map to `blue.600` in light mode today while mapping separately in dark mode; a link must not depend directly on a button fill token. Add a button-specific role only when buttons genuinely need to vary independently. Example names are illustrative — do not force a third layer into a two-layer system.

## Migrate Safely

1. Trace every consumer of the affected role, distinguishing internal references from public APIs. Do not alter a shared color ramp when changing only one semantic purpose, and do not duplicate full component stylesheets per theme branch.
2. Validate the mapping on a representative component before migrating all call sites in scope. Edit the source of truth and regenerate derived artifacts via the project's build step. Remove deprecated internal definitions once replaced; handle public breaking changes through the project's versioning and deprecation policy rather than silently breaking external consumers.
3. Compare before and after: verify roles resolve in every supported theme with no cycles or accidental fallbacks, foreground/background contrast meets requirements against the actual rendered surface, and focus, selected, disabled, and error states remain distinct. For density or font-size changes, also check long copy, touch targets, and overflow. Keep one unaffected page as a control.

In the delivery summary, state which layer changed, which consumers moved together, which exceptions stayed and why, and what was actually verified — never present source inspection as runtime proof.
