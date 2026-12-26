# Ship Readiness

Audits assign a severity tier to every `fail` finding and produce one ship verdict. `ui-verification` only reproduces and measures without assigning tiers; `ui-animation` review findings map to tiers here.

## Severity Tiers

| Tier | Meaning | Typical examples |
|---|---|---|
| **P0 Blocker** | Users cannot complete the task, data may be corrupted, or a hard accessibility requirement fails | Primary button unclickable or occluded; critical action unreachable by keyboard; invisible text in dark mode; body text contrast < 3:1; missing save/submit feedback causes duplicate submits; horizontal overflow hides content |
| **P1 Serious** | Task is completable but noticeably harder, error-prone, or clearly violates platform language | Body text contrast 3:1–4.5:1; touch target < 44px or desktop target < 24px; breaks existing shell or theme contract; status colors used as decoration; missing loading/empty/error states; animating layout properties causes jank |
| **P2 Moderate** | Confirmed consistency or legibility issue that does not block task completion | Wrong product token used for the same semantics; unintended mixed heights in one toolbar; motion deviates from existing project conventions |
| **P3 Polish** | Minor refinement suggestion | Visual micro-tuning, copy polish, optional motion enhancement |

Rules:

- Aesthetic preferences and unverified mechanical heuristics do not automatically become `fail`. Touch 44×44 and fine-pointer 24×24 are web defaults in CSS pixels, not native macOS point thresholds. Check platform conventions, effective hit areas and applicable exceptions first.
- Motion craft alone never blocks shipping: findings about motion feel only (duration, easing, choreography) cap at `P2`. When motion simultaneously causes functional or accessibility defects (occluding content, blocking interaction, ignoring reduced motion), grade it by that functional or accessibility defect.
- Runtime measurements (`result: reproduced`) do not alter the assigned tier; `unknown` never counts as pass.
- Merge repeated instances of the same issue into one finding listing every location, graded at the highest severity instance.

## Ship Verdicts

| Verdict | Criteria |
|---|---|
| **SHIP** | Critical scope verified; zero `P0` and zero `P1` |
| **SHIP WITH FOLLOW-UPS** | Critical scope verified; zero `P0`; every `P1` has a named owner and remediation plan or explicit user acceptance |
| **BLOCK** | Any `P0`, any unowned/unaccepted `P1`, or critical flow/required measurement unverified (state the missing evidence without fabricating failure) |

Do not output a verdict when running `ui-verification` standalone without audit severity grading.

## Revert on Failed Fix

After applying a fix, rerun the matching check under identical conditions (route, width, theme, data, injected failure, build mode). If it still reproduces (`clearedBy.result: "reproduced"`):

1. Revert the failed fix instead of stacking further changes on top of it;
2. Record why it failed and form a new hypothesis;
3. Apply a different fix and rerun.

Stop tuning after two consecutive rounds without new evidence; step back and re-analyze the design and code.
