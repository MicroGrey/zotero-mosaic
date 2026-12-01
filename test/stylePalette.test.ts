import { assert } from "chai";

describe("Style Shift+P compatibility", function () {
  it("finds the split command in the visible Style palette", async function () {
    const path = Components.classes["@mozilla.org/process/environment;1"]
      .getService(Components.interfaces.nsIEnvironment)
      .get("SVR_TEST_STYLE_XPI");
    if (!path) this.skip();
    this.timeout(30000);
    const { AddonManager } = ChromeUtils.importESModule(
      "resource://gre/modules/AddonManager.sys.mjs",
    );
    await AddonManager.installTemporaryAddon(Zotero.File.pathToFile(path));
    const win = Zotero.getMainWindow(),
      doc = win.document;
    const wait = () => new Promise((r) => win.setTimeout(r, 80));
    const manager = () => (Zotero as any).ZoteroStyle?.data?.ztoolkit?.Prompt;
    for (let i = 0; i < 150 && !manager()?.commands.length; i++) await wait();
    assert.isOk(manager()?.commands.length, "real Style plugin started");
    doc.documentElement!.dispatchEvent(
      new win.KeyboardEvent("keydown", {
        key: "P",
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );
    await wait();
    const prompt = manager().prompt;
    assert.notEqual(prompt.promptNode.style.display, "none");
    assert.strictEqual(doc.activeElement, prompt.inputNode);
    for (const query of ["分屏", "Split View Reader"]) {
      prompt.inputNode.value = query;
      prompt.inputNode.dispatchEvent(new win.Event("input", { bubbles: true }));
      prompt.inputNode.dispatchEvent(
        new win.KeyboardEvent("keyup", { key: "r", bubbles: true }),
      );
      await wait();
      const rows = Array.from(
        prompt.promptNode.querySelectorAll(".command"),
      ) as HTMLElement[];
      assert.isTrue(
        rows.some(
          (el) =>
            el.getBoundingClientRect().height > 0 &&
            el.textContent?.includes("Split View Reader"),
        ),
        `visible result for ${query}`,
      );
    }
    prompt.close();
  });
});
