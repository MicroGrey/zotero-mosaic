import { calculatePageAnchoredScrollTop } from "../utils/pageSync";

export function createGroupSync() {
  let leader: number | null = Zotero.Prefs.get(
    "extensions.zotero.zotero-split-view-reader.defaultSyncEnabled",
    true,
  )
    ? 0
    : null;
  let cleanup: Array<() => void> = [];
  const clear = () => {
    const pending = cleanup;
    cleanup = [];
    for (const fn of pending) {
      try {
        fn();
      } catch {
        /* Closed reader documents may be dead wrappers. */
      }
    }
  };
  return {
    update(ids: string[], visible: boolean) {
      clear();
      if (!visible) return;
      const readers = ids.map((id) => Zotero.Reader.getByTabID(id) as any);
      const viewers = readers.map(
        (r) =>
          r?._internalReader?._primaryView?._iframeWindow?.PDFViewerApplication
            ?.pdfViewer,
      );
      const buttons: HTMLButtonElement[] = [];
      const refresh = () =>
        buttons.forEach((b, i) => {
          b.setAttribute("aria-pressed", String(leader !== null));
          b.title =
            leader === null ? "开启滚动跟随（以此侧为准）" : "关闭滚动跟随";
          b.setAttribute("aria-label", b.title);
          b.classList.toggle("active", leader !== null);
          b.dataset.primary = String(leader === i);
        });
      readers.forEach((r, i) => {
        const doc = r?._iframe?.contentDocument as Document | undefined;
        const start = doc?.querySelector(".toolbar .start");
        if (!start || !doc) return;
        const b = doc.createElement("button") as HTMLButtonElement;
        b.className = "toolbar-button svr-group-sync";
        b.setAttribute("type", "button");
        const img = doc.createElement("img");
        img.setAttribute(
          "src",
          "chrome://zotero-split-view-reader/content/icons/sync_24dp.svg",
        );
        img.setAttribute("width", "20");
        img.setAttribute("height", "20");
        b.appendChild(img);
        b.onclick = () => {
          leader = leader === null ? i : null;
          refresh();
        };
        start.prepend(b);
        buttons[i] = b;
        cleanup.push(() => b.remove());
        const viewer = viewers[i];
        const container = viewer?.container;
        if (!container) return;
        const scroll = () => {
          if (leader !== i) return;
          const target = viewers[1 - i];
          if (!target?.container || !target.pagesCount) return;
          const page = Math.max(0, viewer.currentPageNumber - 1);
          const from = viewer.getPageView(page)?.div;
          const to = target.getPageView(
            Math.min(page, target.pagesCount - 1),
          )?.div;
          if (!from || !to) return;
          const geometry = (el: HTMLElement, parent: HTMLElement) => ({
            top:
              parent.scrollTop +
              el.getBoundingClientRect().top -
              parent.getBoundingClientRect().top,
            height: el.getBoundingClientRect().height,
          });
          target.container.scrollTop = calculatePageAnchoredScrollTop(
            container.scrollTop,
            geometry(from, container),
            geometry(to, target.container),
          );
        };
        container.addEventListener("scroll", scroll, { passive: true });
        cleanup.push(() => container.removeEventListener("scroll", scroll));
      });
      refresh();
    },
    destroy: clear,
  };
}
