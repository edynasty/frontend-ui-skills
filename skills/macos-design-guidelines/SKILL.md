---
name: macos-design-guidelines
description: Native Mac design and review for SwiftUI and AppKit. Use for macOS 26+ Liquid Glass, resizable windows and split panes, localized layout, hover actions, menus, pickers, toolbars, keyboard shortcuts, accessibility and Mac Catalyst conventions. Not for CSS imitations of macOS.
license: MIT
metadata:
  author: platform-design-skills
  version: "1.2.0"
---

# macOS Human Interface Guidelines

Mac apps serve power users who expect deep keyboard control, persistent menu bars, resizable multi-window layouts, and tight system integration. These guidelines codify Apple's HIG into actionable rules with SwiftUI and AppKit examples.

For **overlap, hover jitter, toolbar/scroll bugs, or glass bleed**, check the pane's width budget (2.7), unified toolbar scroll-edge / double-click zoom / linked SDK (3.1), the action's footprint (6.1), scroll stability (6.4), and material grouping (9.7) separately. A correct outer frame or passing `swift test` fixture does not prove the packaged `.app` attaches `NSToolbar`, fits its children, scrolls cleanly, or keeps glass visually distinct. Use `ui-verification/probes/macos-layout.md` for a native reproduction, not a browser approximation.

---

## 1. Menu Bar (CRITICAL)

Every Mac app must have a menu bar. It is the primary discovery mechanism for commands. Users who cannot find a feature will look in the menu bar before anywhere else.

### Rule 1.1 — Provide Standard Menus

Every app must include at minimum: **App**, **File**, **Edit**, **View**, **Window**, **Help**. Omit File only if the app is not document-based. Add app-specific menus between Edit and View or between View and Window.

```swift
// SwiftUI — Standard menu structure
@main
struct MyApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
        .commands {
            // Adds to existing standard menus
            CommandGroup(after: .newItem) {
                Button("New from Template...") { newFromTemplate() }
                    .keyboardShortcut("T", modifiers: [.command, .shift])
            }
            CommandMenu("Canvas") {
                Button("Zoom to Fit") { zoomToFit() }
                    .keyboardShortcut("0", modifiers: .command)
                Divider()
                Button("Add Artboard") { addArtboard() }
                    .keyboardShortcut("A", modifiers: [.command, .shift])
            }
        }
    }
}
```

```swift
// AppKit — Building menus programmatically
let editMenu = NSMenu(title: "Edit")
let undoItem = NSMenuItem(title: "Undo", action: #selector(UndoManager.undo), keyEquivalent: "z")
let redoItem = NSMenuItem(title: "Redo", action: #selector(UndoManager.redo), keyEquivalent: "Z")
editMenu.addItem(undoItem)
editMenu.addItem(redoItem)
editMenu.addItem(.separator())
```

**Menu-bar / accessory apps (`LSUIElement = true` or `NSApp.setActivationPolicy(.accessory)`):** if the app ever opens a window, panel, or popover with editable or selectable text (`TextField`, `TextEditor`, `NSTextView`), install a standard `Edit` menu (`Undo`, `Redo`, `Cut`, `Copy`, `Paste`, `Select All`) on `NSApp.mainMenu` at launch—not lazily when a settings window opens. Without it, `⌘X`, `⌘C`, `⌘V`, `⌘A`, and `⌘Z` fail to route through the responder chain.

```swift
// AppKit — Install a standard Edit menu at launch for accessory/menu-bar apps with text inputs
func installEditMenuIfNeeded() {
    if NSApp.mainMenu == nil {
        NSApp.mainMenu = NSMenu()
    }
    guard NSApp.mainMenu?.items.contains(where: { $0.submenu?.title == "Edit" || $0.title == "Edit" }) != true else { return }
    let editItem = NSMenuItem(title: "Edit", action: nil, keyEquivalent: "")
    let editMenu = NSMenu(title: "Edit")
    editMenu.addItem(withTitle: "Undo", action: Selector(("undo:")), keyEquivalent: "z")
    editMenu.addItem(withTitle: "Redo", action: Selector(("redo:")), keyEquivalent: "Z")
    editMenu.addItem(.separator())
    editMenu.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
    editMenu.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
    editMenu.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
    editMenu.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
    editItem.submenu = editMenu
    NSApp.mainMenu?.addItem(editItem)
}
```

### Rule 1.2 — Keyboard Shortcuts for All Menu Items

Every menu item that performs an action must have a keyboard shortcut. Use standard shortcuts for standard actions (Cmd+C, Cmd+V, Cmd+Z, etc.). Custom shortcuts should use Cmd plus a letter. Reserve Cmd+Shift, Cmd+Option, and Cmd+Ctrl combos for secondary actions.

**Standard Shortcut Reference:**

| Action | Shortcut |
|--------|----------|
| New | Cmd+N |
| Open | Cmd+O |
| Close | Cmd+W |
| Save | Cmd+S |
| Save As | Cmd+Shift+S |
| Print | Cmd+P |
| Undo | Cmd+Z |
| Redo | Cmd+Shift+Z |
| Cut | Cmd+X |
| Copy | Cmd+C |
| Paste | Cmd+V |
| Select All | Cmd+A |
| Find | Cmd+F |
| Find Next | Cmd+G |
| Preferences/Settings | Cmd+, |
| Hide App | Cmd+H |
| Quit | Cmd+Q |
| Minimize | Cmd+M |
| Fullscreen | Cmd+Ctrl+F |

### Rule 1.3 — Dynamic Menu Updates

Menu items must reflect current state. Disable items that are not applicable. Update titles to match context (e.g., "Undo Typing" not just "Undo"). Toggle checkmarks for on/off states.

```swift
// SwiftUI — Add sidebar toggle alongside existing toolbar menu commands
CommandGroup(after: .toolbar) {
    Button(showingSidebar ? "Hide Sidebar" : "Show Sidebar") {
        showingSidebar.toggle()
    }
    .keyboardShortcut("S", modifiers: [.command, .control])
}
```

```swift
// AppKit — Validate menu items
override func validateMenuItem(_ menuItem: NSMenuItem) -> Bool {
    if menuItem.action == #selector(delete(_:)) {
        menuItem.title = selectedItems.count > 1 ? "Delete \(selectedItems.count) Items" : "Delete"
        return !selectedItems.isEmpty
    }
    return super.validateMenuItem(menuItem)
}
```

### Rule 1.4 — Contextual Menus

