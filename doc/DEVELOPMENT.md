# Development

## Build

```sh
npm ci
npm run build
npm run lint:check
```

The XPI is generated in `.scaffold/build/`. The add-on ID and preference namespace
remain stable to support upgrades from earlier versions.

## Tests

```sh
npm test -- --exit-on-finish --no-watch
```

Tests require Zotero and use an isolated profile. Do not point the test profile at
an existing library.

| Environment variable            | Purpose                                                                       |
| ------------------------------- | ----------------------------------------------------------------------------- |
| `ZOTERO_PLUGIN_ZOTERO_BIN_PATH` | Path to the Zotero executable when it is not auto-detected                    |
| `SVR_TEST_XPI`                  | Absolute path to an XPI installed through AddonManager before the test suites |
| `SVR_TEST_STYLE_XPI`            | Optional Style XPI for command-palette integration tests                      |

Keep the package under test outside `.scaffold/build/`, which the test runner
recreates. Input regression tests cover mouse/pointer handoff, tab reordering,
cross-group movement, merging, resizing, and empty-group cleanup. Hardware-input
checks are still needed for platform-specific drag behavior.
