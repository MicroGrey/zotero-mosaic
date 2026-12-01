import { assert } from "chai";
import { config } from "../package.json";

// Install the packed build before every suite, not only the startup suite.
// eslint-disable-next-line mocha/no-top-level-hooks
before(async function () {
  const path = Components.classes["@mozilla.org/process/environment;1"]
    .getService(Components.interfaces.nsIEnvironment)
    .get("SVR_TEST_XPI");
  if (!path) return;
  this.timeout(20000);
  const { AddonManager } = ChromeUtils.importESModule(
    "resource://gre/modules/AddonManager.sys.mjs",
  );
  const dev = await AddonManager.getAddonByID(config.addonID);
  await dev.uninstall();
  const install = await AddonManager.getInstallForFile(
    Zotero.File.pathToFile(path),
  );
  await install.install();
  const packed = await AddonManager.getAddonByID(config.addonID);
  assert.match(packed.getResourceURI().spec, /^jar:/);
  for (
    let i = 0;
    i < 100 && !(Zotero as any)[config.addonInstance]?.data.initialized;
    i++
  )
    await Zotero.Promise.delay(50);
  assert.isOk(
    (Zotero as any)[config.addonInstance]?.data.initialized,
    String((Zotero as any).getErrors(true)).slice(-3500),
  );
});

describe("startup", function () {
  it("should have plugin instance defined", function () {
    assert.isOk(
      Zotero[config.addonInstance]?.data.initialized,
      String((Zotero as any).getErrors(true)).slice(-5000),
    );
  });

  it("defaults synchronized navigation to disabled", function () {
    assert.isFalse(
      Zotero.Prefs.get(`${config.prefsPrefix}.defaultSyncEnabled`, true),
    );
  });
});
