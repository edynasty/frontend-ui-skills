# Gesture and Drag Animations

First classify the gesture. **Precision input** (length, quantity, price): go straight to [detents](#detents-and-snapping). Do not apply dismissal thresholds, axis delays, rubber-banding or momentum to the reading. **Inertial browsing** can project a landing; **swipe to dismiss** alone uses the signed cancellation decision below.

## Contents
- [Momentum-based dismissal](#momentum-based-dismissal)
- [Velocity handoff](#velocity-handoff)
- [Momentum projection](#momentum-projection)
- [Boundary damping](#boundary-damping)
- [Pointer capture](#pointer-capture)
- [Grab offset](#grab-offset)
- [Axis commitment](#axis-commitment)
- [Multi-touch protection](#multi-touch-protection)
- [Friction vs hard stops](#friction-vs-hard-stops)
- [Rotary drag](#rotary-drag)
- [Detents and snapping](#detents-and-snapping)
- [Swipe-to-dismiss pattern](#swipe-to-dismiss-pattern)
- [Carousel axis](#carousel-axis)

## Momentum-based dismissal

Use recent **signed** release velocity, not average speed since press. A flick back toward the origin cancels even after crossing the distance threshold. See [swipe-to-dismiss](#swipe-to-dismiss-pattern) for the decision. Never treat `pointercancel` or unexpected capture loss as a release: clear the active pointer, stop pending motion and restore the uncommitted preview without firing the action. On normal release clear the active pointer before releasing capture so the ensuing `lostpointercapture` cannot undo a commit.

## Velocity handoff

For an inertial surface continuing after release, pass the pointer's release velocity to the spring to avoid a seam. This does not apply to selecting a precise value.

Motion and Framer Motion take absolute px/s velocity directly via the `velocity` option, so hand them the raw release velocity:

```ts
// releaseVelocity in px/s, measured over the last few pointermove events
animate(el, { y: target }, { type: "spring", velocity: releaseVelocity, bounce: 0, duration: 0.4 });
```

Some spring APIs want relative velocity: normalize by the remaining distance to the target.

```ts
const relativeVelocity = gestureVelocity / (targetValue - currentValue);
// element at y=50, target y=150 (100px to go), finger at 50px/s -> 50 / 100 = 0.5
```

To have velocity ready at release, track a short position and timestamp history (last few `pointermove` events), not just the current point.

## Momentum projection

For a bottom sheet or carousel that should coast, use velocity to project where the gesture is heading, then snap to the nearest valid target. Do not use momentum for a precision scale.

```ts
// decelerationRate ~ 0.998 for a normal scroll feel; 0.99 for snappier
function project(initialVelocity: number, decelerationRate = 0.998): number {
  return (initialVelocity / 1000) * decelerationRate / (1 - decelerationRate);
}

const projectedEndpoint = currentPosition + project(releaseVelocity);
const target = nearestSnapPoint(projectedEndpoint); // choose target from the projection
animateSpringTo(target, { velocity: releaseVelocity }); // then hand off velocity (previous section)
```

Use this exponential-decay form, not the physics-textbook `v^2 / (2 * decel)`; the decay form is what Apple ships in the *Designing Fluid Interfaces* sample code.

## Boundary damping

Past the natural boundary (e.g. pulling a drawer up when already at top), apply damping: the more they drag, the less it moves.

```ts
function applyDamping(offset: number, max: number): number {
  return max * (1 - Math.exp(-offset / max));
}

// Usage: as offset grows, movement diminishes
const dampedOffset = applyDamping(rawOffset, 200);
```

Apple's canonical rubber-band function (from *Designing Fluid Interfaces*) is a good drop-in alternative, tuned to feel like iOS overscroll:

```ts
// the further past the bound, the less the element follows
function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}
```

Real things slow before stopping; friction beats hard stops.

## Pointer capture

On drag start, capture all pointer events so the drag continues even if the pointer leaves the element.

```ts
function onPointerDown(e: PointerEvent) {
  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  isDragging = true;
}

function onPointerUp(e: PointerEvent) {
  isDragging = false;
  (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
}
```

Always use `setPointerCapture`; without it, fast swipes escape the element and the drag breaks.

## Grab offset

Record where inside the element the pointer landed, and hold that offset for the whole drag:

```ts
let grabY = 0;

function onPointerDown(e: PointerEvent) {
  const r = el.getBoundingClientRect();
  grabY = e.clientY - r.top; // where in the element the finger actually is
}

function onPointerMove(e: PointerEvent) {
  setY(e.clientY - grabY); // not e.clientY, and not a centred element
}
```

Positioning from `e.clientY` alone snaps the element's top (or its centre, with a `-50%` translate) to the pointer the instant the drag begins. The element jumps under the finger before it has moved, which breaks 1:1 tracking at the only moment the user is watching for it. Grab a sheet by its handle and it should stay gripped by the handle.

## Axis commitment

Track from `pointerdown`, but do not claim an axis until the pointer has travelled about 10px:

```ts
let axis: "x" | "y" | null = null;

function onPointerMove(e: PointerEvent) {
  const dx = e.clientX - startX;
  const dy = e.clientY - startY;

  if (!axis) {
    if (Math.hypot(dx, dy) < 10) return; // too early to tell
    axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
  }
  if (axis !== "x") return; // this handler owns horizontal only
  // drag...
}
```

Deciding on the first `pointermove` reads noise: the first few pixels of a vertical scroll usually carry some horizontal drift, so a swipe-to-dismiss row inside a scrolling list steals the gesture and the list stops scrolling. Once committed, hold the axis until `pointerup`; re-deciding mid-drag makes the element stutter between behaviours.

This is the custom-handler counterpart to the declarative fix under Carousel axis. `touch-action` tells the browser which axis it may keep, which settles native scrolling; it does nothing for a handler resolving the ambiguity itself.

## Multi-touch protection

Ignore extra touch points after the drag begins; without this, switching fingers mid-drag makes the element jump.

```ts
let activeTouchId: number | null = null;

function onPointerDown(e: PointerEvent) {
  if (activeTouchId !== null) return; // Ignore additional touches
  activeTouchId = e.pointerId;
  // Start drag...
}

function onPointerUp(e: PointerEvent) {
  if (e.pointerId !== activeTouchId) return;
  activeTouchId = null;
  // End drag...
}
```

## Friction vs hard stops

Allow drag past a boundary, with increasing friction:

```ts
function applyFriction(delta: number, isAtBoundary: boolean): number {
  if (!isAtBoundary) return delta;
  return delta * 0.3; // 30% of movement at boundary
}
```

Rubber-band only the visual overshoot of surfaces that allow it. A precision instrument's actual reading stays in range. For a decorative pointer follower, not the thumb or value, use elapsed-time damping: `x += (target - x) * -Math.expm1(-dt / tau)` where `dt` and the time constant `tau` use seconds (try `0.06` for `tau`). Unlike a fixed fraction per frame this has the same response at different refresh rates. Retarget from the displayed position, stop at rest and skip the trail under reduced motion.

For a decorative showcase stage that breathes slowly at idle and tracks the pointer on hover, damp a blend weight `mix` (`0 ↔ 1`) instead of snapping between clocks on `pointerenter` / `pointerleave`:

```js
// Smoothly hand off between an ambient idle pose and damped pointer tracking.
mix += ((hovering ? 1 : 0) - mix) * -Math.expm1(-dt / 0.14);
px += (targetX - px) * -Math.expm1(-dt / 0.06);
const x = idleX(seconds) * (1 - mix) + px * mix;
```

Pause the ambient loop off-screen via `IntersectionObserver`, and disable idle motion completely under `prefers-reduced-motion: reduce`. Never put ambient loops on functional controls or precision readings.

## Rotary drag

For knobs and dials, track the *angle* from the control's centre, not the pointer delta. Reading `dx`/`dy` makes the knob respond to how far the pointer moved rather than where it moved to, so the grip slides off the moment the user circles wide.

The trap is the wrap at ±180°. `atan2` jumps from `π` to `-π` in one frame, and an unguarded subtraction sends the value flying a full turn. Normalise every delta into `(-π, π]` before accumulating:

```ts
const TWO_PI = Math.PI * 2;

function angleFrom(el: HTMLElement, e: PointerEvent): number {
  const r = el.getBoundingClientRect();
  return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
}

let last = 0;
let turns = 0; // accumulated rotation in radians, unbounded

function onPointerDown(e: PointerEvent) {
  el.setPointerCapture(e.pointerId); // see Pointer capture
  last = angleFrom(el, e);
}

function onPointerMove(e: PointerEvent) {
  const now = angleFrom(el, e);
  // Shortest way round, so the ±180 seam never registers as a full turn.
  const delta = ((now - last + Math.PI * 3) % TWO_PI) - Math.PI;
  turns += delta;
  last = now;
  setValue(clamp(turns / TWO_PI));
}
```

Two things fall out of this. A knob with a limited range (a volume dial, not an endless encoder) needs the *accumulated* value clamped, never the per-frame angle, or the knob detaches from the pointer at the limit and jumps back when the user reverses. And a knob whose travel is under one full turn should apply Boundary damping at each end, exactly as a linear slider does.

## Detents and snapping

Use a native range input where possible. Derive the reading, thumb, keyboard steps and accessible value from one bounded model. Provide a non-drag pointer action such as tapping the track or step buttons. Label units and endpoints.

**Mechanical cue:** keep a fixed index over the moving scale. Draw longer major ticks at useful intervals and shorter minor ticks between them. For example, a 5 mm step on a measuring tool could use a long labeled tick every 25 mm. Fade only redundant marks, not labels or endpoints. Prefer this rhythm to sound, extra badges or bounce.

- **Precision** (price, dose, cut length): track input directly. Anchor increments to the minimum: `min + round((raw - min) / step) * step`, clamped to valid stops. Keep the unit and index fixed. Direction reversal simply changes the preview; it **does not cancel**. On normal release accept that exact selection with no velocity projection. An explicit cancel or lost gesture restores the previous uncommitted selection. Do not roll digits behind live input. A released highlight may settle independently.
- **Inertial browsing** (carousel, free-spinning picker): track continuously, then project a signed velocity in **value units per second** on release only. For integer step units with an inclusive, step-aligned maximum:

```js
function landing(value, velocity, min, max, step) {
  const projected = value + velocity * 0.15; // 150 ms projection, tune in context
  const tick = Math.round((projected - min) / step);
  return Math.max(min, Math.min(max, min + tick * step));
}
```

Commit the valid target per the interaction contract. Settle the visual only; a new grab takes over at the displayed position. Use scaled integers for fractional steps. Test a rapid reversal, both limits, cancellation, keyboard steps and the same selection without drag.

## Swipe-to-dismiss pattern

Velocity decides; distance is only the tie-breaker. Sign both against the dismissal direction, so "toward dismissal" is positive on each.

```ts
const FLICK = 0.11; // px/ms, matches Sonner

// offset and velocity are both signed along the drag axis:
// positive = moving toward dismissal, negative = back toward rest.
function handleSwipeEnd(offset: number, velocity: number) {
  if (Math.abs(velocity) > FLICK) {
    // A flick decides on its own, in whichever direction it points.
    if (velocity > 0) animateOut(velocity);
    else springBack(velocity);
    return;
  }
  // Released slowly: position is all the intent there is.
  if (offset > THRESHOLD) animateOut(velocity);
  else springBack(velocity);
}
```

The common bug is `distance > THRESHOLD || velocity > 0.11` against an unsigned velocity. A sheet dragged 80% closed and then flicked back toward open passes the distance test and dismisses anyway, which is the user's cancel gesture doing the opposite of what they asked. Checking magnitude first and sign second is what makes a reversal cancel.

The exit continues in the swipe direction with momentum; snapping elsewhere feels wrong. Feed `velocity` into the exit spring's `velocity` option so drag and animation share no seam, and into `springBack` too: a cancelled flick that starts from zero reads as a bounce the user did not cause.

## Carousel axis

A horizontal scroller that also moves the page is an axis fight.

**CSS `overflow-x` / scroll-snap:** let the browser pan horizontally, and stop horizontal overscroll from triggering Back:

```css
.carousel {
  overflow-x: auto;
  touch-action: pan-x;
  overscroll-behavior-x: contain;
}
```

**JS-driven** (Embla, Swiper, Keen): those libraries set `touch-action: pan-y` so the page still scrolls vertically while they handle the horizontal drag. Do not override to `pan-x`.

