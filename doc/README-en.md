# Zotero Mosaic

**A draggable, two-group PDF reading workspace for Zotero.**

Compare papers, keep supplementary material beside the main text, or read a paper
alongside a PDF research memo without switching windows.

[Download](https://github.com/MicroGrey/zotero-mosaic/releases/latest) ·
[Report an issue](https://github.com/MicroGrey/zotero-mosaic/issues) ·
[简体中文](../README.md)

## Native reader groups

- Drag a PDF tab to a left, right, top, or bottom edge to split the workspace.
- Each group has a native Zotero tab bar with its own selection and close controls.
- Reorder tabs or move them between groups. Newly opened PDFs join the active group.
- A group with a single tab is still draggable. Drop it on another group's tab bar
  or central reading area to merge; drop it at an outer edge to reposition it.
- Resize with the divider. Tab bars follow the geometry of their reading areas.
- Click the divider to swap groups or leave the layout without closing PDFs.
- Existing reader instances retain their page, zoom, and annotation state when moved.
- Scroll following is off by default. Enable it from either reader toolbar to make
  that side the source; click again to disable it. Positions are mapped by page and
  relative offset rather than by a single absolute scroll distance.

Dragging the only open PDF to an edge opens a second reader for that attachment.
Moving tabs between existing groups does not duplicate library items. Escape cancels
an active drag.

## Install and upgrade

1. Download the XPI from [Releases](https://github.com/MicroGrey/zotero-mosaic/releases/latest).
2. Open **Tools → Plugins** in Zotero.
3. Use the gear menu's **Install Plugin From File…** action.
4. Confirm the name **Zotero Mosaic** and the release version in the plugin manager.

Do not replace XPI files directly inside a Zotero profile. Mosaic retains the legacy
plugin ID and preference namespace for in-place upgrades. Its homepage and update
feed point to this independent repository.

## Scope and compatibility

Mosaic currently supports two PDF reader groups, not an arbitrary nested grid.
Group layouts are local to the current window/session and are not persisted across
restarts; Zotero still manages PDF reading state. EPUB and webpage snapshots are
outside the scope of native grouping. Toolbar controls scroll horizontally when a
pane is too narrow. Native readers preserve existing integration points, but
compatibility with every third-party plugin combination is not guaranteed.

The manifest targets Zotero 8–10. Hardware-input validation for this release was
performed on macOS with Zotero 10; other platforms and older versions have not
received equivalent manual coverage.

The older single-tab split reader remains available. With Style installed, its
Shift+P palette can find `Mosaic`, `分屏`, or `Split View Reader`. This legacy command
is not required for drag-to-group workflows.

## Version 1.6.13

Real input traces identified a stale `held` state that discarded fresh mouse presses
and let Zotero's horizontal tab dragging take over. Mouse/trackpad input now follows
one mouse-event path, with an event surface covering PDF iframes until release.
The fix was checked against live input and followed by automated regression tests.
See the [diagnosis](drag-input-diagnosis.md). Private traces and temporary runtime
instrumentation are not shipped.

## Development

```sh
npm ci
npm run build
npm run lint:check
npm test -- --exit-on-finish --no-watch
```

Builds are written to `.scaffold/build/`. Tests require Zotero and use an isolated
profile. Set `ZOTERO_PLUGIN_ZOTERO_BIN_PATH` when the binary is not auto-detected.
`SVR_TEST_XPI` accepts an absolute XPI path for a real AddonManager installation in
the test profile. `SVR_TEST_STYLE_XPI` optionally enables Style integration tests.

Maintained by **MicroGrey**. Independently hosted with the existing Git history
preserved. Licensed under [AGPL-3.0-or-later](../LICENSE); see [NOTICE](../NOTICE.md)
for source and copyright information.
