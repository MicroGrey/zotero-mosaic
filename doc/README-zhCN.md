# <img src="../addon/content/icons/svreader.svg" height="32" align="center" /> Split-View Reader（分屏阅读器）

[![zotero target version](https://img.shields.io/badge/Zotero-8--10-green?style=flat-square&logo=zotero&logoColor=CC2936)](https://www.zotero.org)
[![Using Zotero Plugin Template](https://img.shields.io/badge/Using-Zotero%20Plugin%20Template-blue?style=flat-square&logo=github)](https://github.com/windingwind/zotero-plugin-template)

[English](../README.md) | [简体中文](./README-zhCN.md)

---

**Split-View Reader（分屏阅读器）** 是一款适用于 [Zotero 8-10](https://www.zotero.org/) 的插件，支持并排阅读相同或不同的 PDF，并提供可选的主视图操作同步。

<p align="center">
  <img src="example.png" width="1500" alt="示例" />
</p>

## 功能特性

- **分屏模式**：在两个并排的窗格中同时查看相同/不同的 PDF 文档
- **阅读器工具栏同步开关**：直接在任一阅读窗格中开启或关闭同步翻页
- **页面感知对齐**：即使两份 PDF 的纸张尺寸或页边距不同，也尽量保持对应页面的位置一致
- **默认独立导航**：新建分屏默认不同步，也可以在设置中修改默认行为
- **阅读器互操作性**：左右窗格均可继续使用 Zotero 注释、翻译插件及其他阅读器集成功能
- **无缝集成**：与 Zotero 阅读器界面自然融合

## 安装方法

1. 从 [Releases](https://github.com/MicroGrey/zotero-split-view-reader/releases) 下载最新的 `.xpi` 文件
2. 在 Zotero 中，点击 `工具` → `插件`
3. 点击齿轮图标，选择 `Install Plugin From File...`
4. 选择下载的 `.xpi` 文件

## 使用方法

### 通过命令面板快速启动

按 `Shift + P` 打开 Zotero 命令面板，选择 **分屏阅读器** 即可进入分屏模式。

<p align="center">
  <img src="command-example.png" width="650" alt="命令面板" />
</p>

### 同步翻页

左右阅读器工具栏中均提供同步翻页按钮：

- 同步**关闭**时，点击任一侧按钮即可开启同步，并将该侧设为主视图。
- 同步**开启**时，点击任一侧按钮即可关闭同步，随后两份 PDF 可以独立浏览。
- 主视图的滚动条会高亮显示，用于标识当前控制同步翻页的窗格。
- 滚动同步会依据当前可见页面及页内相对位置进行对齐，减少不同纸张尺寸 PDF 之间的翻页错位。

### 右键菜单操作

在任一窗格中右键点击，可使用以下选项：

| 选项                            | 说明                                     |
| ------------------------------- | ---------------------------------------- |
| **交换 PDF**                    | 交换左右窗格中的 PDF                     |
| **分离视图**                    | 将分屏中的阅读器恢复为普通 Zotero 标签页 |
| **关闭此视图**                  | 关闭触发右键菜单的视图                   |
| **设为主视图 / 取消主视图**     | 为触发右键菜单的视图设置/取消主视图      |
| **更换此视图中的 PDF**          | 更换触发右键菜单所在视图的 PDF           |
| **使此视图与左侧/右侧视图一致** | 让此视图对齐另一侧视图的位置和缩放       |

一些说明：

- 使用 `Ctrl + 鼠标滚轮` 进行缩放时，该操作保持独立控制，不会触发同步。
- 只有存在主视图时，操作同步才会生效。使用工具栏按钮或右键菜单中的 **取消主视图** 即可关闭同步。

### 设置

点击 `编辑` → `设置` → 点击 Split-View Reader 进行配置：

- **新建分屏时默认开启同步翻页**：决定新建分屏是否立即同步。此选项默认关闭，已有分屏标签页仍保留各自保存的状态。
- **跟随鼠标焦点切换主视图**：启用后，在已有主视图时，点击另一侧视图会将主视图切换到该侧
  > 如果当前没有主视图，焦点变化不会重新创建主视图；如需重新开启同步，请使用工具栏按钮或右键菜单中的 **设为主视图**。
- **显示分屏标签页为**：选择分屏标签页标题的显示方式，不影响普通 Zotero 标签页。
- **主视图滚动条颜色**：通过 RGB 数值自定义主视图滚动条的高亮颜色。

<p align="center">
  <img src="svreader-setting-zhCN.png" width="700" alt="设置" />
</p>
