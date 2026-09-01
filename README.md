# <img src="addon/content/icons/svreader.svg" height="32" align="center" /> Split-View Reader

[![zotero target version](https://img.shields.io/badge/Zotero-8--10-green?style=flat-square&logo=zotero&logoColor=CC2936)](https://www.zotero.org)
[![Using Zotero Plugin Template](https://img.shields.io/badge/Using-Zotero%20Plugin%20Template-blue?style=flat-square&logo=github)](https://github.com/windingwind/zotero-plugin-template)

[English](README.md) | [简体中文](doc/README-zhCN.md)

---

**Split-View Reader** is a plugin for [Zotero 8-10](https://www.zotero.org/) that enables split-view reading same or different PDFs with optional primary-view action sync.

<p align="center">
  <img src="doc/example.png" width="1500" alt="Example" />
</p>

## Features

- **Split-View Mode**: View the same or different PDFs side by side in a single Zotero tab
- **Reader Toolbar Sync Toggle**: Turn synchronized page navigation on or off directly from either reader pane
- **Page-Aware Alignment**: Keep corresponding pages aligned even when the two PDFs use different page sizes or margins
- **Independent Navigation by Default**: New split views start with synchronization disabled unless you change the default in settings
- **Reader Interoperability**: Continue using Zotero annotations, translation plugins, and other reader integrations in both panes
- **Seamless Integration**: Works naturally within Zotero's reader interface

## Installation

1. Download the latest `.xpi` file from [Releases](https://github.com/MicroGrey/zotero-split-view-reader/releases)
2. In Zotero, go to `Tools` → `Plugins`
3. Click the gear icon and select `Install Plugin From File...`
4. Select the downloaded `.xpi` file

## Usage

### Quick Start with Command Palette

Press `Shift + P` to open Zotero's command palette, then select **Split View Reader** to start split-view mode.

<p align="center">
  <img src="doc/command-example.png" width="650" alt="Command Palette" />
</p>

### Synchronized Page Navigation

Each reader toolbar contains a synchronized-navigation button:

- When synchronization is **off**, click the button in either pane to enable it and make that pane the primary view.
- When synchronization is **on**, click either pane's button to disable it and navigate the two PDFs independently.
- The highlighted primary-view scrollbar shows which pane currently controls synchronized navigation.
- Scroll synchronization uses the visible page and its relative position, reducing drift between PDFs with different paper dimensions.

### Right-Click Context Menu

Right-click in either pane to access these options in an open split-view reader tab:

| Option                                       | Description                                                  |
| -------------------------------------------- | ------------------------------------------------------------ |
| **Swap PDFs**                                | Swap the PDFs between left and right panes                   |
| **Separate Views**                           | Restore the split readers as regular Zotero tabs             |
| **Close This View**                          | Close the right-clicked pane                                 |
| **Set as Primary View / Unset Primary View** | Set or clear primary control for the right-clicked pane      |
| **Change PDF in This View**                  | Replace the PDF in the right-clicked pane                    |
| **Match This View to Left/Right View**       | Sync the right-clicked pane's position and zoom to the other |

Some notes:

- Zooming with `Ctrl + mouse wheel` stays independently controlled in the current view and does not trigger sync.
- Action sync is active only while a primary view exists. Use the toolbar toggle or **Unset Primary View** from the right-click menu to turn sync off.

### Settings

Go to `Edit` → `Settings` → Click Split-View Reader to configure:

- **Enable synchronized page navigation by default**: Choose whether newly created split views start synchronized. This option is disabled by default; existing split tabs keep their saved state.
- **Follow mouse focus to switch primary view**: When enabled, focus changes can move the primary view between panes that already have an active primary view.
  > If no primary view is set, focus changes do not recreate one; use the toolbar toggle or **Set as Primary View** to enable sync again.
- **Show Split Tabs as**: Choose how split-view tab titles are displayed without affecting normal Zotero tabs.
- **Primary view scrollbar color**: Customize the RGB highlight used to identify the controlling pane.

<p align="center">
  <img src="doc/svreader-setting.png" width="700" alt="Settings" />
</p>
