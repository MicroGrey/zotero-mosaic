# Zotero Mosaic

**Zotero 的双栏 PDF 阅读工作区。**

在同一窗口中对照论文、补充材料和 PDF 笔记。Mosaic 使用 Zotero 原生标签栏，支持拖动分组、上下或左右布局，以及可选的滚动跟随。

[下载](https://github.com/MicroGrey/zotero-mosaic/releases/latest) · [使用反馈](https://github.com/MicroGrey/zotero-mosaic/issues) · [English](doc/README-en.md)

## 功能

- **双阅读组**：左右或上下排列，每组独立切换、排序和关闭标签。
- **拖动布局**：将 PDF 标签拖到阅读区边缘以分屏，拖到另一组以移动或合并；单标签组同样支持拖动。
- **自适应标签栏**：拖动分隔线调整大小时，标签栏与所属阅读区保持对齐。
- **保留阅读状态**：移动已有标签时保留其页面、缩放和注释状态。
- **滚动跟随**：默认关闭，可从任一侧工具栏开启，以该侧为主同步页码和页内位置。
- **原生阅读体验**：沿用 Zotero 的阅读器和标签组件；窄窗格中的工具栏可横向滚动。

## 安装

1. 在 [Releases](https://github.com/MicroGrey/zotero-mosaic/releases/latest) 下载 `zotero-mosaic.xpi`。
2. 打开 Zotero 的 **工具 → 插件**。
3. 点击齿轮，选择 **Install Plugin From File… / 从文件安装插件**。
4. 选择安装包，安装完成后确认名称为 **Zotero Mosaic**。

从 Split-View Reader 升级时，Mosaic 沿用现有插件 ID 和设置，无需卸载旧版本。

## 使用

| 操作               | 方法                                           |
| ------------------ | ---------------------------------------------- |
| 创建分屏           | 将 PDF 标签拖到阅读区的左、右、上或下边缘      |
| 组内排序           | 在标签栏内拖动标签                             |
| 跨组移动           | 将标签拖到另一组的标签栏                       |
| 合并分组           | 将一组的最后一个标签拖到另一组标签栏或正文中央 |
| 调整单标签组的位置 | 将该标签拖到阅读区的外边缘                     |
| 调整窗格大小       | 拖动分隔线                                     |
| 交换整组或退出分组 | 点击分隔线，选择菜单项                         |
| 开启或关闭滚动跟随 | 点击阅读器工具栏中的跟随按钮                   |
| 取消拖动           | 按 Escape                                      |

只有一个 PDF 标签时，将其拖到边缘会打开同一附件的第二个阅读视图，不会在文库中复制附件。

## 兼容性与限制

- 安装清单支持 Zotero 8–10；已验证的手动操作环境为 macOS 和 Zotero 10。
- 当前支持两个 PDF 阅读组，不支持多层嵌套分屏、EPUB 或网页快照分组。
- 分组布局不在重启后恢复；PDF 阅读状态仍由 Zotero 保存。
- 第三方阅读插件的兼容性取决于其实现。

旧版单标签内分屏入口仍可使用。安装 Style 后，可在 `Shift+P` 面板中搜索 `Mosaic`、`分屏` 或 `Split View Reader`。

## 开发

```bash
npm ci
npm run build
npm run lint:check
npm test -- --exit-on-finish --no-watch
```

构建产物位于 `.scaffold/build/`。测试需要本机 Zotero，并使用独立测试配置。环境变量和安装包测试方法见 [开发指南](doc/DEVELOPMENT.md)。

## 许可证

由 **MicroGrey** 维护，采用 [AGPL-3.0-or-later](LICENSE) 许可证。代码来源和版权说明见 [NOTICE](NOTICE.md)。
