# Visual Baselines

Screenshot comparisons catch a change to how Hielo looks that no behavioural test notices: a lost drop indicator, a theme token that drifted, a compact row that grew. The browser suite compares element screenshots against committed baselines, one set per platform.

## What is captured

`project/apps/playground/e2e/visual.spec.ts` captures, through the playground's settings bar:

- in all four combinations of light and dark theme with comfortable and compact density: the objects table with a sort, a selection and two joined filter tokens (toolbar, table and pagination), and the file tree with open folders and a selected item;
- in light comfortable and dark compact: the property filter's value list, a filter token's edit form, the preferences dialog, the hierarchical table, the sticky table scrolled under its header and pinned column, drop feedback in the middle of a drag, and the loading, empty, no-match, failed and refresh-failed states.

`project/apps/playground/e2e/touch.spec.ts` adds one capture of the file table under a coarse pointer, in the phone-sized touch project.

## Making captures repeatable

`e2e/capture.ts` prepares every capture: it names Liberation Sans first in `--hielo-font-family`, so the Linux images do not depend on which font `system-ui` resolves to there, and moves the pointer off every control. Animations are stopped and the caret hidden by the comparison options. The fixtures' dates are fixed and shown in UTC.

## Tolerance

The options are set once in `playwright.config.ts`: a pixel differs when its colour moves past `threshold: 0.05`, and an image fails when more than `maxDiffPixelRatio: 0.002` (0.2%) of its pixels differ. They were calibrated on 2026-11-24 against three cases:

| Change | Result |
|---|---|
| The drop indicator removed | Both drop captures fail (2% of pixels differ) |
| The light border token darkened by 16 levels per channel | Every light table capture fails (2–3% differ) |
| The same token changed by 8 levels | Passes: below what a reader sees, and below what the default threshold of 0.2 would catch even at 50 levels |
| Two consecutive runs with no change | Pass, on macOS and in the Linux image |

## Platforms

Baseline names carry the platform: `table-light-comfortable-chromium-darwin.png` and `…-linux.png`. Fonts and antialiasing differ between platforms, so each platform compares only against its own images.

- **macOS images** come from a local run of `./bin/test project/apps/playground/e2e/visual.spec.ts --update-snapshots`. The separate touch capture uses `HIELO_BROWSER_PROFILE=release ./bin/test project/apps/playground/e2e/touch.spec.ts --project=touch -g coarse --update-snapshots`.
- **Linux images** come from the lockfile-pinned Playwright image, for x86-64, under Docker:

  ```sh
  ./bin/pnpm --filter @hielo/playground baselines:linux
  ```

  `scripts/linux-baselines.mjs` copies the workspace into the container without `node_modules`, installs it from the lockfile, updates the desktop Chromium captures and copies back the Linux images. Set `HIELO_BROWSER_PROFILE=release` to include the touch capture. `baselines:linux --check` runs the selected captures twice against the committed images without updating them. Docker is needed only to regenerate or check Linux images.

## Changing a baseline

A deliberate visual change regenerates the affected images on both platforms in the same change, after looking at the new ones: a baseline records what was accepted, so an image nobody looked at proves nothing. Review the images in the diff as part of the change.
