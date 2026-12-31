# Frosted Glass and Liquid Glass on the Web

These recipes simulate glass in HTML/CSS, including WebView content. For native SwiftUI/AppKit controls use `macos-design-guidelines` rule 9.7 and the `ui-verification` macOS layout probe instead. A photo backdrop, CSS filters, and `look.mjs` are not requirements or tests for Apple's Liquid Glass.

Two distinct materials for different roles:

| | Frosted Glass (`frosted-glass`) | Liquid Glass (`liquid-glass`) |
|---|---|---|
| Markup | `class="frost"` | `data-liquid` |
| Appearance | Blurs the scene behind into a soft wash of color | Keeps the scene behind recognizable, bends the edges like a lens, with bright top-left and bottom-right highlights |
| Best for | Content surfaces: sidebars, panels, forms, dialogs | Controls: floating navigation, bottom tabs, toggles, sliders, playback bars |
| Reference | macOS sidebar and Notification Center | iOS 26 tab bar and buttons |

## When to Use

Good fit: pages layered over photos, video, maps, or cover artwork—travel, boutique stays, outdoors, music, photo libraries, weather, smart-home controls, and personal journals.

Poor fit: table-heavy or text-dense work tools, government and healthcare systems, and legacy hardware. Use `apple` or `minimal` instead. On plain white or solid backgrounds, glass turns into a flat gray slab—skip it there too.

When the user asks for a frosted-glass admin UI, honor the request using the starter's thick glass panels for content rather than thinning them out.

## Starters

```bash
node <skill-dir>/scripts/start.mjs index.html --from=glass                        # Showcase: full-bleed photo, glass nav, toggles, slider, booking panel
node <skill-dir>/scripts/start.mjs index.html --from=admin --look=frosted-glass
node <skill-dir>/scripts/start.mjs index.html --from=phone --look=liquid-glass --wallpaper=mist
```

`admin` and `phone` read their backdrop from `ui/wallpaper.jpg`. Four unattributed built-in backdrops are included: `dunes` (sand dunes), `hills` (green hills), `delta` (river delta), and `mist` (misty river). `--wallpaper=` also accepts a path to your own image, and `photo.mjs` can search for more.

## The Backdrop Photo Does Half the Work

- Choose broad color masses with soft transitions: sky, dunes, water, fog, mountains. Fine detail such as foliage, crowds, or street scenes looks muddy behind glass.
- Look for two or three colors mixing warm and cool tones so the glass reads as translucent. Flat gray photos fall dead.
- Light admin views need photos that stay bright from top to bottom (`dunes`, `delta`, `mist`). Photos with dark lower halves (like `hills`) turn bottom glass gray or muddy yellow; save those for showcase hero sections or dark mode.
- Never replace photography with colorful gradients or glowing blobs—that is the most recognizable cheap shortcut.
- Match the photo to the subject: local sky for weather, album art for music, actual location photos for stays.

## Rules

1. **Put glass only on the floating layer.** Do not turn body text, lists, or tables into stacks of glass cards. Keep to three or four glass regions per viewport.
2. **Never nest glass inside glass.** Separate sections inside a glass surface with a hairline rule or `background: var(--on-glass)`.
3. **Legibility beats transparency.** Thicken dense text areas: raise `.frost` `--frost` (from `0.74` up, `0.84` for tables) and liquid glass `--tint` (from `0.46` up). Back white text on photos with a black gradient fading upward from the bottom edge.
4. **Use solid inks for text.** Stick to `--glass-ink` and `--glass-ink-2`; never use translucent gray text.
5. **Use `data-liquid="clear"` for small photo overlays** with white text and icons, ensuring the underlying photo region is dark enough.
6. **Buttons.** Place solid primary buttons on top of glass. Use `data-liquid="tint"` sparingly—at most one tinted glass button per viewport.
7. **Concentric radii.** For parallel circular corners use `max(0, outer radius − edge-to-edge inset)`, including any border in the inset. Inspect the rendered corners; pills and uneven insets need optical adjustment.
8. **Springy motion only on direct touch or interaction.** Switching slides the thumb with a slight overshoot (~400ms); dragging scales the thumb subtly. Glass surfaces themselves never float, shimmer, or loop.
9. **Custom Canvas / WebGL optics stay off the text layer.** When building refractive shaders, liquid docks, or canvas gauges, size the `<canvas>` backing buffer to `Math.round(cssPx * Math.min(devicePixelRatio || 1, 2))` via `ResizeObserver` (`ctx.setTransform(dpr, 0, 0, dpr, 0, 0)`) so lines and rims never blur at 1× on Retina displays. Keep optical displacement and bloom on the background/material canvas; render readable labels, icons, focus rings, and hit targets in an undistorted foreground layer with a subtle dark halo or local scrim fallback over bright highlights.

## Adding Your Own Surface

```html
<link rel="stylesheet" href="ui/glass.css"><script src="ui/liquid-glass.js" defer></script>

<nav data-liquid style="border-radius: 28px">…</nav>
<fieldset data-liquid="clear" style="border-radius: 24px">…</fieldset>
<section class="frost" style="border-radius: 24px; padding: 24px">…</section>
```

Put `border-radius` inline on the element so edge refraction calculates from the exact radius and dimensions. For elements injected dynamically, call `LiquidGlass.liquid(el)`. For dark glass, add `data-tone="dark"` to an ancestor.

If an ancestor of a `backdrop-filter` element also has `backdrop-filter`, `filter`, `opacity`, or `mask`, the inner layer cannot see the page backdrop. Move the ancestor's blur onto its `::before` pseudo-element; `.frame` in `glass.css` uses this pattern.

## Browser Support

Edge refraction renders only in Chromium browsers such as Chrome and Edge. Safari, iOS, and Firefox automatically fall back to frosted blur while keeping highlights and shadows. Mention this limitation to the user at delivery.

Users with reduced transparency or high-contrast mode enabled see solid surfaces. `glass.css` already handles this, and custom glass added with the markup above inherits the fallback.

`look.mjs` samples rendered pixels, not every possible backdrop. For scrolling content, moving light or video, inspect bright, dark and busy moments under the **same text and focus indicator**. Use a stable local scrim, opaque backing or move the label if it loses contrast; blur, refraction and shadow alone guarantee nothing. Retest with effects unavailable and reduced transparency enabled. A still frame cannot clear an intermittent failure.
