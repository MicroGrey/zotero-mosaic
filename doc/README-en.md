# Zotero Mosaic

**A two-group PDF reading workspace for Zotero.**

Compare papers, supplementary material, and PDF notes in one window. Mosaic uses Zotero's native tab bars with draggable groups, horizontal or vertical layouts, and optional scroll following.

[Download](https://github.com/MicroGrey/zotero-mosaic/releases/latest) · [Report an issue](https://github.com/MicroGrey/zotero-mosaic/issues) · [简体中文](../README.md)

## Features

- **Two reader groups:** independently select, reorder, and close tabs in side-by-side or stacked panes.
- **Drag to arrange:** move PDF tabs to reading-area edges to split, or into another group to move or merge. Single-tab groups are draggable too.
- **Aligned tab bars:** tab bars follow their reading areas as the divider moves.
- **Preserved reading state:** moving existing tabs retains their page, zoom, and annotation state.
- **Optional scroll following:** disabled by default; enable it from either toolbar to use that pane as the source for page-relative navigation.
- **Native readers:** keep Zotero's reader and tab components. Toolbar controls scroll horizontally in narrow panes.

## Installation

1. Download `zotero-mosaic.xpi` from [Releases](https://github.com/MicroGrey/zotero-mosaic/releases/latest).
2. Open **Tools → Plugins** in Zotero.
3. Choose **Install Plugin From File…** from the gear menu.
4. Select the XPI and confirm the installed name is **Zotero Mosaic**.

Mosaic retains the existing plugin ID and preferences when upgrading from Split-View Reader. Uninstalling the old version is not required.

## Usage

| Action                         | Method                                                               |
| ------------------------------ | -------------------------------------------------------------------- |
| Create a split                 | Drag a PDF tab to a left, right, top, or bottom edge                 |
| Reorder tabs                   | Drag within a tab bar                                                |
| Move a tab between groups      | Drop it on the other group's tab bar                                 |
| Merge groups                   | Drop a group's last tab on the other tab bar or central reading area |
| Reposition a single-tab group  | Drop its tab at an outer reading-area edge                           |
| Resize panes                   | Drag the divider                                                     |
| Swap groups or exit the layout | Click the divider and choose a menu item                             |
| Toggle scroll following        | Click the follow button in either reader toolbar                     |
| Cancel a drag                  | Press Escape                                                         |

Dragging the only open PDF to an edge opens a second reader for the same attachment without duplicating the library item.

## Compatibility and limitations

- The manifest supports Zotero 8–10. Manual interaction testing has been performed on macOS with Zotero 10.
- Currently limited to two PDF groups. Nested grids, EPUB, and webpage-snapshot grouping are not supported.
- Group layouts are not restored after restarting; Zotero still stores PDF reading state.
- Compatibility with third-party reader plugins depends on their implementation.

The legacy single-tab split reader is also available. With Style installed, search its Shift+P palette for `Mosaic`, `分屏`, or `Split View Reader`.

## Development

```sh
npm ci
npm run build
npm run lint:check
npm test -- --exit-on-finish --no-watch
```

Builds are written to `.scaffold/build/`. Tests require Zotero and run in an isolated profile. See the [development guide](DEVELOPMENT.md) for environment variables and packaged-install testing.

## License

Maintained by **MicroGrey**. Licensed under [AGPL-3.0-or-later](../LICENSE). See [NOTICE](../NOTICE.md) for source and copyright information.
