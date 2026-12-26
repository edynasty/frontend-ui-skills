import AppKit
import XCTest

/// Test-target helpers. Measure one set of visible siblings in a common coordinate space (pt).
enum MacLayoutProbe {
    typealias Frames = [String: CGRect]

    /// Call after setting the content size and waiting for the requested fixture to render.
    /// This is a layout bitmap, not a capture of the window compositor.
    @MainActor
    static func saveContent(of window: NSWindow, expectedSize: CGSize, to url: URL) throws {
        let view = try XCTUnwrap(window.contentView)
        view.layoutSubtreeIfNeeded()
        let bounds = view.bounds
        guard bounds.size == expectedSize else {
            XCTFail("Requested \(expectedSize) pt, got \(bounds.size) pt; not saving a mislabeled capture")
            return
        }
        let bitmap = try XCTUnwrap(view.bitmapImageRepForCachingDisplay(in: bounds))
        view.cacheDisplay(in: bounds, to: bitmap)
        let png = try XCTUnwrap(bitmap.representation(using: .png, properties: [:]))
        try png.write(to: url, options: .withoutOverwriting)
    }

    /// Include the peers that must stay put in the baseline; a newly revealed action can be extra.
    static func checkPeers(_ frames: Frames, inside bounds: CGRect, stableSince baseline: Frames = [:],
                           file: StaticString = #filePath, line: UInt = #line) {
        XCTAssertFalse(frames.isEmpty, "No peers measured", file: file, line: line)
        for (name, rect) in frames {
            XCTAssertFalse(rect.isEmpty, "\(name) has no area", file: file, line: line)
            XCTAssertTrue(bounds.contains(rect), "\(name) \(rect) outside \(bounds) pt", file: file, line: line)
            for (other, peer) in frames where name < other {
                let overlap = rect.intersection(peer)
                XCTAssertTrue(overlap.isEmpty, "\(name) overlaps \(other) by \(overlap) pt", file: file, line: line)
            }
        }
        for (name, rect) in baseline {
            XCTAssertEqual(frames[name], rect, "\(name) moved, resized or disappeared", file: file, line: line)
        }
    }

    /// UI tests only. `away` is an inert visible element outside the row. Never clicks the action.
    @MainActor
    static func checkHover(in window: XCUIElement, row: XCUIElement, away: XCUIElement,
                           anchors: [String: XCUIElement], action: XCUIElement, revealOnly: Bool) throws {
        guard !anchors.isEmpty, anchors["action"] == nil, window.exists, row.exists, away.exists,
              row.frame.intersection(away.frame).isEmpty else {
            throw XCTSkip("Need separate row and parking targets, and named anchors other than 'action'")
        }
        var idle: Frames = [:]
        var idleRow: CGRect?
        var actionFrame: CGRect?
        for (phase, target, overRow) in [("idle", away, false), ("enter", row, true),
                                         ("action", action, true), ("leave", away, false)] {
            guard target.isHittable, window.frame.contains(target.frame) else {
                throw XCTSkip("\(phase): pointer target not fully on screen in the test window")
            }
            target.hover()
            let visible = overRow || !revealOnly
            let reached = visible
                ? action.waitForExistence(timeout: 2) && action.wait(for: \.isHittable, toEqual: true, timeout: 2)
                : action.waitForNonExistence(timeout: 2)
            let bounds = row.frame
            var frames = anchors.compactMapValues { $0.exists ? $0.frame : nil }
            if action.exists { frames["action"] = action.frame }
            XCTContext.runActivity(named: phase) { activity in
                let geometry = XCTAttachment(string: "pt: row=\(bounds) peers=\(frames)")
                let image = XCTAttachment(screenshot: window.screenshot())
                for attachment in [geometry, image] {
                    attachment.lifetime = .keepAlways
                    activity.add(attachment)
                }
            }
            guard reached, (frames["action"] != nil) == visible,
                  anchors.keys.allSatisfy({ frames[$0] != nil }) else {
                XCTFail("\(phase): missing anchor or unexpected action visibility/hit state")
                return
            }
            if let idleRow { XCTAssertEqual(bounds, idleRow, "\(phase): row shifted") }
            else { idleRow = bounds; idle = frames }
            if revealOnly, let rect = frames["action"] {
                if let actionFrame { XCTAssertEqual(rect, actionFrame, "\(phase): action shifted") }
                else { actionFrame = rect }
            }
            checkPeers(frames, inside: bounds, stableSince: idle)
        }
    }
}
