import { assert } from "chai";

// Exercise the real reader deck, not just the tab grouping model.
describe("native PDF tab drop", function () {
  it("displays two existing reader browsers without replacing them", async function () {
    this.timeout(30000);
    const win = Zotero.getMainWindow(),
      doc = win.document;
    const tabs = (win as any).Zotero_Tabs;
    const temp = Zotero.getTempDirectory().clone();
    temp.append("svr-test.pdf");
    temp.createUnique(0, 0o600);
    const objects = [
      "<</Type /Catalog /Pages 2 0 R>>",
      "<</Type /Pages /Kids [3 0 R] /Count 1>>",
      "<</Type /Page /Parent 2 0 R /Resources <<>> /MediaBox [0 0 200 200]>>",
    ];
    let text = "%PDF-1.4\n";
    const offsets = [0];
    objects.forEach((obj, i) => {
      offsets.push(text.length);
      text += `${i + 1} 0 obj\n${obj}\nendobj\n`;
    });
    const start = text.length;
    text += `xref\n0 4\n0000000000 65535 f \n${offsets
      .slice(1)
      .map((n) => String(n).padStart(10, "0") + " 00000 n \n")
      .join("")}trailer\n<</Size 4 /Root 1 0 R>>\nstartxref\n${start}\n%%EOF\n`;
    const ids: string[] = [];
    const items: Zotero.Item[] = [];
    try {
      await Zotero.File.putContentsAsync(temp, text);
      for (let i = 0; i < 3; i++) {
        const item = await Zotero.Attachments.importFromFile({
          file: temp.path,
        });
        items.push(item);
        const reader = await Zotero.Reader.open(item.id);
        await (reader as any)._initPromise;
        ids.push((reader as any).tabID);
      }
      const [a, b, c] = ids;
      const pause = () => Zotero.Promise.delay(120);
      tabs.select(a);
      await pause();
      const node = doc.querySelector(
        `#tab-bar-container .tab[data-id="${b}"]`,
      )!;
      const transfer = new win.DataTransfer();
      const previous = doc.querySelector(
        `#tab-bar-container .tab[data-id="${a}"]`,
      )!;
      previous.dispatchEvent(
        new win.PointerEvent("pointerdown", {
          bubbles: true,
          cancelable: true,
          isPrimary: true,
          pointerId: 99,
          button: 0,
          buttons: 1,
        }),
      );
      assert.isTrue(
        node.dispatchEvent(
          new win.PointerEvent("pointerdown", {
            bubbles: true,
            cancelable: true,
            isPrimary: true,
            pointerType: "mouse",
            pointerId: 1,
            button: 0,
            buttons: 1,
          }),
        ),
        "mouse pointer events defer to the mouse gesture path",
      );
      // Real trace: a fresh mousedown arrived with an old held state. The old
      // early return silently dropped it and let native tab dragging take over.
      assert.isFalse(
        node.dispatchEvent(
          new win.MouseEvent("mousedown", {
            bubbles: true,
            cancelable: true,
            button: 0,
            buttons: 1,
          }),
        ),
        "fresh mouse press replaces stale held state",
      );
      assert.isFalse(
        node.dispatchEvent(
          new win.DragEvent("dragstart", {
            bubbles: true,
            cancelable: true,
            dataTransfer: transfer,
          }),
        ),
        "native drag is disabled before splitting as well",
      );
      assert.notInclude(Array.from(transfer.types), "zotero/tab");
      const deckRect = doc.getElementById("tabs-deck")!.getBoundingClientRect();
      doc.documentElement!.dispatchEvent(
        new win.MouseEvent("mousemove", {
          bubbles: true,
          buttons: 1,
          clientX: deckRect.right - 5,
          clientY: deckRect.top + deckRect.height / 2,
        }),
      );
      const shield = doc.querySelector(".svr-drop-surface")!;
      const r = shield.getBoundingClientRect();
      assert.equal(
        (shield as HTMLElement).style.pointerEvents,
        "auto",
        "mouse movement stays in the chrome document over reader iframes",
      );
      shield.dispatchEvent(
        new win.MouseEvent("mouseup", {
          bubbles: true,
          cancelable: true,
          clientX: r.right - 5,
          clientY: r.top + r.height / 2,
        }),
      );
      await pause();
      const group = (side: number) =>
        doc.querySelector(`.svr-native-bar[data-group="${side}"]`)!;
      const members = (side: number) =>
        Array.from(group(side).querySelectorAll(".tabs-wrapper .tab[data-id]"))
          .map((el) => el.getAttribute("data-id"))
          .filter((id) => id !== "zotero-pane");
      assert.deepEqual(
        members(0),
        [a, c],
        "third reader belongs to the left group",
      );
      assert.deepEqual(members(1), [b]);
      assert.lengthOf(
        doc.querySelectorAll("#tabs-deck .svr-strip"),
        0,
        "no secondary rectangular bars",
      );
      assert.equal(group(0).parentElement?.id, "tab-bar-container");
      assert.equal(group(1).parentElement?.id, "tab-bar-container");
      assert.isBelow(
        Math.abs(
          group(0).getBoundingClientRect().top -
            group(1).getBoundingClientRect().top,
        ),
        1,
      );
      assert.lengthOf(doc.querySelectorAll("#tabs-deck > [data-svr-pane]"), 2);
      const assertPinchWorks = async (id: string, other: string) => {
        const reader = Zotero.Reader.getByTabID(id) as any;
        const peer = Zotero.Reader.getByTabID(other) as any;
        const pdfWindow = reader._internalReader._primaryView._iframeWindow;
        const viewer = pdfWindow.PDFViewerApplication.pdfViewer;
        const peerApp =
          peer._internalReader._primaryView._iframeWindow.PDFViewerApplication;
        const peerViewer = peerApp.pdfViewer;
        assert.isTrue(
          reader._iframe.docShellIsActive,
          `visible reader ${id} must not be a background docshell`,
        );
        assert.equal(pdfWindow.document.visibilityState, "visible");
        const app = pdfWindow.PDFViewerApplication;
        // Waking the background docshell asynchronously recalculates page-width
        // zoom. Sample both baselines only after those layout updates settle.
        let previous = "",
          stable = 0;
        for (let i = 0; i < 50 && stable < 3; i++) {
          await pause();
          const current = JSON.stringify([
            viewer.currentScale,
            peerViewer.currentScale,
            viewer.container.clientWidth,
            peerViewer.container.clientWidth,
          ]);
          stable =
            current === previous && !app._isScrolling && !peerApp._isScrolling
              ? stable + 1
              : 0;
          previous = current;
        }
        assert.isAtLeast(
          stable,
          3,
          "both readers finish initial layout before pinch testing",
        );
        const scale = viewer.currentScale;
        const peerScale = peerViewer.currentScale;
        // Copy init data into the reader realm; cross-compartment dictionaries
        // otherwise lose ctrlKey/deltaY and do not represent a pinch gesture.
        const event = new pdfWindow.WheelEvent(
          "wheel",
          Components.utils.cloneInto(
            {
              bubbles: true,
              cancelable: true,
              ctrlKey: true,
              deltaY: -2,
              deltaMode: 0,
              clientX: 80,
              clientY: 80,
            },
            pdfWindow,
          ),
        );
        assert.isTrue(event.ctrlKey);
        assert.equal(event.deltaY, -2);
        viewer.container.dispatchEvent(event);
        await pause();
        assert.isAbove(
          viewer.currentScale,
          scale,
          "pinch zoom reaches this pane's PDF.js handler",
        );
        assert.equal(
          peerViewer.currentScale,
          peerScale,
          "zoom does not change the other pane",
        );
      };
      await assertPinchWorks(a, b);
      await assertPinchWorks(b, a);
      assert.isFalse(
        (Zotero.Reader.getByTabID(c) as any)._iframe.docShellIsActive,
        "hidden group tabs stay suspended",
      );
      tabs.select(c);
      await pause();
      await assertPinchWorks(c, b);
      await assertPinchWorks(b, c);
      assert.isFalse(
        (Zotero.Reader.getByTabID(a) as any)._iframe.docShellIsActive,
      );
      tabs.select(a);
      await pause();
      const resizeSplit = async (dx: number, dy: number) => {
        const divider = doc.querySelector(".svr-divider")!;
        const r = divider.getBoundingClientRect();
        for (const type of ["pointerdown", "pointermove", "pointerup"])
          divider.dispatchEvent(
            new win.PointerEvent(type, {
              bubbles: true,
              button: 0,
              pointerId: 31,
              clientX: r.left + 2 + (type === "pointerdown" ? 0 : dx),
              clientY: r.top + 2 + (type === "pointerdown" ? 0 : dy),
            }),
          );
        await pause();
      };
      await resizeSplit(70, 0);
      assert.isAtMost(
        Math.abs(
          group(1).getBoundingClientRect().left -
            doc.querySelector('[data-svr-pane="1"]')!.getBoundingClientRect()
              .left,
        ),
        1,
        "horizontal tab boundary follows divider",
      );
      await resizeSplit(-70, 0);
      const host = doc.getElementById("tab-bar-container")!;
      const safe = parseFloat(
        win.getComputedStyle(host)?.getPropertyValue("--safe-area-start") ||
          "0",
      );
      assert.isAtLeast(
        group(0).getBoundingClientRect().left -
          host.getBoundingClientRect().left,
        safe - 1,
        "window controls retain their safe area",
      );
      for (const id of [a, b]) {
        const rd = (Zotero.Reader.getByTabID(id) as any)._iframe
          .contentDocument;
        assert.isTrue(rd.documentElement.hasAttribute("data-svr-compact"));
        const sync = rd.querySelector(".svr-group-sync");
        assert.isOk(sync, "each native group has a scroll-follow button");
        assert.equal(sync.getAttribute("aria-pressed"), "false");
        sync.click();
        assert.equal(sync.getAttribute("aria-pressed"), "true");
        sync.click();
        const sections = Array.from(
          rd.querySelectorAll(
            ".toolbar > .start,.toolbar > .center,.toolbar > .end",
          ),
        ) as Element[];
        for (let i = 1; i < sections.length; i++)
          assert.isAtMost(
            sections[i - 1].getBoundingClientRect().right,
            sections[i].getBoundingClientRect().left + 1,
            "toolbar sections must not overlap",
          );
        const count = rd.querySelector("#numPages");
        if (count?.firstElementChild)
          assert.isAtMost(
            count.firstElementChild.getBoundingClientRect().right,
            count.getBoundingClientRect().right + 1,
            "page count reserves its width",
          );
      }
      assert.isOk(group(1).querySelector(".tab-close"), "native close control");
      tabs.select(b);
      await pause();
      const extra = await Zotero.Reader.open(items[1].id, undefined, {
        allowDuplicate: true,
      });
      const extraID = extra!.tabID!;
      ids.push(extraID);
      await (extra as any)._initPromise;
      await pause();
      assert.include(members(1), extraID);
      const moving = group(1).querySelector(
        `.tabs-wrapper .tab[data-id="${extraID}"]`,
      )!;
      const from = moving.getBoundingClientRect();
      const to = group(1)
        .querySelector(`.tabs-wrapper .tab[data-id="${b}"]`)!
        .getBoundingClientRect();
      const pointer = (type: string, x: number, y: number, buttons: number) =>
        moving.dispatchEvent(
          new win.PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            isPrimary: true,
            pointerId: 3,
            button: 0,
            buttons,
            clientX: x,
            clientY: y,
          }),
        );
      pointer("pointerdown", from.left + 15, from.top + 10, 1);
      pointer("pointermove", to.left + 2, to.top + 10, 1);
      await pause();
      assert.isTrue(moving.isConnected, "dragged tab survives UI updates");
      pointer("pointerup", to.left + 2, to.top + 10, 0);
      await pause();
      assert.deepEqual(
        members(1),
        [extraID, b],
        "right group can reorder tabs",
      );
      const moveTab = async (
        id: string,
        fromSide: number,
        toSide: number,
        before: string,
      ) => {
        const node = group(fromSide).querySelector(
          `.tabs-wrapper .tab[data-id="${id}"]`,
        )!;
        const a = node.getBoundingClientRect();
        const b = group(toSide)
          .querySelector(`.tabs-wrapper .tab[data-id="${before}"]`)!
          .getBoundingClientRect();
        node.dispatchEvent(
          new win.PointerEvent("pointerdown", {
            bubbles: true,
            cancelable: true,
            isPrimary: true,
            pointerId: 9,
            button: 0,
            buttons: 1,
            clientX: a.left + 20,
            clientY: a.top + 10,
          }),
        );
        // Captured events target the stable document root, not the React tab.
        for (const type of ["pointermove", "pointerup"])
          doc.documentElement!.dispatchEvent(
            new win.PointerEvent(type, {
              bubbles: true,
              cancelable: true,
              isPrimary: true,
              pointerId: 9,
              button: 0,
              buttons: type === "pointerup" ? 0 : 1,
              clientX: b.left + 2,
              clientY: b.top + 10,
            }),
          );
        await pause();
        assert.equal(members(toSide)[0], id);
      };
      await moveTab(c, 0, 0, a);
      await moveTab(c, 0, 1, extraID);
      await moveTab(c, 1, 0, a);
      for (let n = 0; n < 5; n++) {
        const tabNode = group(0).querySelector(
          `.tabs-wrapper .tab[data-id="${c}"]`,
        )!;
        const transfer = new win.DataTransfer();
        assert.isFalse(
          tabNode.dispatchEvent(
            new win.DragEvent("dragstart", {
              bubbles: true,
              cancelable: true,
              dataTransfer: transfer,
            }),
          ),
          "grouped tabs never fall back to Zotero horizontal drag",
        );
        assert.notInclude(Array.from(transfer.types), "zotero/tab");
        const rect = tabNode.getBoundingClientRect();
        tabNode.dispatchEvent(
          new win.PointerEvent("pointerdown", {
            bubbles: true,
            cancelable: true,
            isPrimary: true,
            pointerId: 9,
            button: 0,
            buttons: 1,
            clientX: rect.left + 15,
            clientY: rect.top + 10,
          }),
        );
        // Deliberately omit pointerup, then start a new drag.
        await moveTab(c, 0, 1, extraID);
        await moveTab(c, 1, 0, a);
      }
      assert.deepEqual(
        members(0),
        [c, a],
        "left and right use the same move rules",
      );
      group(1)
        .querySelector(`.tabs-wrapper .tab[data-id="${extraID}"] .tab-close`)!
        .dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
      await pause();
      assert.isNotOk(tabs._getTab(extraID)?.tab);
      ids.pop();
      group(1)
        .querySelector(`.tabs-wrapper .tab[data-id="${b}"] .tab-close`)!
        .dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
      assert.isNotOk(
        tabs._getTab(b)?.tab,
        "the real tab is closed synchronously",
      );
      // Tab notification and deferred deck-panel removal are asynchronous.
      for (
        let i = 0;
        i < 25 &&
        doc.getElementById("tabs-deck")!.classList.contains("svr-groups");
        i++
      )
        await pause();
      assert.isFalse(
        doc.getElementById("tabs-deck")!.classList.contains("svr-groups"),
        "closing the last tab exits the empty split",
      );
      assert.lengthOf(
        doc.querySelectorAll("[data-svr-pane]"),
        0,
        "no stale forced-visible reader panels",
      );
      assert.equal(
        (doc.querySelector(".svr-drop-surface") as HTMLElement).style.display,
        "none",
      );
      tabs.select(a);
      await pause();
      assert.equal(tabs.selectedID, a, "remaining tabs remain interactive");
      const again = doc.querySelector(
        `#tab-bar-container > :not(.svr-native-bar) .tab[data-id="${c}"]`,
      )!;
      const at = again.getBoundingClientRect();
      const deckBox = doc.getElementById("tabs-deck")!.getBoundingClientRect();
      again.dispatchEvent(
        new win.PointerEvent("pointerdown", {
          bubbles: true,
          cancelable: true,
          isPrimary: true,
          pointerId: 11,
          button: 0,
          buttons: 1,
          clientX: at.left + 20,
          clientY: at.top + 10,
        }),
      );
      for (const type of ["pointermove", "pointerup"])
        doc.documentElement!.dispatchEvent(
          new win.PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            isPrimary: true,
            pointerId: 11,
            button: 0,
            buttons: type === "pointerup" ? 0 : 1,
            clientX: deckBox.left + deckBox.width / 2,
            clientY: deckBox.bottom - 5,
          }),
        );
      await pause();
      assert.isTrue(
        doc.getElementById("tabs-deck")!.classList.contains("svr-groups"),
        "ordinary dragging still works after closing a group",
      );
      const lowerPanel = doc.querySelector('[data-svr-pane="1"]')!;
      await resizeSplit(0, 65);
      const lowerBar = group(1).getBoundingClientRect();
      assert.isBelow(
        Math.abs(lowerBar.top - lowerPanel.getBoundingClientRect().top),
        1,
        "bottom tabs sit above the bottom reader",
      );
      assert.isAbove(
        lowerBar.top,
        group(0).getBoundingClientRect().bottom,
        "stacked groups do not share the top row",
      );
      assert.isAtLeast(
        lowerPanel.querySelector("browser")!.getBoundingClientRect().top,
        lowerBar.bottom - 1,
        "bottom toolbar is not covered by its tabs",
      );
      assert.isBelow(
        Math.abs(lowerBar.width - lowerPanel.getBoundingClientRect().width),
        1,
      );
      const dropSingleton = async (
        id: string,
        side: number,
        x: number,
        y: number,
      ) => {
        const node = group(side).querySelector(
          `.tabs-wrapper .tab[data-id="${id}"]`,
        )!;
        const r = node.getBoundingClientRect();
        node.dispatchEvent(
          new win.PointerEvent("pointerdown", {
            bubbles: true,
            cancelable: true,
            isPrimary: true,
            pointerId: 15,
            button: 0,
            buttons: 1,
            clientX: r.left + 15,
            clientY: r.top + 10,
          }),
        );
        for (const type of ["pointermove", "pointerup"])
          doc.documentElement!.dispatchEvent(
            new win.PointerEvent(type, {
              bubbles: true,
              cancelable: true,
              isPrimary: true,
              pointerId: 15,
              button: 0,
              buttons: type === "pointerup" ? 0 : 1,
              clientX: x,
              clientY: y,
            }),
          );
        await pause();
      };
      const area = doc.getElementById("tabs-deck")!.getBoundingClientRect();
      const countBefore = tabs._tabs.length;
      await dropSingleton(c, 1, area.left + area.width / 2, area.top + 5);
      assert.deepEqual(
        members(0),
        [c],
        "a lone lower tab can move to the upper edge",
      );
      assert.deepEqual(members(1), [a]);
      await dropSingleton(c, 0, area.right - 5, area.top + area.height / 2);
      assert.isFalse(
        doc.getElementById("tabs-deck")!.classList.contains("svr-vertical"),
        "lone tabs can switch to a horizontal layout",
      );
      assert.deepEqual(members(1), [c]);
      assert.equal(
        tabs._tabs.length,
        countBefore,
        "moving never duplicates a reader",
      );
      const other = group(0).getBoundingClientRect();
      await dropSingleton(c, 1, other.left + other.width - 5, other.top + 10);
      assert.isFalse(
        doc.getElementById("tabs-deck")!.classList.contains("svr-groups"),
        "dropping the last tab on the other tab bar merges groups",
      );
      assert.equal(
        tabs._tabs.length,
        countBefore,
        "merging keeps both real tabs",
      );
      tabs.close(a);
      await pause();
      assert.isFalse(
        doc.getElementById("tabs-deck")!.classList.contains("svr-groups"),
        "closing the left group also restores the normal deck",
      );
      doc
        .querySelector(".svr-group-menu")!
        .lastElementChild!.dispatchEvent(new win.Event("command"));
      await pause();
      assert.isFalse(
        doc
          .getElementById("tab-bar-container")!
          .classList.contains("svr-native-groups"),
      );
    } finally {
      for (const id of ids) tabs.close(id);
      for (const item of items) await item.eraseTx();
      temp.remove(false);
    }
  });
});