Provide right-click context menus on all interactive elements. Context menus should contain the most relevant subset of menu bar actions for the clicked element, plus element-specific actions.

```swift
// SwiftUI
Text(item.name)
    .contextMenu {
        Button("Rename...") { rename(item) }
        Button("Duplicate") { duplicate(item) }
        Divider()
        Button("Delete", role: .destructive) { delete(item) }
    }
```

### Rule 1.5 — App Menu Structure

The App menu (leftmost, bold app name) must contain: About, Preferences/Settings (Cmd+,), Services submenu, Hide App (Cmd+H), Hide Others (Cmd+Option+H), Show All, Quit (Cmd+Q). Never rename or remove these standard items.

```swift
// SwiftUI — Settings scene
@main
struct MyApp: App {
    var body: some Scene {
        WindowGroup { ContentView() }
        Settings { SettingsView() }  // Automatically wired to Cmd+,
    }
}
```

### Rule 1.6 — Stable Command Names and Locations

Treat the menu bar as the app's command memory. Keep common actions in consistent menus with stable names and shortcuts so users recognize them quickly instead of searching for context-specific variants.

---

## 2. Windows (CRITICAL)

Mac users expect full control over window size, position, and lifecycle. An app that fights window management feels fundamentally broken on the Mac.

### Rule 2.1 — Resizable with Sensible Minimums

All main windows must be freely resizable. Set a minimum size that keeps the UI usable. Never set a maximum size unless the content truly cannot scale (rare).

```swift
// SwiftUI
WindowGroup {
    ContentView()
        .frame(minWidth: 600, minHeight: 400)
}
.defaultSize(width: 900, height: 600)
```

```swift
// AppKit
window.minSize = NSSize(width: 600, height: 400)
window.setContentSize(NSSize(width: 900, height: 600))
```

### Rule 2.2 — Support Fullscreen and Split View

Opt into native fullscreen by setting the appropriate window collection behavior. The green traffic-light button must either enter fullscreen or show the tile picker.

```swift
// AppKit
window.collectionBehavior.insert(.fullScreenPrimary)
```

SwiftUI windows get fullscreen support automatically.

### Rule 2.3 — Multiple Windows

Unless your app is a single-purpose utility, support multiple windows. Document-based apps must allow multiple documents open simultaneously. Use `WindowGroup` or `DocumentGroup` in SwiftUI.

```swift
// SwiftUI — Document-based app
@main
struct TextEditorApp: App {
    var body: some Scene {
        DocumentGroup(newDocument: TextDocument()) { file in
            TextEditorView(document: file.$document)
        }
    }
}
```

### Rule 2.4 — Title Bar Shows Document Info

For document-based apps, the title bar must show the document name. Support proxy icon dragging. Show edited state (dot in close button). Support title bar renaming on click.

```swift
// AppKit
window.representedURL = document.fileURL
window.title = document.displayName
window.isDocumentEdited = document.hasUnsavedChanges
```

```swift
// SwiftUI — NavigationSplitView titles
NavigationSplitView {
    SidebarView()
} detail: {
    DetailView()
        .navigationTitle(document.name)
}
```

### Rule 2.5 — Remember Window State

Persist window position, size, and state across launches. Use `NSWindow.setFrameAutosaveName` or SwiftUI's built-in state restoration.

```swift
// AppKit
window.setFrameAutosaveName("MainWindow")

// SwiftUI — Automatic with WindowGroup
WindowGroup(id: "main") {
    ContentView()
}
.defaultPosition(.center)
```

### Rule 2.6 — Traffic Light Buttons

Never hide or reposition the close (red), minimize (yellow), or zoom (green) buttons. They must remain in the top-left corner. Keep standard unified-toolbar and scrolling split-view windows on `window.titlebarAppearsTransparent = false` with `window.toolbarStyle = .unified` so AppKit preserves traffic lights, titlebar hit testing, and the scroll-edge material pocket.

```swift
// AppKit — Standard unified toolbar above scrolling content (keeps scroll-edge separation)
window.titlebarAppearsTransparent = false
window.toolbarStyle = .unified
window.styleMask.insert(.fullSizeContentView)
```

Set `window.titlebarAppearsTransparent = true` with `.fullSizeContentView` **only** on non-scrolling custom canvases or media views, or where content is explicitly inset below `window.contentLayoutRect` with its own top mask. Enabling `titlebarAppearsTransparent = true` on a scrolling unified toolbar strips the native titlebar background and macOS 26+ scroll-edge blur pocket, allowing scrolled cards and buttons to collide directly with toolbar titles and floating capsules.

### Rule 2.7 — Size from the pane, not the screen

