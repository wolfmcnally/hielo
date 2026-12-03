# <img src="../art/hielo-logo.svg" alt="" width="40" height="40" valign="middle"> Hielo

by Wolf McNally

[View on GitHub](https://github.com/wolfmcnally/hielo)

A Svelte-native, TypeScript-first design system for resource-management applications. This directory is a self-contained pnpm workspace.

| Path              | Contents                                                                                              |
| ----------------- | ----------------------------------------------------------------------------------------------------- |
| `packages/core`   | `@wolfmcnally/hielo-core`: the framework-neutral collection engine; no Svelte, DOM or browser globals |
| `packages/svelte` | `@wolfmcnally/hielo`: Svelte 5 components; Svelte is a peer dependency                                |
| `apps/playground` | a private Vite + Svelte application for live examples                                                 |
| `docs`            | the mdBook manual, the canonical documentation                                                        |
| `fixtures`        | hand-written acceptance datasets and vectors for the collection engine                                |
| `tests`           | workspace-level tests: the production dependency check and fixture integrity                          |
| `scripts`         | workspace tools, including the production dependency check the gate runs                              |

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm run build
pnpm run dev
mdbook build docs
```

`pnpm run dev` (and `vite preview`) serve the playground over plain HTTP on `0.0.0.0:4791`, a fixed port, so another device on your network can open it at `http://<machine>:4791/`. The port is set in `apps/playground/vite.config.ts`; a busy port is an error, never a different port.

Development browser tests use desktop Chromium through Playwright. This applies to `pnpm test`, direct Playwright invocations with the playground or manual config, and the manual's browser helper. From the repository root, `./bin/setup` installs and probes the selected browsers. For release qualification, run `HIELO_BROWSER_PROFILE=release ./bin/setup`, then the repository's full check with the same profile. Qualification uses the original Firefox, WebKit and playground touch projects alongside desktop Chromium.
