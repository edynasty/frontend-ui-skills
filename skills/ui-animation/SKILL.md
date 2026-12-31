---
name: ui-animation
description: Design, implement, review or measure UI motion (动效、跟手、阻尼). Use for micro-interactions, animated counters, springs, gestures, scroll effects, seekable product demos, matching recorded easing, sparse interface sounds or finding animation opportunities. Not for general page styling or video editing.
metadata:
  version: "1.0.0"
---

# UI Animation

- **IS:** designing, implementing, reviewing, debugging UI motion (springs, gestures, drag, easing, CSS transitions, keyframes, Motion), sweeping an interface for the moments that would genuinely benefit from motion, measuring motion from a recording (extract frames, track, fit curves) to emit code plus a handoff spec, naming a described motion effect (reverse-lookup vocabulary), and gating sparse interface sound.
- **IS NOT:** choosing visual direction, palettes, or typography, or auditing a whole page's UI quality (use `ui-design`), or named text-effect specs (use the external `animate-text` skill where installed).

## Choose the clock

- **Live UI:** events and confirmed data own the state. Never delay a value, focus, submission or cancellation for a visual beat. For a precision control use [detents](references/gesture-drag.md#detents-and-snapping), not swipe dismissal. For changing labels or digits use [transition recipes](references/transition-recipes.md). On continuous input or a second tap mid-roll, show the latest number directly; leave easing to a secondary highlight.
- **Authored product demo or frame export:** time owns the picture, not the last interaction. Use [choreography](references/choreography.md) and the [offline seekable example](examples/rail.html). Keep transport controls outside the export crop and simulated input out of live UI. Compare a repeated moving frame after a backward seek; also verify that different beats differ. A live product tour still waits for the real action to succeed.
- **Match a recording:** measure it via [reverse engineering](references/reverse-engineer.md). Do not infer a spring or frame rate from a still.

## Reference files

| File | Read when |
| --- | --- |
| [references/decision-framework.md](references/decision-framework.md) | Default: deciding whether/why to animate, picking easing character; also the Discovery sweep ("where should this animate") |
| [references/spring-animations.md](references/spring-animations.md) | Spring physics, Motion `useSpring`, configuring spring params, Apple damping/response values, asymmetric open/close character, interruption mechanics |
| [references/component-patterns.md](references/component-patterns.md) | Buttons, toasts, crossfades, list stagger and removal, hover, step forms, Motion layout morphs and auto height, 3D |
| [references/clip-path-techniques.md](references/clip-path-techniques.md) | clip-path for reveals, tabs, hold-to-delete, comparison sliders |
| [references/gesture-drag.md](references/gesture-drag.md) | Drag, swipe-to-dismiss, momentum, pointer capture, velocity handoff, momentum projection, rotary/knob drag, detents, ambient-to-pointer damping handoff, carousel `touch-action` |
| [references/scroll-animations.md](references/scroll-animations.md) | Scroll-triggered reveals, scrubbed/scroll-driven animation (`animation-timeline`, `useScroll`), parallax, sticky scrollytelling, and when a scroll animation shouldn't exist |
| [references/performance-deep-dive.md](references/performance-deep-dive.md) | Jank, looping or drag motion, motion during navigation or data loading, `will-change`, CSS vs JS, WAAPI, CSS variables trap, Motion `x`/`y` vs `transform` |
| [references/debugging-symptoms.md](references/debugging-symptoms.md) | An animation feels off and the cause isn't named: symptom-indexed tables for sluggish, robotic, cheap, jumpy, and misfiring motion |
| [references/svg-animation.md](references/svg-animation.md) | Animating vector art: line drawing (`stroke-dashoffset`), SVG transform-origin traps, path morphing, shakes, ambient life |
| [references/review-format.md](references/review-format.md) | Reviewing animation code: ten standards (each with flag-on-sight triggers), Before/After/Why table, Block/Approve verdict |
| [references/contextual-animations.md](references/contextual-animations.md) | Contextual icon swaps, word-level stagger entrances, peripheral de-emphasis, fixed-offset exits |
| [references/transition-recipes.md](references/transition-recipes.md) | Installing a CSS transition: 14 recipes indexed by UI pattern (container morph, dropdown, modal, panel, page slide, icon swap, odometer, error shake, and more) |
| [references/vocabulary.md](references/vocabulary.md) | Naming a motion effect the user describes vaguely ("what's it called when...") |
| [references/interface-sfx.md](references/interface-sfx.md) | Click sounds, interface audio, UI SFX, haptic-plus-sound, or "why is the web afraid of sound" |

## Core rules

- Animate for feedback, orientation, continuity, or deliberate delight. If it's just "it looks cool" and the user sees it often, don't.
- Keep keyboard focus and repeated navigation immediate. A state transition may animate if focus and task completion do not wait for it.
- Prefer CSS transitions for interruptible UI: keyframes restart from zero on interruption, transitions retarget. Use keyframes only for predetermined sequences.
- Use CSS transitions for simple state changes, WAAPI for programmatic playback, a spring for physical release and a sampled timeline for authored frames. Measure smoothness under load; no API guarantees it.
- Asymmetric timing: occasional interactions can enter slightly slower, exit fast. High-frequency ephemeral UI (hover highlights, popovers, panel toggles) inverts this: enter instantly (0ms), exit with a brief fade (100-150ms) so the action feels immediate.
- Tappable controls press on `:active` at 0ms and set `touch-action: manipulation`.
- Use `@starting-style` for DOM entry; fall back to a `data-mounted` attribute where unsupported.
- Lock geometry first: reserve the widest localized label or formatted value, keep units and adjacent controls still, and align nested corners by their actual inset. Do not blur away a layout jump.

## Motion design principles

- **Keep the same control.** Preserve identity and focus. Crossfade only noninteractive visual layers in one slot; expose one current label/value. A direct update is better for rapid readings, critical text or reduced motion. Never duplicate a focusable subtree.
- **Directional motion matches position.** Tab and carousel transitions animate in the direction matching spatial layout (left-to-right forward, right-to-left back).
- **Emerge from the trigger.** Overlays, trays, and panels animate outward from the element that opened them; generic centre-screen entrances break spatial orientation. Better still where the shapes allow: let the trigger *become* the surface (see the container-morph recipe).
- **Confirm in place, not in a corner.** An action's result belongs on the control that caused it: the button becomes "Copied", holds, and reverts. A toast in the far corner makes the user's eye leave the thing they just touched to find out whether it worked. Reserve corner toasts for results with no on-screen origin (a background job finishing, an incoming message).
- **Animate paired states together.** If open animates, close animates. If hover has motion, focus and pressed states get equivalent feedback. Do not polish only one half of a repeated interaction.
- **Delight scales inversely with frequency.** Rarer interactions get more personality; high-frequency actions must be invisible.
- **One focal change per beat.** Name the physical cue (a fixed index over a moving scale, for example). Supporting motion should explain that change, not compete with it. Tune one variable at a time against the same trigger.

## What to animate

- Spatial movement uses `transform` and `opacity`; state feedback uses `color`, `background-color`, `border-color`, and `opacity`; bounded `backdrop-filter`, `clip-path`, and `box-shadow` belong on isolated overlays or status indicators.
- Progress fills use `transform: scaleX()` (`transform-origin: left`); collapsible containers animate height via `grid-template-rows: 0fr` → `1fr`; never animate `top`, `left`, `margin`, or `transition: all`.
- Avoid `filter` animation for core interactions; if unavoidable keep blur ≤ 20px (heavy blur is expensive, especially in Safari).
- SVG: apply transforms on a `<g>` wrapper with `transform-box: fill-box; transform-origin: center`; without it they rotate/scale around the canvas origin. Line drawing, path morphing, and the Motion SVG origin override live in [references/svg-animation.md](references/svg-animation.md).
- `transform: scale()` also scales children (icons, text, borders scale proportionally), unlike `width`/`height`: a feature for press feedback, but account for it when an inner element must stay fixed-size.
- Wrap both instant theme flips and `document.startViewTransition()` callbacks with `html[data-theme-switching] * { transition: none !important }` plus a forced reflow (`void document.documentElement.offsetHeight`) before removing the attribute in `finally`.

## Easing defaults

| Element                       | Duration     | Easing                           |
| ----------------------------- | ------------ | -------------------------------- |
| Button press feedback         | 0ms colour/ripple | No scale bounce on routine controls |
| Tooltips, small popovers      | 120-180ms    | `cubic-bezier(0.2, 0, 0, 1)` enter / `120ms cubic-bezier(0.3, 0, 1, 1)` exit |
| Dropdowns, selects            | 120-180ms    | `cubic-bezier(0.2, 0, 0, 1)` enter / `120ms cubic-bezier(0.3, 0, 1, 1)` exit |
| Modals, drawers               | 160-240ms    | `cubic-bezier(0.2, 0, 0, 1)` enter / `160ms cubic-bezier(0.3, 0, 1, 1)` exit |
| Move/slide on screen          | 150-240ms    | `cubic-bezier(0.2, 0, 0, 1)`     |
| Page transitions              | 150-240ms    | `cubic-bezier(0.2, 0, 0, 1)`     |
| Hover (colour/opacity)        | 0ms in / 120ms out | `cubic-bezier(0.2, 0, 0, 1)` on leave |
| Illustrative/marketing        | Up to 1000ms | Spring or custom                 |

Keep routine UI under 300ms; scale duration with distance (a full-screen slide can exceed 300ms, a 6px tooltip shift stays under 150ms).

**Named curves**

- **Enter / On-screen move:** `cubic-bezier(0.2, 0, 0, 1)` (decisive deceleration for entrances and slides)
- **Exit (unmount off-screen):** `cubic-bezier(0.3, 0, 1, 1)` (120–160ms clean acceleration off-screen)
- **Drawer (iOS-like):** `cubic-bezier(0.32, 0.72, 0, 1)` (steep start for full-height sheets)
- **Expo out:** `cubic-bezier(0.19, 1, 0.22, 1)` for dramatic marketing reveals and text reveals
- **On-screen back-and-forth:** `cubic-bezier(0.645, 0.045, 0.355, 1)` for symmetric moves that stay on screen

Never use `ease-in` for entrances or on-screen movement — a slow start makes controls lag user input. Reserve acceleration (`cubic-bezier(0.3, 0, 1, 1)`, 120–160ms) strictly for elements unmounting off-screen, and use decisive deceleration (`cubic-bezier(0.2, 0, 0, 1)` or `cubic-bezier(0.22, 1, 0.36, 1)`) for entrances and on-screen slides.

## Spatial and sequencing

- Popover `transform-origin` at the trigger (modals stay `center`), dialog/menu entrances from `scale(0.9-0.96)` not `scale(0)` (small popovers at the low end, full dialogs at the high end: a large surface already travels far in absolute pixels), and 30-50ms staggers (total under 300ms, most important element leading). Full rules and code in [references/transition-recipes.md](references/transition-recipes.md) and [references/contextual-animations.md](references/contextual-animations.md).
- **Paired elements rule:** elements that animate together (modal + overlay, tooltip + arrow, FAB + label) must share easing and duration. Mismatched timing is the usual cause of "something feels off".

## Accessibility

- Gate hover (motion and paint) behind `@media (hover: hover) and (pointer: fine)`, or touch devices replay hover on tap. Inspect the generated CSS before adding a gate; Tailwind v4 already wraps `hover:` in `@media (hover: hover)`.
- During direct manipulation, keep the element locked to the pointer with no easing; add easing only after release.
- Optional interface SFX: sparse, gesture-unlocked, additive confirmation only. See [references/interface-sfx.md](references/interface-sfx.md).

## Performance

Load [references/performance-deep-dive.md](references/performance-deep-dive.md) when motion janks, loops, follows a drag, or runs during navigation, data loading, or hydration. Looping animations pause off-screen, `will-change` is on only while something moves, and an animation never starts in the same tick as expensive work.

## Anti-patterns

High-signal failures not covered above:

- Animating on mount without a user trigger: unexpected motion disorients; the user did nothing to cause it.
- Animating an icon for flair (hover wiggles, idle loops, nav icons that draw themselves): the icon sits beside its label on every visit, so the motion pulls the eye off the label and reports nothing. An icon moves only to report a change of state, which is the icon swap recipe.
- Letting decorative inertia change the true selection. On a precision scale keep the index fixed, distinguish major/minor ticks and follow input even on reversal. Reversing direction is not cancelling the gesture.
- Animating both a container and staggering its children: pick one entrance per container. If the panel slides in, its content should already be visible on arrival.
- Tooltip animation after the first is open: subsequent tooltips in the group open instantly, or the toolbar feels laggy.
- Scroll-revealing product UI, above-the-fold content, or every section of a page: scroll reveals belong to a few chosen moments on marketing surfaces, run once, and never re-animate on scroll-up (see [references/scroll-animations.md](references/scroll-animations.md)).
- Easing or duration on scrubbed (scroll-driven) motion: scroll position is the clock, so any curve or duration makes it lag the scrollbar. `linear` and no duration is correct there, and only there.
- Reduced motion handled only in CSS: Motion's JS-driven animations ignore a `@media (prefers-reduced-motion)` block, so the CSS gate passes review while spatial travel still plays. Wrap the app in `<MotionConfig reducedMotion="user">` or branch on `useReducedMotion()`. The opposite overcorrection, a global `* { transition: none !important }` under reduce, also strips the opacity and colour feedback that reduced motion keeps.
- Installing `framer-motion` for new work: the package is now `motion` and React imports come from `motion/react`. The old package still resolves, so a mixed codebase compiles while shipping two copies of the library.

## Workflow

1. For live UI answer [whether, why, which easing and how fast](references/decision-framework.md). Name the trigger, resting states, fixed anchor, moving part and what happens on reversal, cancellation or failure. Reuse existing motion tokens.
2. Read only the matching technique. Start with the static endpoints, then tune the path. Keep the chosen parameters in source, not just in DevTools.
3. For motion reviews, use [review format](references/review-format.md). A motion verdict is not a product ship verdict.

## Validation

Produce evidence for each check (DevTools observations, not "looks fine"):

- Grep the diff for layout property transitions (`width`, `height`, `top`, `left`) and `transition: all`.
- Retoggle before completion. Check latest value, focus and stationary neighbors during the change, not just at rest. For web evidence use `ui-verification`’s motion replay probe if available. For authored demos compare nonsequential seeks and watch muted; do not infer real-time FPS from sampled frames.
- Slow to 10% in the DevTools Animations panel to catch timing and `transform-origin` issues invisible at full speed.
- Confirm `will-change` is toggled around animations, not permanently set, and looping animations pause off-screen.
- Test touch interactions on real devices; simulators under-report gesture and hover-on-tap issues.
- Honor `prefers-reduced-motion`: replace spatial travel with immediate state changes or restrained fades. Pause looping decorations with `animation-play-state: paused` (do not yank them with `display: none`). Keep explicit user-triggered feedback. Exercise the same task in that mode.

## Discovery workflow

For "where should this animate", run the Discovery sweep in `references/decision-framework.md`. Report opportunities supported by purpose and usage frequency, plus the rejected ones. Implement a suggestion only when implementation is in scope.

## Reverse-engineer workflow

To measure an existing animation from a screen recording and emit code plus a handoff spec, load [references/reverse-engineer.md](references/reverse-engineer.md): seven steps from frame extraction through curve fitting to validation, using the bundled `scripts/`. Its steps also load [references/measurement-guide.md](references/measurement-guide.md) for the vision pass, [references/curve-fitting.md](references/curve-fitting.md) when fitting, [references/choreography.md](references/choreography.md) for multi-element or multi-phase timing, and [references/code-output.md](references/code-output.md) when emitting CSS, Motion, SwiftUI, React Native, or UIKit.

## Related skills

- `interaction-design`: resolve state, confirmation, recovery and non-drag alternatives first when gestures change what a user can do.
- `ui-design`: visual direction, palettes, typography, layout, components, and page-level review. Its durations and curves win for routine controls and panels; use this skill for springs, gestures, scroll-linked and measured motion.
- Optional external `animate-text` skill where installed: curated named text effects (typewriter, line reveal, stagger builds) with exact JSON specs.

Maintenance only: `evals/` holds the regression scenarios (`evals.json`, and `discovery-mode.json` for Discovery routing and the gate) and their fixtures; none of it loads during a user task.
