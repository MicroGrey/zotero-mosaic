import { assert } from "chai";
import {
  getDefaultPrimarySide,
  getToggledPrimarySide,
} from "../src/utils/syncControl";

describe("syncControl", function () {
  it("disables sync from either toolbar button when a primary exists", function () {
    assert.isNull(getToggledPrimarySide("left", "left"));
    assert.isNull(getToggledPrimarySide("left", "right"));
    assert.isNull(getToggledPrimarySide("right", "left"));
    assert.isNull(getToggledPrimarySide("right", "right"));
  });

  it("enables sync with the clicked view as primary", function () {
    assert.equal(getToggledPrimarySide(null, "left"), "left");
    assert.equal(getToggledPrimarySide(null, "right"), "right");
  });

  it("defaults synchronized navigation to off", function () {
    assert.isNull(getDefaultPrimarySide(false));
    assert.equal(getDefaultPrimarySide(true), "left");
  });
});
