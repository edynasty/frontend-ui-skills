# Apple Human Interface Guidelines

Use for: native iOS apps (SwiftUI/UIKit), desktop web interactions that aim for a Mac-native feel, Dynamic Type, and accessibility. For native macOS menu bars, toolbars, and multi-window details, see user-level skill `macos-design-guidelines`; for general desktop interaction patterns, see `desktop-principles`.

## Design Principles

- The current HIG organizes its principles around **Hierarchy, Harmony, and Consistency**: controls and chrome elevate content rather than competing with it; interfaces harmonize with device hardware and OS form factors; and behavior remains consistent across window sizes and display environments.
- Starting in 2025, system UI introduced the Liquid Glass material. Web projects should not imitate that material directly; borrow only the "content first, chrome recedes" hierarchy principle.

## Layout

- **Safe areas:** place content and interactive elements inside the safe area while allowing backgrounds to bleed edge-to-edge. On the web, use `env(safe-area-inset-*)`.
- **Layout margins:** common iOS horizontal margins are `16pt` (compact width) to `20pt` (regular width); SwiftUI's default `padding()` is `16pt`.
- **Readable width:** constrain long-form text with the system's readable content guide to avoid excessively long lines on wide screens.
- **Size classes:** width and height are each classified as `compact` or `regular`. Portrait iPhone width is compact; full-screen iPad width is regular. Restructure layouts when size classes change (single column ↔ split view) rather than merely stretching content.
- **Alignment and grouping:** group using whitespace, alignment, and subtle separators rather than stacked borders; keep related items close and unrelated items apart.
- **Spacing grid:** HIG does not mandate a specific grid, though common Apple platform practice uses an 8pt grid with 4pt for tight spaces.

## Target Sizes

| Platform | Default | Minimum |
|---|---|---|
| iOS / iPadOS | 44×44 pt | 28×28 pt |
| macOS | 28×28 pt | 20×20 pt |
| visionOS | 60×60 pt | 28×28 pt (to verify) |
| watchOS | 44×44 pt | 28×28 pt (to verify) |
| tvOS | 66×66 pt | 56×56 pt (to verify) |

Even when an icon button is visually smaller, expand its interactive hit area to the default size.

## Typography (Dynamic Type Default "Large" Tier)

| Style | iOS (pt) | macOS (pt) |
|---|---|---|
| Large Title | 34 | 26 |
| Title 1 | 28 | 22 |
| Title 2 | 22 | 17 |
| Title 3 | 20 | 15 |
| Headline | 17 (Semibold) | 13 (Bold) |
| Body | 17 | 13 |
| Callout | 16 | 12 |
| Subheadline | 15 | 11 |
| Footnote | 13 | 10 |
| Caption 1 | 12 | 10 |
| Caption 2 | 11 | 10 |

- On iOS, use text styles (`.font(.body)`, etc.) to support Dynamic Type rather than hard-coding font sizes.
- Minimum readable size: iOS 11pt, macOS 10pt. For CJK body copy, keep at least iOS 15pt / Web 12px.

## Color and Materials

- Use semantic colors (`label`, `secondaryLabel`, `systemBackground`, etc.) so interfaces adapt automatically to light/dark modes and increased contrast.
- Contrast ratio must be at least 4.5:1 (body text) / 3:1 (large text and graphics).

## Motion

- Make motion purposeful: convey state changes, spatial relationships, and feedback; avoid decorative looping animations.
- Respect the system "Reduce Motion" setting by disabling translation and scaling and substituting fades or instant transitions. On the web, use `prefers-reduced-motion: reduce`.
- Keep motion interruptible so users never have to wait for an animation to finish before acting.

## Applying to Projects

- iOS: in SwiftUI, prefer system components, semantic colors, and text styles; guarantee 44pt targets on custom controls; adapt to compact/regular size classes.
- Web: adopt safe areas, readable width, reduced motion, and target-size rules, while keeping spacing and font sizes on the unified scale in `SKILL.md` (14px web body text rather than iOS 17pt).
