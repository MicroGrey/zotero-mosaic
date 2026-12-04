import { assert } from "chai";
import { createGroupActivity } from "../src/modules/groupActivity";

describe("visible reader activity", function () {
  it("keeps only displayed readers awake and restores native activity on exit", function () {
    let selected = "a";
    class Reader {
      _iframe = { isConnected: true, docShellIsActive: false };
      _readAloudPlaying = false;
      constructor(public tabID: string) {}
      _updateDocShellActivity() {
        this._iframe.docShellIsActive =
          selected === this.tabID || this._readAloudPlaying;
      }
    }
    const [a, b, c] = ["a", "b", "c"].map((id) => new Reader(id));
    const original = b._updateDocShellActivity;
    const activity = createGroupActivity((id) => selected === id);
    activity.update([a, b]);
    b._updateDocShellActivity();
    assert.isTrue(a._iframe.docShellIsActive);
    assert.isTrue(b._iframe.docShellIsActive);
    assert.isFalse(c._iframe.docShellIsActive);
    activity.update([a, c]);
    assert.isFalse(b._iframe.docShellIsActive);
    assert.strictEqual(b._updateDocShellActivity, original);
    assert.isFalse(Object.hasOwn(b, "_updateDocShellActivity"));
    assert.isTrue(c._iframe.docShellIsActive);
    selected = "zotero-pane";
    activity.update([]);
    assert.isFalse(a._iframe.docShellIsActive);
    assert.isFalse(c._iframe.docShellIsActive);
    selected = "a";
    b._readAloudPlaying = true;
    activity.update([a, b]);
    activity.destroy();
    assert.isTrue(a._iframe.docShellIsActive);
    assert.isTrue(
      b._iframe.docShellIsActive,
      "do not suspend background Read Aloud",
    );
    assert.strictEqual(a._updateDocShellActivity, original);
  });

  it("handles closed readers and versions without a native activity updater", function () {
    const selected = {
      tabID: "a",
      _iframe: { isConnected: true, docShellIsActive: false },
    };
    const closed = {
      tabID: "b",
      _iframe: { isConnected: true, docShellIsActive: false },
      _updateDocShellActivity() {
        throw new Error("browser closed");
      },
    };
    const activity = createGroupActivity((id) => id === "a");
    activity.update([selected, closed]);
    closed._iframe.isConnected = false;
    assert.doesNotThrow(() => activity.destroy());
    assert.isTrue(selected._iframe.docShellIsActive);
  });
});
