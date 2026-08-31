import { assert } from "chai";
import { config } from "../package.json";

describe("startup", function () {
  it("should have plugin instance defined", function () {
    assert.isNotEmpty(Zotero[config.addonInstance]);
  });

  it("defaults synchronized navigation to disabled", function () {
    assert.isFalse(
      Zotero.Prefs.get(`${config.prefsPrefix}.defaultSyncEnabled`, true),
    );
  });
});
