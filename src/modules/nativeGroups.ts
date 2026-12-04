import { ReaderGroups } from "../utils/readerGroups";
import { getString } from "../utils/locale";
import { createGroupTabBars } from "./groupTabBars";
import { createGroupSync } from "./groupSync";
import { createGroupActivity } from "./groupActivity";

const windows = new Map<Window, () => void>();
export function removeNativeGroups(win?: Window) {
  if (win) windows.get(win)?.();
  else for (const dispose of [...windows.values()]) dispose();
}

export function installNativeGroups(win: Window) {
  if (windows.has(win)) return;
  const doc = win.document;
  const tabs = (win as any).Zotero_Tabs;
  const deck = doc.getElementById("tabs-deck") as
    | (Element & ElementCSSInlineStyle)
    | null;
  if (!tabs || !deck || !doc.documentElement) return;
  const html = <K extends keyof HTMLElementTagNameMap>(tag: K) =>
    doc.createElementNS(
      "http://www.w3.org/1999/xhtml",
      tag,
    ) as HTMLElementTagNameMap[K];
  let model = new ReaderGroups();
  const groupActivity = createGroupActivity((id) => tabs.selectedID === id);
  const groupSync = createGroupSync();
  const toolbarStyles = new Map<Document, HTMLStyleElement>();
  const syncToolbars = (visible: boolean) => {
    for (const d of toolbarStyles.keys()) {
      try {
        d.documentElement?.removeAttribute("data-svr-compact");
      } catch {
        toolbarStyles.delete(d);
      }
    }
    if (!visible) return;
    for (const id of model.active) {
      const d = (Zotero.Reader.getByTabID(id) as any)?._iframe
        ?.contentDocument as Document | undefined;
      if (!d?.documentElement) continue;
      if (!toolbarStyles.has(d)) {
        const s = d.createElement("style") as HTMLStyleElement;
        s.textContent = `
          :root[data-svr-compact] .toolbar {overflow-x:auto;overflow-y:hidden;justify-content:flex-start;gap:8px;scrollbar-width:thin}
          :root[data-svr-compact] .toolbar > .start,
          :root[data-svr-compact] .toolbar > .center,
          :root[data-svr-compact] .toolbar > .end {flex:0 0 auto;position:static;transform:none;min-width:max-content}
          :root[data-svr-compact] .toolbar > .end {margin-inline-start:auto;--toolbar-placeholder-width:0px}
          :root[data-svr-compact] .toolbar #numPages {flex:0 0 auto;white-space:nowrap}
          :root[data-svr-compact] .toolbar #numPages div {position:static}
          :root[data-svr-compact] .toolbar .toolbar-button,
          :root[data-svr-compact] .toolbar #pageNumber {flex-shrink:0}
        `;
        d.documentElement.appendChild(s);
        toolbarStyles.set(d, s);
      }
      d.documentElement.setAttribute("data-svr-compact", "true");
    }
  };
  const nativeBars = createGroupTabBars(win, tabs, () => model);
  let activeSide = 0;
  let knownTabs = new Set<string>();
  let prior = "",
    source = "",
    base = "";
  let disposed = false;
  let opening = false;
  let held: {
    id: string;
    pointer: number;
    x: number;
    y: number;
    el: HTMLElement;
    old: string | null;
  } | null = null;
  const ghost = html("div");
  ghost.style.cssText =
    "display:none;position:fixed;pointer-events:none;z-index:99992;max-width:240px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:4px 8px;background:Canvas;color:CanvasText;border:1px solid GrayText;font:menu";
  doc.documentElement.appendChild(ghost);
  const tab = (id: string) => tabs._getTab(id)?.tab;
  const pdf = (id: string, allowSleeping = false) => {
    const t = tab(id);
    return (
      (t?.type === "reader" ||
        (allowSleeping &&
          ["reader-loading", "reader-unloaded"].includes(t?.type))) &&
      !t.data?.isSplitView &&
      !!Zotero.Items.get(t.data.itemID)?.isPDFAttachment()
    );
  };
  const style = html("style");
  style.textContent = `
    #tabs-deck.svr-groups {display:grid!important; position:relative; isolation:isolate; gap:5px; grid-template-rows:minmax(0,1fr);grid-template-columns:minmax(0,var(--svr-fr)) minmax(0,1fr)}
    #tabs-deck.svr-groups.svr-vertical {grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,var(--svr-fr)) minmax(0,1fr)}
    #tabs-deck.svr-groups > :not([data-svr-pane]) {display:none!important}
    #tabs-deck.svr-groups > [data-svr-pane] {-moz-subtree-hidden-only-visually:0!important}
    #tabs-deck.svr-groups > [data-svr-pane] {display:flex!important; visibility:visible!important;pointer-events:auto!important;position:relative!important;box-sizing:border-box;min-width:0;min-height:0;grid-row:1;grid-column:1}
    #tab-bar-container.svr-native-groups {display:grid!important;grid-template-columns:minmax(0,var(--svr-first-width,1fr)) minmax(0,1fr);padding-inline:var(--safe-area-start) var(--safe-area-end);box-sizing:border-box}
    #tab-bar-container.svr-native-groups::before,#tab-bar-container.svr-native-groups::after {display:none}
    #tab-bar-container.svr-native-groups.svr-stacked-bars {grid-template-columns:minmax(0,1fr)}
    #tabs-deck.svr-groups > [data-svr-bar-space] {padding-top:var(--svr-bar-height)}
    .svr-native-bar {background:var(--material-tabbar);box-sizing:border-box}
    #tab-bar-container.svr-native-groups > :not(.svr-native-bar) {display:none!important}
    #tab-bar-container > .svr-native-bar {min-width:0;overflow:hidden;grid-row:1;align-self:stretch}
    #tab-bar-container > .svr-native-bar[data-group='0'] {grid-column:1}
    #tab-bar-container > .svr-native-bar[data-group='1'] {grid-column:2}
    .svr-native-bar[data-group='1'] {border-inline-start:1px solid var(--fill-quarternary)}
    .svr-native-bar[data-group='1'] .pinned-tabs {display:none!important}
    .svr-native-bar[data-group='1'] .tabs > .tab[data-id='zotero-pane'] {display:none!important}
    #tabs-deck.svr-groups:not(.svr-vertical) > [data-svr-pane='1'] {grid-column:2}
    #tabs-deck.svr-groups.svr-vertical > [data-svr-pane='1'] {grid-row:2}
    #tab-bar-container .tab[data-svr-grouped] {display:none!important}
  `;
  doc.documentElement.appendChild(style);
  const divider = html("div"),
    shield = html("div"),
    preview = html("div");
  divider.className = "svr-divider";
  shield.className = "svr-drop-surface";
  for (const el of [divider, shield]) {
    el.style.cssText = "position:fixed;display:none;z-index:99990";
    doc.documentElement.appendChild(el);
  }
  shield.style.zIndex = "99991";
  preview.style.cssText =
    "position:absolute;display:none;pointer-events:none;background:color-mix(in srgb, AccentColor 18%,transparent);outline:2px solid AccentColor;outline-offset:-2px";
  shield.appendChild(preview);
  const popup = doc.createXULElement("menupopup");
  popup.className = "svr-group-menu";
  const swap = doc.createXULElement("menuitem");
  swap.setAttribute("label", getString("splitview-swap-panes"));
  popup.appendChild(swap);
  doc.documentElement.appendChild(popup);
  swap.addEventListener("command", () => {
    model.swap();
    render();
  });
  const exit = doc.createXULElement("menuitem");
  exit.setAttribute("label", getString("splitview-end-groups"));
  popup.appendChild(exit);
  exit.addEventListener("command", () => {
    model = new ReaderGroups();
    render();
  });
  const rect = (
    el: HTMLElement,
    x: number,
    y: number,
    width: number,
    height: number,
  ) =>
    Object.assign(el.style, {
      left: `${x}px`,
      top: `${y}px`,
      width: `${width}px`,
      height: `${height}px`,
    });
  const split = () => model.active.every(Boolean);
  const clearDrag = () => {
    const h = held;
    held = null;
    if (h) {
      if (h.old === null) h.el.removeAttribute("draggable");
      else h.el.setAttribute("draggable", h.old);
      if (doc.documentElement?.hasPointerCapture(h.pointer))
        doc.documentElement.releasePointerCapture(h.pointer);
    }
    ghost.style.display = "none";
    const wasDragging = !!source || !!h;
    source = "";
    shield.style.display = preview.style.display = "none";
    shield.style.pointerEvents = "";
    if (wasDragging)
      win.setTimeout(() => {
        if (!source && !held) render();
      }, 0);
  };
  function positionDivider() {
    nativeBars.position();
    if (!deck!.classList.contains("svr-groups")) {
      divider.style.display = "none";
      return;
    }
    const r = doc.getElementById(model.active[0])?.getBoundingClientRect();
    if (!r) return;
    if (model.vertical) rect(divider, r.left, r.bottom, r.width, 5);
    else rect(divider, r.right, r.top, 5, r.height);
    divider.style.display = "block";
    divider.style.cursor = model.vertical ? "ns-resize" : "ew-resize";
  }
  function render(selected = tabs.selectedID) {
    if (disposed) return;
    for (const id of model.groups.flat()) if (!tab(id)) model.remove(id);
    if (model.groups.some((g) => g.length) && !split()) {
      // One empty group ends the split. Restore the native deck before
      // touching any iframe that may already have been destroyed.
      model = new ReaderGroups();
      activeSide = 0;
      clearDrag();
      deck!.classList.remove("svr-groups", "svr-vertical");
      for (const panel of deck!.querySelectorAll("[data-svr-pane]"))
        panel.removeAttribute("data-svr-pane");
    }
    const currentIDs: string[] = tabs._tabs.map((t: any) => t.id);
    if (split()) {
      for (const id of currentIDs) {
        if (model.side(id) < 0 && pdf(id, true)) {
          const active = [...model.active];
          model.move(id, knownTabs.has(id) ? 0 : activeSide);
          if (knownTabs.has(id)) model.active = active;
        }
      }
    }
    knownTabs = new Set(currentIDs);
    const side = model.side(selected);
    if (side >= 0) {
      model.active[side] = selected;
      activeSide = side;
    }
    const visible = split() && side >= 0 && model.active.every((id) => pdf(id));
    nativeBars.render(visible);
    syncToolbars(visible);
    groupSync.update(model.active, visible);
    for (const el of doc.querySelectorAll("#tab-bar-container .tab[data-id]")) {
      el.toggleAttribute(
        "data-svr-grouped",
        visible &&
          !el.closest(".svr-native-bar") &&
          model.side(el.getAttribute("data-id")!) >= 0,
      );
    }
    if (visible)
      swap.setAttribute(
        "label",
        getString(
          model.vertical ? "splitview-swap-rows" : "splitview-swap-panes",
        ),
      );
    deck!.classList.toggle("svr-groups", visible);
    deck!.classList.toggle("svr-vertical", visible && model.vertical);
    deck!.style.setProperty("--svr-fr", `${model.ratio / (1 - model.ratio)}fr`);
    for (const el of deck!.querySelectorAll("[data-svr-pane]"))
      el.removeAttribute("data-svr-pane");
    if (visible)
      model.active.forEach((id, i) =>
        doc.getElementById(id)?.setAttribute("data-svr-pane", String(i)),
      );
    groupActivity.update(
      visible
        ? model.active
            .map((id) => Zotero.Reader.getByTabID(id) as any)
            .filter(Boolean)
        : [],
    );
    positionDivider();
  }
  const observer = new win.ResizeObserver(positionDivider);
  observer.observe(deck);
  win.addEventListener("resize", positionDivider);
  let resizing: { x: number; y: number; ratio: number; moved: boolean } | null =
    null;
  divider.addEventListener("pointerdown", (e: PointerEvent) => {
    if (e.button !== 0) return;
    resizing = { x: e.clientX, y: e.clientY, ratio: model.ratio, moved: false };
    if (e.isTrusted) divider.setPointerCapture(e.pointerId);
  });
  divider.addEventListener("pointermove", (e: PointerEvent) => {
    if (!resizing) return;
    const delta = model.vertical
      ? e.clientY - resizing.y
      : e.clientX - resizing.x;
    if (!resizing.moved && Math.abs(delta) < 4) return;
    resizing.moved = true;
    const r = deck.getBoundingClientRect();
    model.ratio = Math.max(
      0.15,
      Math.min(
        0.85,
        resizing.ratio + delta / (model.vertical ? r.height : r.width),
      ),
    );
    deck.style.setProperty("--svr-fr", `${model.ratio / (1 - model.ratio)}fr`);
    positionDivider();
  });
  divider.addEventListener("pointerup", (e: PointerEvent) => {
    if (resizing && !resizing.moved)
      (popup as any).openPopupAtScreen(e.screenX, e.screenY, false);
    resizing = null;
  });
  divider.onlostpointercapture = () => {
    resizing = null;
  };
  const nativeTab = (e: Event) =>
    (e.target as Element)
      ?.closest?.("#tab-bar-container .tab[data-id]")
      ?.getAttribute("data-id");
  const begin = (id: string | null | undefined, native: boolean) => {
    if (opening || !id || !pdf(id, true)) return;
    base = native ? prior : tabs.selectedID;
    if (
      !pdf(base, true) ||
      (base === id && !(split() && model.side(id) >= 0))
    ) {
      const order = [
        ...doc.querySelectorAll("#tab-bar-container .tab[data-id]"),
      ].map((el) => el.getAttribute("data-id")!);
      const i = order.indexOf(id);
      base =
        Array.from({ length: order.length }, (_, n) => [
          order[i - n - 1],
          order[i + n + 1],
        ])
          .flat()
          .find(
            (candidate) =>
              candidate && candidate !== id && pdf(candidate, true),
          ) || id;
    }
    source = id;
    // Do not rerender React tab bars while a pointer owns a tab node.
    const r = deck.getBoundingClientRect();
    rect(shield, r.left, r.top, r.width, r.height);
    shield.style.display = "block";
  };
  const start = (e: DragEvent) => {
    const id = nativeTab(e);
    if (id && (model.side(id) >= 0 || pdf(id, true))) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  };
  function destination(e: MouseEvent) {
    const r = shield.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height;
    if (!r.width || !r.height || x < 0 || x > 1 || y < 0 || y > 1) return null;
    const grouped =
      split() && (model.side(base) >= 0 || model.side(source) >= 0);
    const edges = [x, 1 - x, y, 1 - y];
    const edge = edges.indexOf(Math.min(...edges));
    if (!grouped && edges[edge] > 0.3) return null;
    const sourceSide = model.side(source);
    const reposition =
      grouped &&
      sourceSide >= 0 &&
      model.groups[sourceSide].length === 1 &&
      edges[edge] < 0.18;
    const vertical = grouped && !reposition ? model.vertical : edge >= 2;
    const side =
      grouped && !reposition
        ? Number((vertical ? y : x) >= model.ratio)
        : edge % 2;
    const ratio = grouped && vertical === model.vertical ? model.ratio : 0.5;
    const offset = side ? ratio : 0,
      size = side ? 1 - ratio : ratio;
    rect(
      preview,
      vertical ? 0 : offset * r.width,
      vertical ? offset * r.height : 0,
      vertical ? r.width : size * r.width,
      vertical ? size * r.height : r.height,
    );
    const before = undefined;
    return {
      grouped,
      reposition,
      vertical,
      side,
      before,
    };
  }
  const drop = async (e: MouseEvent) => {
    const id = source,
      d = id && destination(e);
    let anchor = base;
    clearDrag();
    if (!d || !pdf(id, true) || opening) return;
    e.preventDefault();
    e.stopPropagation();
    opening = true;
    try {
      if (!d.grouped && anchor === id) {
        const view =
          Zotero.Reader.getByTabID(id)?._internalReader?._state
            ?.primaryViewState;
        const pageIndex =
          view && "pageIndex" in view ? view.pageIndex : undefined;
        const copy = await Zotero.Reader.open(
          tab(id).data.itemID,
          Number.isInteger(pageIndex) ? { pageIndex } : undefined,
          { allowDuplicate: true, openInBackground: true },
        );
        if (!copy?.tabID) return;
        anchor = copy.tabID;
      }
      for (const target of d.grouped ? [id] : [anchor, id]) {
        if (!pdf(target) && pdf(target, true)) {
          tabs.select(target);
          for (
            let n = 0;
            n < 200 && !disposed && tab(target) && !pdf(target);
            n++
          )
            await new Promise((resolve) => win.setTimeout(resolve, 50));
        }
        if (disposed || !pdf(target)) return;
      }
      if (d.reposition) {
        if (model.side(id) !== d.side) model.swap();
        if (model.vertical !== d.vertical) model.ratio = 0.5;
        model.vertical = d.vertical;
      } else if (d.grouped) model.move(id, d.side, d.before);
      else if (!model.start(anchor, id, d.side === 0, d.vertical)) return;
      tabs.select(id);
      render();
    } catch (error) {
      Zotero.logError(error as Error);
    } finally {
      opening = false;
    }
  };
  const reorder = (el: Element, x: number) => {
    const target = el.closest(".tab[data-id]") as HTMLElement | null;
    const id = source;
    const group = el.closest(".svr-native-bar") as HTMLElement | null;
    clearDrag();
    if (target?.dataset.id === id) return;
    if (group) {
      const side = Number(group.dataset.group);
      const box = target?.getBoundingClientRect();
      const after =
        box &&
        (win.getComputedStyle(el)?.direction === "rtl"
          ? x < box.left + box.width / 2
          : x >= box.left + box.width / 2);
      const members = model.groups[side];
      const before = after
        ? members[members.indexOf(target!.dataset.id!) + 1]
        : target?.dataset.id;
      model.move(id, side, before);
      tabs.select(id);
      render();
      return;
    }
    const box = target?.getBoundingClientRect();
    const after =
      box &&
      (win.getComputedStyle(el)?.direction === "rtl"
        ? x < box.left + box.width / 2
        : x >= box.left + box.width / 2);
    const index = target
      ? tabs._getTab(target.dataset.id)?.tabIndex
      : undefined;
    tabs.move(
      id,
      index === undefined
        ? tabs._tabs.length
        : Math.max(1, index + Number(!!after)),
    );
  };
  type TabInput = MouseEvent & Partial<PointerEvent>;
  const pointerDown = (e: TabInput) => {
    // Mouse/trackpad gestures use mouse events end-to-end. A compatibility
    // mousedown must never be discarded just because pointer state exists.
    if (e.type === "pointerdown" && e.pointerType === "mouse") return;
    const id = nativeTab(e);
    const el = (e.target as Element).closest?.(
      ".tab[data-id]",
    ) as HTMLElement | null;
    if (
      opening ||
      e.isPrimary === false ||
      e.button !== 0 ||
      !id ||
      !(model.side(id) >= 0 || pdf(id, true)) ||
      !el ||
      (e.target as Element).closest(".tab-close,.tab-audio-status")
    )
      return;
    // A fresh primary press supersedes an interrupted gesture whose release
    // was delivered outside the window. Never leave subsequent drags blocked.
    if (held) clearDrag();
    prior = tabs.selectedID;
    held = {
      id,
      pointer: e.pointerId ?? -1,
      x: e.clientX,
      y: e.clientY,
      el,
      old: el.getAttribute("draggable"),
    };
    el.draggable = false;
    // The React tab can be replaced on selection/overflow. Capture on the
    // stable window root instead, and select only when a click is released.
    e.preventDefault();
    e.stopPropagation();
    try {
      if (e.pointerId !== undefined)
        doc.documentElement!.setPointerCapture(e.pointerId);
    } catch {
      /* Untrusted test pointers cannot be captured. */
    }
  };
  const pointerMove = (e: TabInput) => {
    if (!held || (e.pointerId ?? -1) !== held.pointer) return;
    if (!(e.buttons & 1)) {
      clearDrag();
      return;
    }
    if (!source) {
      if (Math.hypot(e.clientX - held.x, e.clientY - held.y) < 4) return;
      begin(held.id, true);
      if (!source) return;
      ghost.textContent = tab(source)?.title || "PDF";
      ghost.style.display = "block";
    }
    ghost.style.left = `${e.clientX + 10}px`;
    ghost.style.top = `${e.clientY + 12}px`;
    // Pointer capture already delivers motion; keep the lower tab bar hit-testable.
    shield.style.pointerEvents = held.pointer === -1 ? "auto" : "none";
    preview.style.display = destination(e) ? "block" : "none";
    e.preventDefault();
  };
  const pointerUp = (e: TabInput) => {
    if (!held || held.pointer !== (e.pointerId ?? -1)) return;
    if (!source) {
      const id = held.id;
      clearDrag();
      tabs.select(id);
      render();
      return;
    }
    shield.style.pointerEvents = "none";
    const el = doc.elementFromPoint(e.clientX, e.clientY);
    if (el?.closest("#tab-bar-container")) reorder(el, e.clientX);
    else void drop(e);
  };
  const pointerCancel = (e: PointerEvent) => {
    if (
      held?.pointer === e.pointerId &&
      (e.type !== "lostpointercapture" || e.target === doc.documentElement)
    )
      clearDrag();
  };
  win.addEventListener("pointerdown", pointerDown, true);
  win.addEventListener("mousedown", pointerDown, true);
  win.addEventListener("mousemove", pointerMove, true);
  win.addEventListener("mouseup", pointerUp, true);
  win.addEventListener("pointermove", pointerMove, true);
  win.addEventListener("pointerup", pointerUp, true);
  win.addEventListener("pointercancel", pointerCancel, true);
  win.addEventListener("lostpointercapture", pointerCancel, true);
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape" && source) clearDrag();
  };
  const focus = (e: FocusEvent) => {
    if ((e.target as Element)?.closest?.(".svr-native-bar")) return;
    const p = (e.target as Element)?.closest?.("[data-svr-pane]");
    if (p && p.id !== tabs.selectedID && !source) tabs.select(p.id);
  };
  win.addEventListener("dragstart", start, true);
  win.addEventListener("blur", clearDrag);
  doc.addEventListener("keydown", key, true);
  doc.addEventListener("focusin", focus, true);
  const token = Zotero.Notifier.registerObserver(
    {
      notify: () => {
        win.setTimeout(() => {
          if (!source && !held) render();
        }, 0);
      },
    },
    ["tab"],
  );
  windows.set(win, () => {
    disposed = true;
    groupActivity.destroy();
    groupSync.destroy();
    for (const [d, s] of toolbarStyles) {
      try {
        d.documentElement?.removeAttribute("data-svr-compact");
        s.remove();
      } catch {
        /* Reader already closed. */
      }
    }
    toolbarStyles.clear();
    nativeBars.destroy();
    clearDrag();
    ghost.remove();
    win.removeEventListener("pointerdown", pointerDown, true);
    win.removeEventListener("mousedown", pointerDown, true);
    win.removeEventListener("mousemove", pointerMove, true);
    win.removeEventListener("mouseup", pointerUp, true);
    win.removeEventListener("pointermove", pointerMove, true);
    win.removeEventListener("pointerup", pointerUp, true);
    win.removeEventListener("pointercancel", pointerCancel, true);
    win.removeEventListener("lostpointercapture", pointerCancel, true);
    windows.delete(win);
    observer.disconnect();
    win.removeEventListener("resize", positionDivider);
    Zotero.Notifier.unregisterObserver(token);
    for (const el of doc.querySelectorAll("[data-svr-grouped]"))
      el.removeAttribute("data-svr-grouped");
    win.removeEventListener("dragstart", start, true);
    win.removeEventListener("blur", clearDrag);
    doc.removeEventListener("keydown", key, true);
    doc.removeEventListener("focusin", focus, true);
    for (const el of deck.querySelectorAll("[data-svr-pane]"))
      el.removeAttribute("data-svr-pane");
    deck.classList.remove("svr-groups", "svr-vertical");
    deck.style.removeProperty("--svr-fr");
    for (const el of [shield, divider, popup, style]) el.remove();
  });
  render();
}