- Measure the **usable pane in points** after sidebars, dividers, inspector, scroll insets and outer margins. Re-evaluate on divider drag and sidebar toggles, even if the window size didn't change. Don't raise the window minimum just to hide a broken row.
- For `n` equal columns, each gets `(usableWidth − (n − 1) × gap) / n`. Budget **outer** tile widths: an inner `minWidth: 200` followed by 14 pt padding on both sides needs 228 pt, not 200. With 654 pt and two 12 pt gaps, three columns get 210 pt each. Let flexible content shrink (`.frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)`) and remove conflicting inner minima. If the content genuinely needs 228 pt, reduce the column count. In AppKit, give the flexible label lower compression resistance than the action group.
- Keep time, count and actions distinct from the flexible summary. Budget the **longest localized** short action (e.g. “在访达中显示” / “Show in Finder”). Use `.lineLimit(1)` and, **only if it fits**, `.fixedSize(horizontal: true, vertical: false)` on that control, not the row. [Fixed size can exceed a parent's bounds](https://developer.apple.com/documentation/swiftui/view/fixedsize(horizontal:vertical:)). Don't mask overflow with `.clipped()` or shrink all text.
- When the row cannot fit, move the summary or actions to another line, group a count with its unit, and demote optional badges before truncating essential text. Give truncated paths a way to reveal the full value. On macOS 13+, [ViewThatFits](https://developer.apple.com/documentation/swiftui/viewthatfits) with `.horizontal` compares **ideal widths** in preference order: supply a compact last choice that actually works. Use the measured pane when ideal size doesn't represent the required columns.

---

## 3. Toolbars (HIGH)

Toolbars are the secondary command surface after the menu bar. They provide quick access to frequent actions and should be customizable.

### Rule 3.1 — Unified Title Bar and Toolbar

Use the unified title bar + toolbar style for a modern appearance. The toolbar sits in the title bar area, saving vertical space.

```swift
// SwiftUI
WindowGroup {
    ContentView()
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                Button(action: compose) {
                    Label("Compose", systemImage: "square.and.pencil")
                }
            }
        }
}
.windowToolbarStyle(.unified)
```

```swift
// AppKit
window.titleVisibility = .hidden
window.toolbarStyle = .unified
```

Three platform details govern unified toolbars on macOS 13–26+:

- **Scroll-edge separation and single title:** Keep `window.titlebarAppearsTransparent = false` above scrolling panes so macOS renders the unified toolbar's scroll-edge pocket/material (on macOS 26+, customize only via `.scrollEdgeEffectStyle(_:for: .top)` when needed). Do not repeat the same app title in both the sidebar header and the adjacent unified toolbar.
- **Bidirectional double-click zoom/restore:** Respect the user's `AppleActionOnDoubleClick` setting (`Maximize`/zoom, `Minimize`, or `None`) across non-interactive toolbar and sidebar-header regions in **both** directions—expand and restore. When a window restores already filling the screen via `setFrameAutosaveName`, persist or fall back to a sensible unzoomed user frame so restore stays reachable. Check two SwiftUI hit-test dead zones: `.navigationSubtitle(_:)` places a full-width `NSStackView` across the lower band of a 52 pt unified toolbar that swallows double-clicks, and `.fullSizeContentView` `NavigationSplitView` columns let `NSHostingView` intercept double-clicks in the empty band above the sidebar.
- **Linked SDK gating (`LC_BUILD_VERSION`):** AppKit and SwiftUI gate modern `NSToolbar` attachment and macOS 26+ Liquid Glass window chrome on the main executable's Mach-O `LC_BUILD_VERSION` **`sdk`** version, not just `minos`. When building a standalone `.app` with SwiftPM and an older deployment target (such as `.macOS(.v13)`), pass `-Xlinker -platform_version -Xlinker macos -Xlinker <minOS> -Xlinker <hostSDK>` (or build via Xcode) and verify the packaged `.app` binary with `otool -l`. `swift test` runs inside Xcode's current-SDK `xctest` host and can show a working 52 pt toolbar even when a `swift build` `.app` links an older `sdk` and drops `NSToolbar` at runtime.

### Rule 3.2 — User-Customizable Toolbars

Allow users to add, remove, and rearrange toolbar items. Provide a default set and a superset of available items.

```swift
// SwiftUI — Customizable toolbar
.toolbar(id: "main") {
    ToolbarItem(id: "compose", placement: .primaryAction) {
        Button(action: compose) {
            Label("Compose", systemImage: "square.and.pencil")
        }
    }
    ToolbarItem(id: "filter", placement: .secondaryAction) {
        Button(action: toggleFilter) {
            Label("Filter", systemImage: "line.3.horizontal.decrease")
        }
    }
}
.toolbarRole(.editor)
```

### Rule 3.3 — Segmented Controls for View Switching

Use a segmented control or picker in the toolbar for switching between content views (e.g., List/Grid/Column). This is a toolbar pattern, not a tab bar.

```swift
// SwiftUI
ToolbarItem(placement: .principal) {
    Picker("View Mode", selection: $viewMode) {
        Label("List", systemImage: "list.bullet").tag(ViewMode.list)
        Label("Grid", systemImage: "square.grid.2x2").tag(ViewMode.grid)
        Label("Column", systemImage: "rectangle.split.3x1").tag(ViewMode.column)
    }
    .pickerStyle(.segmented)
}
```

### Rule 3.4 — Search Field in Toolbar

Place the search field in the trailing area of the toolbar. Use `.searchable()` in SwiftUI for standard search behavior with suggestions and tokens.

```swift
// SwiftUI
NavigationSplitView {
    SidebarView()
} detail: {
    ContentListView()
        .searchable(text: $searchText, placement: .toolbar, prompt: "Search items")
        .searchSuggestions {
            ForEach(suggestions) { suggestion in
                Text(suggestion.title).searchCompletion(suggestion.title)
            }
        }
}
```

### Rule 3.5 — Toolbar Labels and Icons

Toolbar items should have both an icon (SF Symbol) and a text label. In compact mode, show icons only. Prefer labeled icons for discoverability. Use `Label` to supply both.

**SwiftUI `Menu` indicator:** macOS `Menu` styles (including `.borderlessButton` and button-styled menus) draw a system disclosure chevron automatically. Omit `chevron.down` from the `Menu` label, or set `.menuIndicator(.hidden)` (macOS 12+) when rendering a custom chevron—never render both.

---

## 4. Sidebars (HIGH)

Sidebars are the primary navigation surface for Mac apps. They appear on the leading edge and provide persistent access to top-level sections and content libraries.

### Rule 4.1 — Leading Edge, Collapsible

Place the sidebar on the left (leading) edge. Make it collapsible via the toolbar button or a keyboard shortcut. Apple does not define a universal sidebar shortcut — choose one appropriate for your app (e.g., Cmd+Ctrl+S is common but not guaranteed to be free in all apps). Persist collapsed state.

```swift
// SwiftUI
NavigationSplitView(columnVisibility: $columnVisibility) {
    List(selection: $selection) {
        Section("Library") {
            Label("All Items", systemImage: "tray.full")
            Label("Favorites", systemImage: "star")
            Label("Recent", systemImage: "clock")
        }
        Section("Tags") {
            ForEach(tags) { tag in
                Label(tag.name, systemImage: "tag")
            }
        }
    }
    .navigationSplitViewColumnWidth(min: 180, ideal: 220, max: 320)
} detail: {
    DetailView(selection: selection)
}
.navigationSplitViewStyle(.prominentDetail)
```

### Rule 4.2 — Source List Style

Use the source list style (`.listStyle(.sidebar)`) for content-library navigation. Source lists have a translucent background that shows the desktop or window behind them with vibrancy effects.

```swift
// SwiftUI
List(selection: $selection) {
    ForEach(sections) { section in
        Section(section.name) {
            ForEach(section.items) { item in
                NavigationLink(value: item) {
                    Label(item.name, systemImage: item.icon)
                }
            }
        }
    }
}
.listStyle(.sidebar)
```

### Rule 4.3 — Outline Views for Hierarchies

When content is hierarchical (e.g., folder trees, project structures), use disclosure groups or outline views to let users expand and collapse levels.

```swift
// SwiftUI — Recursive outline
List(selection: $selection) {
    OutlineGroup(rootNodes, children: \.children) { node in
        Label(node.name, systemImage: node.icon)
    }
}
```

### Rule 4.4 — Drag to Reorder

Sidebar items that can be reordered (bookmarks, favorites, custom sections) must support drag-to-reorder. Implement `onMove` or `NSOutlineView` drag delegates.

```swift
// SwiftUI
ForEach(favorites) { item in
    Label(item.name, systemImage: item.icon)
}
.onMove { source, destination in
    favorites.move(fromOffsets: source, toOffset: destination)
}
```

### Rule 4.5 — Badge Counts

Show badge counts on sidebar items for unread counts, pending items, or notifications. Use the `.badge()` modifier.

```swift
// SwiftUI
Label("Inbox", systemImage: "tray")
    .badge(unreadCount)
```

---

## 5. Keyboard (CRITICAL)

Mac users rely on keyboard shortcuts more than any other platform. An app without comprehensive keyboard support is a broken Mac app.

### Rule 5.1 — Cmd Shortcuts for Everything

Every action reachable by mouse must have a keyboard equivalent. Primary actions use Cmd+letter. Secondary actions use Cmd+Shift or Cmd+Option. Tertiary actions use Cmd+Ctrl.

**Keyboard Shortcut Conventions:**

| Modifier Pattern | Usage |
|-----------------|-------|
| Cmd+letter | Primary actions (New, Open, Save, etc.) |
| Cmd+Shift+letter | Variant of primary (Save As, Find Previous) |
| Cmd+Option+letter | Alternative mode (Paste and Match Style) |
| Cmd+Ctrl+letter | Window/view controls (Fullscreen, Sidebar) |
| Ctrl+letter | Emacs-style text navigation (acceptable) |
| Fn+key | System functions (F11 Show Desktop, etc.) |

### Rule 5.2 — Full Keyboard Navigation

Support Tab to move between controls. Support arrow keys within lists, grids, and tables. Support Shift+Tab for reverse navigation. Use `focusable()` and `@FocusState` in SwiftUI.

```swift
// SwiftUI — Focus management
struct ContentView: View {
    @FocusState private var focusedField: Field?

    var body: some View {
        VStack {
            TextField("Name", text: $name)
                .focused($focusedField, equals: .name)
            TextField("Email", text: $email)
                .focused($focusedField, equals: .email)
        }
        .onSubmit { advanceFocus() }
    }
}
```

### Rule 5.3 — Escape to Cancel or Close

Esc must dismiss popovers, sheets, dialogs, and cancel in-progress operations. In text fields, Esc reverts to the previous value. In modal dialogs, Esc is equivalent to clicking Cancel.

```swift
// SwiftUI — Sheet with Esc support (automatic)
.sheet(isPresented: $showingSheet) {
    SheetView()  // Esc dismisses automatically
}

// AppKit — Custom responder
override func cancelOperation(_ sender: Any?) {
    dismiss(nil)
}
```

### Rule 5.4 — Return for Default Action

In dialogs and forms, Return/Enter activates the default button (visually emphasized in blue). The default button is always the safest primary action.

```swift
// SwiftUI
Button("Save") { save() }
    .keyboardShortcut(.defaultAction)  // Enter key

Button("Cancel") { cancel() }
    .keyboardShortcut(.cancelAction)   // Esc key
```

### Rule 5.5 — Delete for Removal

The Delete key (Backspace) must remove selected items in lists, tables, and collections. Cmd+Delete for more destructive removal (move to Trash). Always support Cmd+Z to undo deletion.

### Rule 5.6 — Space for Quick Look

When items support previewing, Space bar should invoke Quick Look. Use the `QLPreviewPanel` API in AppKit or `.quickLookPreview()` in SwiftUI.

```swift
// SwiftUI
List(selection: $selection) {
    ForEach(files) { file in
        FileRow(file: file)
    }
}
.quickLookPreview($quickLookItem, in: files)
```

### Rule 5.7 — Arrow Key Navigation

In lists and grids, Up/Down arrow keys move selection. Left/Right collapse/expand disclosure groups or navigate columns. Cmd+Up goes to the beginning, Cmd+Down goes to the end.

---

## 6. Pointer and Mouse (HIGH)

Mac is a pointer-driven platform. Every interactive element must respond to hover, click, right-click, and drag.

### Rule 6.1 — Hover States

Change emphasis, not layout. Keep the full trailing action slot in the row at rest. Inserting a button into an `HStack` on hover changes both the available text width and the stack's spacing. Keep the action outside the adaptive content so it retains focus. Never include counts or timestamps in a string that can truncate; pass localized metadata separately.

```swift
@available(macOS 13.0, *)
struct HoverableRow: View {
    let summary: String
    let countLabel: String
    let timestamp: String
    let onDelete: () -> Void
    @State private var isHovered = false

    private var title: some View {
        Text(summary).lineLimit(1).truncationMode(.middle).help(summary)
    }

    private var metadata: some View {
        HStack(spacing: 8) {
            Text(countLabel)
            Text(timestamp)
        }
        .font(.callout).monospacedDigit()
        .fixedSize(horizontal: false, vertical: true)
    }

    var body: some View {
        HStack(spacing: 8) {
            ViewThatFits(in: .horizontal) {
                HStack(spacing: 8) {
                    title
                    Spacer(minLength: 0)
                    metadata
                }
                VStack(alignment: .leading, spacing: 4) {
                    title
                    metadata
                }
            }
            .frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
            Button(role: .destructive, action: onDelete) {
                Label("Delete entry", systemImage: "trash")
                    .labelStyle(.iconOnly)
                    .frame(minWidth: 24, minHeight: 24)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.borderless)
            .fixedSize()
        }
        .padding(8)
        .background(isHovered ? Color.primary.opacity(0.06) : .clear,
                    in: RoundedRectangle(cornerRadius: 6))
        .onHover { isHovered = $0 }
    }
}
```

If an action must appear on hover, keep a constant slot and vary visibility, not its size. A trailing `.overlay` **does not reserve space**: inset the text by the full target width plus a gap in every state. Don't nest buttons. `opacity(0)` alone is not an input policy: disable hit testing and keyboard focus for hidden duplicates, hide them from accessibility, and keep an equivalent named action available by keyboard and VoiceOver. Never hide a focused control on pointer exit.

### Rule 6.2 — Right-Click Context Menus

Every interactive element must respond to right-click with a contextual menu. The context menu should contain the most relevant actions for the clicked item.

### Rule 6.3 — Drag and Drop

Support drag and drop for content manipulation: reordering items, moving between containers, importing files from Finder, and exporting content.

```swift
// SwiftUI — Drag and drop
ForEach(items) { item in
    ItemView(item: item)
        .draggable(item)
}
.dropDestination(for: Item.self) { items, location in
    handleDrop(items, at: location)
    return true
}
```

```swift
// Accepting file drops from Finder
.dropDestination(for: URL.self) { urls, location in
    importFiles(urls)
    return true
}
```

### Rule 6.4 — Scroll Behavior

Support both trackpad (smooth/inertial) and mouse wheel (discrete) scrolling. Use elastic/bounce scrolling at content boundaries. Support horizontal scrolling where appropriate.

- **Variable-height rows and bottom pinning:** `ScrollView` + `LazyVStack` estimates unrealized row heights. Large expandable disclosures or multi-hundred-line items paired with `ScrollViewReader.scrollTo(_:anchor: .bottom)` can severely overestimate `NSScrollView` document height, leaving multi-thousand-point blank voids or jumping into an empty viewport. Key group/row IDs to the item or turn start (never changing when children append), place vertical content padding *inside* the top/bottom scroll sentinels, cap oversized inline text behind a collapsible preview (~12–16 lines, avoiding huge single text layers that hit Metal texture height limits), and use an eager `VStack` for bounded pages (up to ~100–200 items) when exact bottom pinning is required.
- **Decorations in non-lazy `VStack` rows:** Inside `ScrollView -> VStack`, never place vertical timeline rails or dividers with `.frame(maxHeight: .infinity)` directly in a row's `HStack`, which stretches non-terminal rows vertically. Attach rails in `.background` or `.overlay` so row height comes purely from content.
- **Prepended history and live tailing:** When loading older pages on upward scroll, compensate scroll offset only after `documentView` height actually increases from inserted items—never when a loading spinner appears. Auto-scroll on live updates only when the user is near the latest edge, and protect active CJK IME composition (`NSTextInputClient.hasMarkedText()`; see `interaction-design`).

```swift
struct LogRow: View {
    let summary: String
    let isLast: Bool

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 8) {
            Circle()
                .frame(width: 8, height: 8)
            Text(summary)
                .frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
        }
        .padding(.vertical, 6)
        .background(alignment: .topLeading) {
            // Keep rails out of HStack height negotiation so non-terminal rows stay compact.
            if !isLast {
                Rectangle()
                    .fill(Color.secondary.opacity(0.35))
                    .frame(width: 1)
                    .padding(.leading, 3.5)
                    .padding(.top, 14)
            }
        }
    }
}
```

### Rule 6.5 — Cursor Changes

Change the cursor to indicate affordances: pointer for clickable elements, I-beam for text, crosshair for drawing, resize handles at window/splitter edges, grab hand for draggable content.

```swift
// AppKit — Custom cursor
override func resetCursorRects() {
    addCursorRect(bounds, cursor: .crosshair)
}
```

### Rule 6.6 — Multi-Selection

Support Cmd+Click for non-contiguous selection and Shift+Click for range selection in lists, tables, and grids. This is a deeply ingrained Mac interaction pattern.

```swift
// SwiftUI — Tables with multi-selection
Table(items, selection: $selectedItems) {
    TableColumn("Name", value: \.name)
    TableColumn("Date", value: \.dateFormatted)
    TableColumn("Size", value: \.sizeFormatted)
}
```

---

## 7. Notifications and Alerts (MEDIUM)

Mac users are protective of their attention. Only interrupt when truly necessary.

### Rule 7.1 — Use Notification Center Appropriately

Send notifications only for events that happen outside the app or require user action. Never notify for routine operations. Notifications must be actionable.

```swift
// UserNotifications
let content = UNMutableNotificationContent()
content.title = "Download Complete"
content.body = "project-assets.zip is ready"
content.categoryIdentifier = "DOWNLOAD"
content.sound = .default

let request = UNNotificationRequest(identifier: UUID().uuidString, content: content, trigger: nil)
UNUserNotificationCenter.current().add(request)
```

### Rule 7.2 — Alerts with Suppression Option

For recurring alerts, provide a "Do not show this again" checkbox. Respect the user's choice and persist it.

```swift
// AppKit — Alert with suppression
let alert = NSAlert()
alert.messageText = "Remove from library?"
alert.informativeText = "The file will be moved to the Trash."
alert.alertStyle = .warning
alert.addButton(withTitle: "Remove")
alert.addButton(withTitle: "Cancel")
alert.showsSuppressionButton = true
alert.suppressionButton?.title = "Do not ask again"

let response = alert.runModal()
if alert.suppressionButton?.state == .on {
    UserDefaults.standard.set(true, forKey: "suppressRemoveAlert")
}
```

### Rule 7.3 — Don't Interrupt Unnecessarily

Never show alerts for successful operations. Use inline status indicators, toolbar badges, or subtle animations instead. Reserve modal alerts for destructive or irreversible actions.

### Rule 7.4 — Dock Badge

Show a badge on the Dock icon for notification counts. Clear it promptly when the user addresses the notifications.

```swift
// AppKit
NSApp.dockTile.badgeLabel = unreadCount > 0 ? "\(unreadCount)" : nil
```

### Rule 7.5 — Match Feedback to Cognitive Cost

Routine actions should acknowledge completion with inline status, toolbar state, or a subtle animation. Use modal alerts only when the user must stop, evaluate consequences, and choose.

---

## 8. System Integration (MEDIUM)

Mac apps exist in a rich ecosystem. Deep integration makes an app feel native.

### Rule 8.1 — Dock Icon and Menus

Provide a high-quality 1024x1024 app icon. Support Dock right-click menus for quick actions. Show recent documents in the Dock menu.

```swift
// AppKit — Dock menu
override func applicationDockMenu(_ sender: NSApplication) -> NSMenu? {
    let menu = NSMenu()
    menu.addItem(withTitle: "New Window", action: #selector(newWindow(_:)), keyEquivalent: "")
    menu.addItem(withTitle: "New Document", action: #selector(newDocument(_:)), keyEquivalent: "")
    menu.addItem(.separator())
    for doc in recentDocuments.prefix(5) {
        menu.addItem(withTitle: doc.name, action: #selector(openRecent(_:)), keyEquivalent: "")
    }
    return menu
}
```

### Rule 8.2 — Spotlight Integration

Index app content for Spotlight search using `CSSearchableItem` and Core Spotlight. Users expect to find app content via Cmd+Space.

```swift
import CoreSpotlight

let attributeSet = CSSearchableItemAttributeSet(contentType: .text)
attributeSet.title = document.title
attributeSet.contentDescription = document.summary
attributeSet.thumbnailData = document.thumbnail?.pngData()

let item = CSSearchableItem(uniqueIdentifier: document.id, domainIdentifier: "documents", attributeSet: attributeSet)
CSSearchableIndex.default().indexSearchableItems([item])
```

### Rule 8.3 — Quick Look Support

Provide Quick Look previews for custom file types via a Quick Look Preview Extension. Users expect Space to preview any file in Finder.

### Rule 8.4 — Share Extensions

Implement the Share menu so users can share content from your app to Messages, Mail, Notes, etc. Also accept shared content from other apps.

```swift
// SwiftUI
ShareLink(item: document.url) {
    Label("Share", systemImage: "square.and.arrow.up")
}
```

### Rule 8.5 — Services Menu

Register for the Services menu to receive text, URLs, or files from other apps. This is a uniquely Mac integration point that power users rely on.

### Rule 8.6 — Shortcuts and AppleScript

Support the Shortcuts app by providing App Intents. For advanced automation, add AppleScript/JXA scripting support via an `.sdef` scripting dictionary.

```swift
// App Intents for Shortcuts
struct CreateDocumentIntent: AppIntent {
    static var title: LocalizedStringResource = "Create Document"
    static var description = IntentDescription("Creates a new document with the given title.")

    @Parameter(title: "Title")
    var title: String

    func perform() async throws -> some IntentResult {
        let doc = DocumentManager.shared.create(title: title)
        return .result(value: doc.title)
    }
}
```

---

## 9. Visual Design (HIGH)

Mac apps should look and feel like they belong on the platform. Use system-provided materials, fonts, and colors.

### Rule 9.1 — Use System Fonts

Use SF Pro (the system font) at standard dynamic type sizes. Use SF Mono for code. Never hardcode font sizes; use semantic styles.

```swift
// SwiftUI — Semantic font styles
Text("Title").font(.title)
Text("Headline").font(.headline)
Text("Body text").font(.body)
Text("Caption").font(.caption)
Text("let x = 42").font(.system(.body, design: .monospaced))
```

### Rule 9.2 — Vibrancy and Materials

Use system materials for sidebar and toolbar backgrounds. Vibrancy lets the desktop or underlying content show through, anchoring the app to the Mac visual language.

```swift
// SwiftUI
List { ... }
    .listStyle(.sidebar)  // Automatic vibrancy

// Custom vibrancy
ZStack {
    VisualEffectView(material: .sidebar, blendingMode: .behindWindow)
    Text("Sidebar Content")
}
```

```swift
// AppKit — Visual effect view
let visualEffect = NSVisualEffectView()
visualEffect.material = .sidebar
visualEffect.blendingMode = .behindWindow
visualEffect.state = .followsWindowActiveState
```

### Rule 9.3 — Respect System Accent Color

Use the system accent color for selection, emphasis, and interactive elements. Never override it with a fixed brand color for standard controls. Use `.accentColor` or `.tint` only on custom views when appropriate.

```swift
// SwiftUI — Follows system accent automatically
Button("Action") { doSomething() }
    .buttonStyle(.borderedProminent)  // Uses system accent color

Toggle("Enable feature", isOn: $isEnabled)  // Toggle tint follows accent
```

### Rule 9.4 — Support Dark Mode

Every view must support both Light and Dark appearances. Use semantic colors (`Color.primary`, `Color.secondary`, `.background`) rather than hardcoded colors. Test in both modes.

```swift
// SwiftUI — Semantic colors
Text("Title").foregroundStyle(.primary)
Text("Subtitle").foregroundStyle(.secondary)

RoundedRectangle(cornerRadius: 8)
    .fill(Color(nsColor: .controlBackgroundColor))

// Asset catalog: define colors for Both Appearances
// Never use Color.white or Color.black for UI surfaces
```

### Rule 9.5 — Translucency

Respect the "Reduce transparency" accessibility setting. When transparency is reduced, replace translucent materials with solid backgrounds.

```swift
// SwiftUI
@Environment(\.accessibilityReduceTransparency) var reduceTransparency

var body: some View {
    if reduceTransparency {
        Color(nsColor: .windowBackgroundColor)
    } else {
        VisualEffectView(material: .sidebar, blendingMode: .behindWindow)
    }
}
```

### Rule 9.6 — Consistent Spacing and Layout

Use 20pt standard margins, 8pt spacing between related controls, 20pt spacing between groups. Align controls to a grid. Use SwiftUI's built-in spacing or AppKit's Auto Layout with system spacing constraints.

### Rule 9.7 — Liquid Glass on macOS 26+

- Use [Apple's material hierarchy](https://developer.apple.com/design/human-interface-guidelines/materials): Liquid Glass is for the **control and navigation layer**, not repeated content. Start with system sidebars, toolbars, `Button`, `Menu` for commands and `Picker` for selection. Preserve native menus, keyboard navigation and selection indicators. Use semantic backgrounds or standard materials for independent cards, log rows and tables, not one glass group across the grid.
- For a custom floating control, size and pad the content **before** `.glassEffect(_:in:)`. Don't stack it on a control already styled with `.glass` or `.glassProminent`. Prefer regular glass; reserve clear glass for media with tested contrast. Use a compatible SDK and guard new symbols at runtime without raising the deployment target. `#available` alone cannot teach an older SDK a new symbol.

```swift
struct ApplyAction: View {
    let apply: () -> Void
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

    var body: some View {
        let button = Button("Apply", action: apply)
        if #available(macOS 26.0, *), !reduceTransparency {
            button.buttonStyle(.glassProminent)
        } else {
            button.buttonStyle(.borderedProminent)
        }
    }
}
```

- [GlassEffectContainer(spacing:)](https://developer.apple.com/documentation/swiftui/applying-liquid-glass-to-custom-views) groups related effects for rendering and morphing. Its spacing controls **proximity for blending**, not layout. `HStack`, grid or constraints set the gap. Larger effect spacing blends sooner and can join shapes at rest. [NSGlassEffectContainerView](https://developer.apple.com/documentation/appkit/nsglasseffectcontainerview) has the same distinction.
- When controls must stay visually separate, leave headroom below the **smallest measured edge gap** (e.g. effect spacing 4 pt for a 12 pt gap), or remove shared blending. This is a design margin, not an exact equality rule. Check resting and moving shapes after resizing; never use effect spacing to fix intersecting frames. A deliberate morph is a different requirement.
- Inspect labels, selection and boundaries over the actual backdrop, in light/dark and key/inactive windows. Respect Reduce Transparency, Increase Contrast and Reduce Motion; use opaque semantic surfaces for custom fallbacks. Neither nonintersecting frames nor an offscreen bitmap proves the glass stayed separate.

---

## 10. Popovers (MEDIUM)

Popovers present contextual content anchored to a control. They are common in Mac apps for options panels, color pickers, and contextual settings.

### Rule 10.1 — Use Popovers for Transient Context-Sensitive Content

Popovers attach to a source view and are dismissed by clicking outside or pressing Esc. Use them for settings or options that apply to a specific element. Do not use popovers for primary workflows or multi-step operations.

```swift
// SwiftUI
Button("Format...") { showingFormatPopover = true }
    .popover(isPresented: $showingFormatPopover, arrowEdge: .bottom) {
        FormatOptionsView()
            .frame(width: 280)
            .padding()
    }
```

### Rule 10.2 — Dismiss Popovers with Esc

Popovers must close when the user presses Esc. SwiftUI handles this automatically for `.popover`. AppKit's `NSPopover` also dismisses on Esc when `behavior` is set to `.transient` or `.semitransient`.

### Rule 10.3 — Size Popovers to Their Content

Set a reasonable width for the popover's content. Do not let the popover be wider than necessary. Content should not require scrolling unless the list is inherently long (e.g., a font picker).

---

## 11. Accessibility (CRITICAL)

Mac apps must support VoiceOver, Full Keyboard Access, Switch Control, and related assistive technologies.

### Rule 11.1 — VoiceOver Labels on All Interactive Elements

Every button, control, and interactive element must have a meaningful accessibility label. Icon-only toolbar items and image buttons must provide labels.

**Correct:**
```swift
Button(action: deleteSelected) {
    Image(systemName: "trash")
}
.accessibilityLabel("Delete selected items")
```

**Incorrect:**
```swift
Button(action: deleteSelected) {
    Image(systemName: "trash")
}
// VoiceOver reads "trash" — ambiguous without context
```

### Rule 11.2 — Full Keyboard Access

Every action reachable by mouse must also be reachable by keyboard. Tab must move focus between all controls. Arrow keys must navigate within lists, tables, and grids. No keyboard traps.

```swift
// SwiftUI — Ensure all custom views are focusable
MyCustomControl()
    .focusable()
    .onKeyPress(.return) { handleActivation(); return .handled }
```

### Rule 11.3 — Respect Reduce Motion

Disable or substitute decorative animations when the user enables Reduce Motion.

```swift
@Environment(\.accessibilityReduceMotion) var reduceMotion

var body: some View {
    ContentView()
        .animation(reduceMotion ? nil : .spring(), value: isExpanded)
}
```

### Rule 11.4 — Respect Reduce Transparency

Replace translucent materials with solid backgrounds when Reduce Transparency is enabled (see Rule 9.5).

### Rule 11.5 — Logical Focus Order

VoiceOver must traverse elements in a logical reading order (top-left to bottom-right for LTR). Use `.accessibilitySortPriority()` or `accessibilityElement(children:)` to correct order when the visual layout diverges.

### Rule 11.6 — Respond to Bold Text

When the user enables Bold Text in System Settings, custom-rendered text must adapt. SwiftUI text styles handle this automatically. For AppKit, check `NSWorkspace.shared.accessibilityDisplayShouldUseBoldText`, or use `@Environment(\.legibilityWeight)` in SwiftUI to apply heavier weights to custom text.

**Correct:**
```swift
// SwiftUI — environment handles bold text automatically for standard styles
Text("Section Header")
    .font(.headline)

// SwiftUI — custom rendering responds to legibilityWeight
@Environment(\.legibilityWeight) var legibilityWeight

var body: some View {
    Text("Custom Label")
        .fontWeight(legibilityWeight == .bold ? .bold : .regular)
}
```

**Incorrect:**
```swift
// Hardcoded weight ignores Bold Text preference
Text("Custom Label")
    .fontWeight(.regular) // Never adapts to Bold Text setting
```

### Rule 11.7 — Respond to Increase Contrast

When the user enables Increase Contrast in System Settings, custom colors must provide higher-contrast variants. Use `NSWorkspace.shared.accessibilityDisplayShouldIncreaseContrast` in AppKit, or `@Environment(\.colorSchemeContrast)` in SwiftUI to detect and apply appropriate values.

**Correct:**
```swift
// SwiftUI
@Environment(\.colorSchemeContrast) var contrast

var borderColor: Color {
    contrast == .increased ? Color.primary : Color.secondary
}

// AppKit
let shouldIncrease = NSWorkspace.shared.accessibilityDisplayShouldIncreaseContrast
let borderColor: NSColor = shouldIncrease ? .labelColor : .separatorColor
```

**Incorrect:**
```swift
// Static color ignores Increase Contrast setting
let borderColor = NSColor.separatorColor // Always low-contrast; ignores user preference
```

---

## Keyboard Shortcut Quick Reference

### Navigation
| Shortcut | Action |
|----------|--------|
| Cmd+N | New window/document |
| Cmd+O | Open |
| Cmd+W | Close window/tab |
| Cmd+Q | Quit app |
| Cmd+, | Settings/Preferences |
| Cmd+Tab | Switch apps |
| Cmd+` | Switch windows within app |
| Cmd+T | New tab |

### Editing
| Shortcut | Action |
|----------|--------|
| Cmd+Z | Undo |
| Cmd+Shift+Z | Redo |
| Cmd+X / C / V | Cut / Copy / Paste |
| Cmd+A | Select All |
| Cmd+D | Duplicate |
| Cmd+F | Find |
| Cmd+G | Find Next |
| Cmd+Shift+G | Find Previous |
| Cmd+E | Use Selection for Find |

### View
| Shortcut | Action |
|----------|--------|
| Cmd+Ctrl+F | Toggle fullscreen |
| Cmd+Ctrl+S | Toggle sidebar (app-defined; not a universal HIG standard) |
| Cmd++ / Cmd+- | Zoom in/out |
| Cmd+0 | Actual size |

---

## Evaluation Checklist

Before shipping a Mac app, verify:

### Menu Bar
- [ ] App has a complete menu bar with standard menus
- [ ] Accessory/menu-bar apps (`LSUIElement` / `.accessory`) that open text-input surfaces install a standard `Edit` menu at launch
- [ ] All actions have keyboard shortcuts
- [ ] Menu items dynamically update (enable/disable, title changes)
- [ ] Context menus on all interactive elements
- [ ] App menu has About, Settings, Hide, Quit

### Windows
- [ ] Windows are freely resizable with sensible minimums
- [ ] Default, minimum and breakpoint-adjacent pane widths fit real localized actions, long values and counts without clipped text, empty badges or orphaned units
- [ ] Fullscreen and Split View work
- [ ] Multiple windows supported (if appropriate)
- [ ] Window position and size persist across launches
- [ ] Traffic light buttons visible and functional
- [ ] Document title and edited state shown (if document-based)
- [ ] Non-interactive toolbar and sidebar-top areas support bidirectional double-click zoom/restore (respecting `AppleActionOnDoubleClick`, including autosave-restored filled windows)

### Toolbars
- [ ] Toolbar present with common actions (packaged `.app` `LC_BUILD_VERSION` links current `sdk`, not just `minos`)
- [ ] Unified toolbar above scrolling panes keeps `titlebarAppearsTransparent = false` and shows clean scroll-edge separation at mid-scroll; app title is not duplicated in sidebar and toolbar
- [ ] Toolbar is user-customizable
- [ ] Search field available in toolbar
- [ ] SwiftUI `Menu` controls do not render duplicate dropdown chevrons (`.menuIndicator(.hidden)` when using a custom arrow)

### Sidebars
- [ ] Sidebar for navigation (if app has multiple sections)
- [ ] Sidebar is collapsible
- [ ] Source list style with vibrancy

### Keyboard
- [ ] Full keyboard navigation (Tab, arrows, Enter, Esc)
- [ ] Cmd+Z undo for all destructive actions
- [ ] Space for Quick Look previews
- [ ] Delete key removes selected items
- [ ] No keyboard traps (user can always Tab out)

### Pointer
- [ ] Hover states on interactive elements
- [ ] Entering the row, crossing onto its action and leaving do not shift the title, timestamp, count or neighboring rows; no invisible hit/focus traps
- [ ] Right-click context menus everywhere
- [ ] Drag and drop for content manipulation
- [ ] Cmd+Click for multi-selection
- [ ] Appropriate cursor changes
- [ ] Scroll-to-bottom after expand/collapse and long-text rows leaves no blank void; row rails do not stretch `VStack` rows; upward pagination preserves offset after items insert; live refresh preserves CJK IME `hasMarkedText()`

### Notifications
- [ ] Notifications only for important events
- [ ] Alerts have suppression option for recurring ones
- [ ] No modal alerts for routine operations

### System Integration
- [ ] High-quality Dock icon
- [ ] Content indexed in Spotlight (if applicable)
- [ ] Share menu works
- [ ] App Intents for Shortcuts

### Visual Design
- [ ] System fonts at semantic sizes
- [ ] Dark Mode fully supported
- [ ] System accent color respected
- [ ] Translucency respects accessibility setting
- [ ] Consistent spacing on 8pt grid
- [ ] On macOS 26+, inspect real window captures for unintended fusion, tint bleed and inactive-window contrast; check the supported fallback independently

### Popovers
- [ ] Popover is anchored to its source element with an arrow pointing at it
- [ ] Pressing Esc dismisses the popover
- [ ] Popover is sized to its content without unnecessary scrolling

### Accessibility
- [ ] All icon-only toolbar items and image buttons have accessibility labels
- [ ] Every action reachable by mouse is also reachable by keyboard (Full Keyboard Access)
- [ ] Decorative animations disabled when Reduce Motion is enabled
- [ ] Translucent surfaces replaced with solid backgrounds when Reduce Transparency is enabled
- [ ] VoiceOver traversal order is logical (top-left to bottom-right)
- [ ] Bold Text preference respected (SwiftUI handles automatically; AppKit checks `accessibilityDisplayShouldUseBoldText`)
- [ ] Increase Contrast preference respected (custom colors provide higher-contrast variants via `colorSchemeContrast` or `accessibilityDisplayShouldIncreaseContrast`)

---

## Anti-Patterns

**Do not do these things in a Mac app:**

1. **No menu bar** — Every Mac app needs a menu bar. Period. A Mac app without menus is like a car without a steering wheel.

2. **Hamburger menus** — Never use a hamburger menu on Mac. The menu bar exists for this purpose. Hamburger menus signal a lazy iOS port.

3. **Tab bars at the bottom** — Mac apps use sidebars and toolbars, not iOS-style tab bars. If you need tabs, use actual document tabs in the tab bar (like Safari or Finder).

4. **Large touch-sized targets** — Mac controls should be compact (22-28pt height). Users have precise pointer input. Giant buttons waste space and look out of place.

5. **Floating action buttons** — FABs are a Material Design pattern. On Mac, place primary actions in the toolbar, menu bar, or as inline buttons.

6. **Sheet for every action** — Don't use modal sheets for simple operations. Use popovers, inline editing, or direct manipulation. Sheets should be reserved for multi-step workflows or important decisions.

7. **Custom window chrome** — Don't replace the standard title bar, traffic lights, or window controls with custom implementations. Users expect these to work consistently across all apps.

8. **Ignoring keyboard** — If a power user must reach for the mouse to perform common actions, your keyboard support is insufficient.

9. **Single-window only** — Unless your app is genuinely single-purpose (calculator, timer), support multiple windows. Users expect to Cmd+N for new windows.

10. **Fixed window size** — Non-resizable windows feel broken on Mac. Users have displays ranging from 13" laptops to 32" externals and expect to use that space.

11. **No Cmd+Z undo** — Every destructive or modifying action must be undoable. Users build muscle memory around Cmd+Z as their safety net.

12. **Notification spam** — Mac apps that send excessive notifications get their permissions revoked. Only notify for events that genuinely need attention.

13. **Ignoring Dark Mode** — A Mac app that looks wrong in Dark Mode appears abandoned. Always test both appearances.

14. **Hardcoded colors** — Use semantic system colors, not hardcoded hex values. Your colors should adapt to Light/Dark mode and accessibility settings automatically.

15. **No drag and drop** — Mac is a drag-and-drop platform. If users can see content, they expect to drag it somewhere.
