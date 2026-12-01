import { assert } from "chai";
import { ReaderGroups } from "../src/utils/readerGroups";

describe("native reader groups", function () {
  it("splits either way, orders tabs, moves tabs and swaps intact groups", function () {
    const m = new ReaderGroups();
    assert.isFalse(m.start("a", "a", false, false));
    m.start("a", "b", true, true);
    assert.deepEqual(m.active, ["b", "a"]);
    assert.isTrue(m.vertical);
    m.move("c", 1, "a");
    m.move("a", 1, "c");
    m.move("a", 1, "a");
    assert.deepEqual(m.groups, [["b"], ["a", "c"]]);
    m.move("a", 0);
    assert.deepEqual(m.active, ["a", "c"]);
    m.swap();
    assert.deepEqual(m.groups, [["c"], ["b", "a"]]);
    m.remove("a");
    assert.deepEqual(m.active, ["c", "b"]);
    m.remove("c");
    assert.deepEqual(m.active, ["", "b"]);
  });
});
