# Choreography

For a recording, annotate what leads, follows and settles from the contact sheet. For a new demo, design those offsets around the user's decision. This is not a reason to script input in a working product.

## Author a seekable product demo

1. **Storyboard the outcome.** Start with the problem already visible. Pick one action, the detail that proves the change and a legible hold. If a pointer is needed, approach → contact → response; anchor a crop or zoom to the action. Watch muted. If the result needs narration, fix the sequence before adding flair.
2. **Lock the stage.** Set the viewport, pixel ratio, locale, fonts, data and seed. Decode assets before capture. Keep transport controls outside the exported element. Reserve the widest formatted value (including sign, grouping and unit); measure stable peers through the transition.
3. **Sample absolute time.** Use the host's seek API or a demo-only `renderAt(seconds)`. For each track compute `u = clamp((seconds - start) / duration, 0, 1)` and derive every visible property, including holds, from `u`. For physical motion, evaluate a closed-form damped spring from `elapsed = seconds - start` (or precompute a fixed-step track) instead of symmetric `ease-in-out`:

   ```js
   // Analytical unit-step response of a damped spring (0 -> 1), independent of frame rate or seek order.
   function springAt(elapsed, response = 0.5, damping = 1) {
     if (elapsed <= 0) return 0;
     const w = (2 * Math.PI) / response;
     if (damping === 1) return 1 - (1 + w * elapsed) * Math.exp(-w * elapsed);
     if (damping < 1) {
       const wd = w * Math.sqrt(1 - damping * damping);
       return 1 - Math.exp(-damping * w * elapsed) * (Math.cos(wd * elapsed) + ((damping * w) / wd) * Math.sin(wd * elapsed));
     }
     const r = w * Math.sqrt(damping * damping - 1), a = damping * w;
     return 1 - Math.exp(-a * elapsed) * (Math.cosh(r * elapsed) + (a / r) * Math.sinh(r * elapsed));
   }
   ```

   A seek cancels preview playback, resets canvas transforms and clears prior pixels before drawing. No elapsed-frame accumulation, independent CSS transitions, unseeded randomness or pending timers. Await asynchronous painting before capture.
4. **Use one clock.** In a preview, `requestAnimationFrame` supplies elapsed seconds; a scrub supplies absolute seconds. In export sample frame `i` at `i / fps` for `0 ≤ i < frameCount`. A four-second clip at 60 or 120 fps has 240 or 480 frames; put the final hold **inside** the clip. Do not duplicate the endpoint of a loop. Offline sampling says nothing about live frame delivery.
5. **Challenge the render.** Seek late → early → middle → late → middle → early. For each repeated time compare the same crop's decoded pixels and semantic state; ensure distinct beats actually differ. Include a moving midpoint, not only two holds. Compare shared timestamps across frame rates. Check pause, replay, interruption and reduced motion separately. Report which times and conditions were sampled; don't claim an encoded video without checking the actual output.

[Rail positioning](../examples/rail.html) runs offline. Open it directly, play or scrub, or call `window.renderAt(1.7)` and capture `#stage`. A fixed index reads a moving 1/5/10 mm scale with faded outer edges; the readout crosses 999 → 1,000 at `1.7 s` without moving the unit. The spring motion spans `1.35–3.0 s`, then holds to `4 s`. The scrubber controls demo time, **not** a real machine. Adapt the timing model, not its visual skin.

## Patterns to look for

| Pattern | What you see in the frames | Why it reads well |
|---|---|---|
| Blur-before-move | Element/backdrop blurs or dims a few frames *before* position changes | Sets context first; the move feels grounded, not abrupt |
| Over-stretch then settle | One axis scales past 1.0, then eases back | Soft and physical, not rigid |
| Per-edge / independent settling | Bottom and side edges arrive on different frames | Mimics real material; avoids a mechanical pop |
| Staggered children | List items/icons enter one after another | Builds hierarchy; the eye follows the lead |
| Tucked origin | Top edge stays clipped under a notch/island for the first third | Anchors it to where it came from |
| Asymmetric open/close | Open slow + springy, close fast + flat | Open invites attention; close gets out of the way |

## Reading timing offsets

For each property, note the **first frame it changes** and the **frame it settles** from
`metrics.json`. Convert to ms with `frame / fps * 1000`. Gaps between properties are the
choreography:

```
opacity:  starts f0   settles f6    (0 -> 200ms)
blur:     starts f0   settles f8    (0 -> 267ms)
translate:starts f3   settles f14   (100ms -> 467ms)   <- move lags blur by ~100ms
scaleY:   starts f3   peaks f11     overshoots to 1.06  <- over-stretch
```

That table *is* the spec. The delays (blur leads, move lags 100ms, scale overshoots) carry
more feel than any single easing curve.

## Expressing it per target

- **Stagger:** Motion `transition={{ staggerChildren: 0.04 }}`; CSS `animation-delay` per
  item; SwiftUI `.delay(i * 0.04)`; Reanimated `withDelay(i * 40, ...)`.
- **Lead/lag between properties:** give each its own delay/duration. CSS: comma-separate
  transitions (`transform 300ms ... 100ms, filter 200ms ... 0ms`). Motion/Reanimated:
  separate values with their own `delay`.
- **Over-stretch:** a keyframe past 1.0 (CSS `scaleY(1.06)` at 70%) or a spring with
  `overshoot: true`; don't flatten to a monotonic ease.
- **Independent edge settling:** animate `scaleX`/`scaleY` (or `transform-origin`-anchored
  edges) on separate curves, not uniform `scale`.
- **Asymmetric open/close:** two distinct transitions; enter slower/springier, exit
  faster/flatter. Never reuse the open curve reversed.
