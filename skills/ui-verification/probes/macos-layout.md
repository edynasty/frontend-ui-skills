# Probe: native macOS layout and hover

For SwiftUI/AppKit windows, not a web page styled like macOS. Measure **geometry**, exercise **input**, and inspect **composited pixels** separately. A pass on one does not establish either of the others. Follow the [evidence contract](../references/evidence-output.md) and [matched capture review](../references/visual-review.md).

## Choose the smallest real matrix

- Use the app's existing XCTest window fixture, XCUITest target or authorized manual test session. Prefer existing screenshot hooks. Use a disposable account and deterministic data, clock and scroll position. Never click a live destructive action. A read-only audit does not authorize editing a target, changing system settings or granting permissions.
- Record the build, macOS/SDK, actual content and **pane** sizes in points, display scale, sidebar/divider positions, locale, appearance and active window. Use the app's default and smallest supported content sizes. For example, try 940×700 pt and 660×640 pt **only where supported**. If the main window cannot go that small, narrow the pane using the splitter or a component fixture and label it as such. Don't bypass the app's minimum and call it a real window.
- At each changed breakpoint, sample just below, at and above it (e.g. 419/420/421 pt for a 420 pt boundary). Drag the divider without resizing the window. Use real localized strings in supported languages, including Chinese when applicable: “在访达中显示”, “2 条通道在线”, long paths, large counts and full timestamps. Check the same items before and after, not different pages of live data.

## Fixed-size layout capture (XCTest)

[MacLayoutProbe.swift](MacLayoutProbe.swift) is a test-only helper for macOS with Xcode 26+. Use it in an isolated test target, not the app. For an existing fixture, run this on the main actor **per size**. `output` is a fresh private directory, `window` the seeded test window. Wait for the fixture's actual ready signal after resizing if it loads asynchronously; a sleep is not a readiness assertion.

```swift
let size = CGSize(width: 940, height: 700)
window.setContentSize(size)
try MacLayoutProbe.saveContent(of: window, expectedSize: size,
    to: output.appendingPathComponent("default-zh-Hans-light.png"))
```

The helper refuses a clamped size or overwriting an artifact. An [NSView bitmap](https://developer.apple.com/documentation/appkit/nsview/cachedisplay(in:to:)) can miss native layers, menus and backdrop effects. Open it and verify the state. Blank, stale or incomplete regions are `unknown`; [ImageRenderer](https://developer.apple.com/documentation/swiftui/imagerenderer) is not a compositing fallback.

For `layout-long-content-safety`, check **peers inside their actual parent**, then check each card's children. For AppKit use `view.convert(view.bounds, to: pane)` for every sibling, not `.frame` values from different parents. For SwiftUI use existing test geometry in one named coordinate space or XCUITest frames in screen coordinates. Collect the visible card surfaces, not shadows or parent/child pairs. For example, with the fixture's visible `tiles` and `pane`:

```swift
let frames = Dictionary(uniqueKeysWithValues: tiles.enumerated().map { index, tile in
    ("tile-\(index)", tile.convert(tile.bounds, to: pane))
})
MacLayoutProbe.checkPeers(frames, inside: pane.bounds)
```

Verify the expected IDs/count first; a missing tile isn't a successful reflow. Check measured gaps against the design. Read the **complete visible value** of each essential count and timestamp against the fixture; a full accessibility label can coexist with a truncated string on screen. Inspect the screenshots for clipped glyphs, empty badges, broken short actions and orphaned units. Don't count intentional overlays or scrolled-off content as sibling collisions.

## Hover and focus (XCUITest)

Use only an unobscured, isolated test window: [screenshots can include covering windows](https://developer.apple.com/documentation/xcuiautomation/xcuiscreenshotproviding/screenshot()) and [hover](https://developer.apple.com/documentation/xcuiautomation/xcuielement/hover()) moves the real pointer and may scroll. Resolve unique, visible elements in the same seeded row, not the first matching label in the app. `away` must be a non-moving target outside the row. Example for a delete button hidden from the accessibility tree at rest:

```swift
try MacLayoutProbe.checkHover(in: window, row: row, away: header,
    anchors: ["summary": summary, "count": count, "timestamp": timestamp],
    action: deleteButton, revealOnly: true)
```

- For `states-layout-shift`, the helper records **idle → row → action → leave** in the test result, compares row and anchor positions and sizes, checks the action is hittable when shown, and tests peer overlap without clicking. Pass `revealOnly: false` for an always-present action with changing emphasis. Check the neighboring row separately. An accessibility group that flattens all text into one frame cannot prove internal separation; switch to in-process measurements or report the gap.
- Inspect each attachment to confirm the hover change actually occurred. Capture a recording or frame sequence for transient jitter; equal settled frames cannot rule it out. Verify keyboard access without hover, visible focus after pointer exit, Escape and focus return for menus/pickers. Check for invisible hit targets; absence from accessibility alone is not a hit test.
- For `runtime:glass-separation`, inspect actual window captures at rest and while resizing, in light/dark and active/inactive states. Check selected and disabled controls, contrast, unwanted bridges and tint bleed. Compare with Reduce Transparency, Increase Contrast, Reduce Motion and supported pre-26 fallbacks where available. Non-overlapping frames do **not** clear a material defect.

## Packaged `.app` SDK, mid-scroll toolbars and scroll extremes

Top-of-page `swift test` bitmaps miss three native macOS regressions:

- **Packaged `.app` SDK and toolbar chrome:** Inspect the packaged `.app` binary with `otool -l` (`LC_BUILD_VERSION` `sdk` vs `minos`) and verify live `AXToolbar` presence when checking unified toolbars, double-click zoom or macOS 26+ Liquid Glass chrome. `swift test` executes inside Xcode's current-SDK `xctest` host and cannot prove a standalone `swift build` bundle attached `NSToolbar`. Exercise toolbar and sidebar-top double-click **both** to expand and to restore (across title/subtitle bands and autosave-restored screen-filling windows, respecting `AppleActionOnDoubleClick`).
- **Mid-scroll capture beneath unified toolbars:** Capture scrolling panes **after scrolling content underneath the toolbar**, not only at scroll offset `0`. Verify card headers, icons and trailing buttons do not bleed into toolbar titles or floating glass capsules when the titlebar is transparent or lacks scroll-edge separation.
- **Scroll extremes and prepended pagination:** Scroll transcripts or feeds to the bottom sentinel after expanding and collapsing variable-height items (including multi-hundred-line fixtures), and compare the last visible item's `maxY` against `NSScrollView.documentView` height to catch virtualized blank voids. For upward pagination, assert scroll offset preservation after older rows actually insert into the document—not merely when a loading spinner appears.

Run the repository's focused `swift test --filter` for a SwiftPM layout fixture or `xcodebuild test -only-testing:` with the real scheme and UI test identifier for pointer automation. Preserve each run's PNGs, frame values and test result separately. Report `reproduced`, `not-reproduced` for the exercised trigger only, or `unknown` with the missing state (no Mac, unavailable UI automation, skipped test, missing permission or unobserved material). A fixture or query failure is not an app defect. Re-run the original failing case under identical conditions after a fix.
