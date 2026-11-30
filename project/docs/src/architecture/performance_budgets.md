# Performance Budgets

The browser suite measures the large-collection fixtures of the playground page `#/scale` against budgets committed in `project/apps/playground/e2e/perf-budgets.json`, so a change that makes them slower or heavier fails a check instead of passing unnoticed. The suite is `project/apps/playground/e2e/performance.spec.ts`.

## Fixtures

| Fixture | Contents |
|---|---|
| 100,000 rows | Unpaged flat objects, as a grid |
| Deep tree | A spine of folders 20 levels deep, each level holding two folders of 1,500 files (about 60,000 nodes) |
| Wide tree | One folder of 10,000 files |
| Remote prefix listing | 60 prefixes of 100 objects behind 400 ms of latency, failing every seventh child listing |

## Two kinds of budget

- **Exact budgets** are deterministic: the rows and DOM nodes rendered at a fixed region height. They are set from the window bound (visible rows at the estimated row size, overscan on both sides and the pinned rows), so a row a few pixels taller on another machine cannot fail them, while rendering every row does. The development profile runs them in Chromium. The release profile also runs them in Firefox and WebKit.
- **Timing budgets** are medians of five fresh actions, each timed in the page from its input event to the first paint after the verified result: initial render of the 100,000 rows, Ctrl+End and one ArrowDown in that grid, sorting it (a direction flip, checked by its first row) and filtering it (checked by the matching row), Expand all on the deep tree, and the remote tree's first page. Timings depend on the machine and the engine, so each budget belongs to a profile (CPU model, operating system, engine and its version). They gate only in the dedicated serial run, in Chromium, on a recorded profile, which must exist; elsewhere, and in Firefox and WebKit, they are printed.

The first public release's reference profile is `Apple M5 Max | darwin 27.0.0 | chromium 159.0.8154.6`, recorded in `project/apps/playground/e2e/perf-budgets.json`. A gated run on it prints the profile it matched and each metric's median beside its ceiling. A timing over its ceiling is a regression to find against that committed profile, not a reason to record a new one.

Memory is not budgeted.

## Running the gated timings

```sh
HIELO_PERF_GATE=1 ./bin/test project/apps/playground/e2e/performance.spec.ts --workers=1
```

The run is serial, because tests running beside it on other workers would slow it down. The gate and recording apply to the Chromium project. With the release profile, the same command also runs the exact budgets in Firefox and WebKit.

## Recording a profile or changing a budget

```sh
HIELO_PERF_RECORD=1 ./bin/test project/apps/playground/e2e/performance.spec.ts --workers=1
```

This rewrites the current machine's profile with fresh medians and ceilings of 2.5 times each median. Commit the changed file: a budget changes only through a reviewed diff. An exact budget is edited by hand, with the window arithmetic in the commit message.
