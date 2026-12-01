import { ReaderGroups } from "../utils/readerGroups";

// Use Zotero's own React component so icons, hover states, close buttons and
// overflow behavior follow the installed Zotero version and theme.
export function createGroupTabBars(
  win: Window,
  tabs: any,
  model: () => ReaderGroups,
) {
  const host = win.document.getElementById("tab-bar-container")!;
  const require = (win as any).require;
  const React = require("react");
  const ReactDOM = require("react-dom");
  const TabBar = require("components/tabBar").default;
  const refs = [React.createRef(), React.createRef()];
  const rendered = ["", ""];
  const nodes = [0, 1].map((i) => {
    const el = win.document.createElementNS(
      "http://www.w3.org/1999/xhtml",
      "div",
    ) as HTMLElement;
    el.className = "svr-native-bar";
    el.dataset.group = String(i);
    // Zotero's close handler assumes a visible library tab when measuring widths.
    el.addEventListener(
      "click",
      (event) => {
        const target = event.target as Element;
        if (!target.closest?.(".tab-close")) return;
        const id = target.closest(".tab[data-id]")?.getAttribute("data-id");
        if (id && id !== "zotero-pane") {
          event.stopPropagation();
          tabs.close(id);
        }
      },
      true,
    );
    host.appendChild(el);
    return el;
  });
  let showing = false;
  const position = () => {
    const m = model();
    const vertical = showing && m.vertical;
    host.classList.toggle("svr-stacked-bars", vertical);
    const panel = win.document.getElementById(m.active[1]);
    for (const el of win.document.querySelectorAll("[data-svr-bar-space]")) {
      el.removeAttribute("data-svr-bar-space");
      (el as HTMLElement).style.removeProperty("--svr-bar-height");
    }
    const lower = nodes[1];
    for (const key of ["position", "left", "top", "width", "height", "z-index"])
      lower.style.removeProperty(key);
    (host as HTMLElement).style.removeProperty("--svr-first-width");
    if (showing && !vertical && panel) {
      const padding = parseFloat(
        win.getComputedStyle(host)?.paddingLeft || "0",
      );
      const width =
        panel.getBoundingClientRect().left -
        host.getBoundingClientRect().left -
        padding;
      (host as HTMLElement).style.setProperty(
        "--svr-first-width",
        `${Math.max(0, width)}px`,
      );
    }
    if (!vertical || !panel) return;
    const box = panel.getBoundingClientRect();
    const height = host.getBoundingClientRect().height;
    panel.setAttribute("data-svr-bar-space", "true");
    (panel as HTMLElement).style.setProperty("--svr-bar-height", `${height}px`);
    Object.assign(lower.style, {
      position: "fixed",
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
      height: `${height}px`,
      zIndex: "100",
    });
  };
  const update = () => {
    const m = model();
    nodes.forEach((node, i) => {
      node.style.display = showing ? "block" : "none";
      const ids = ["zotero-pane", ...m.groups[i]];
      const data = ids.map((id) => {
        const t = tabs._getTab(id)?.tab;
        return {
          id,
          title: t?.title || "",
          type: t?.type,
          selected: id === m.active[i],
          renderTitle: id !== "zotero-pane",
          isItemType: id !== "zotero-pane",
          icon: t?.data?.icon || null,
          audioStatus: t?.audioStatus,
        };
      });
      const signature = JSON.stringify(data);
      if (refs[i].current && rendered[i] !== signature) {
        rendered[i] = signature;
        refs[i].current.setTabs(data);
      }
    });
  };
  const roots = nodes.map((node, i) => {
    const root = ReactDOM.createRoot(node);
    root.render(
      React.createElement(TabBar, {
        ref: refs[i],
        onLoad: update,
        onTabSelect: (id: string) => tabs.select(id),
        onTabClose: (id: string) => tabs.close(id),
        onTabMove: (id: string, index: number) => {
          const m = model();
          m.move(id, i, m.groups[i][index - 1]);
          update();
        },
        onContextMenu: tabs._openMenu.bind(tabs),
        onRefocus: tabs.refocus.bind(tabs),
        onToggleAudio: tabs.toggleAudio.bind(tabs),
      }),
    );
    return root;
  });
  return {
    position,
    render(visible: boolean) {
      showing = visible;
      host.classList.toggle("svr-native-groups", visible);
      update();
    },
    destroy() {
      showing = false;
      position();
      roots.forEach((r) => r.unmount());
      nodes.forEach((n) => n.remove());
      host.classList.remove("svr-native-groups");
    },
  };
}
