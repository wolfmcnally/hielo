# <img src="art/hielo-logo.svg" alt="" width="40" height="40" valign="middle"> Hielo

by Wolf McNally

[View on GitHub](https://github.com/wolfmcnally/hielo)

*A Svelte-native, TypeScript-first design system for resource-management applications.*

Administrative applications keep needing the same hard things: tables and trees of resources with search, filters, sorting, paging, selection, bulk actions, column preferences and lazy-loaded hierarchy, with keyboard navigation and accessible names and status announcements. AWS's Cloudscape Design System solves this class of problem well, but it is built on React. Hielo delivers the same class of experience as a first-class Svelte 5 library, without React and without tying itself to any backend, router or CSS framework.

Hielo is inspired by the published patterns of the [Cloudscape Design System](https://cloudscape.design/). It is an independent design system, not a port or compatibility layer, and it is not affiliated with or endorsed by AWS. The manual's [Cloudscape inspiration map](project/docs/src/architecture/cloudscape_inspiration.md) records what was studied and where Hielo differs.

It ships as two packages:

- `@wolfmcnally/hielo-core` — the collection engine: resource identities, queries, filtering, sorting, pagination, hierarchy and selection, in plain TypeScript with no Svelte, DOM or browser dependency.
- `@wolfmcnally/hielo` — the Svelte 5 components built on it, including `ResourceTable` and `ResourceTree`.

Hielo's components are built on [Agua](https://github.com/wolfmcnally/agua). Agua Color supplies the adaptive colour values behind the theme and colour swatches, and Agua IString carries authored text with locale variants. Hielo 0.4.1 accepts compatible Color and IString patches through `~0.2.1` and is tested with Agua 0.2.1. `@wolfmcnally/hielo-core` has no dependencies.

Internationalization and localization (i18n and l10n) are part of the design:

- `HieloLocale` gives the components inside it the application's locale and a typed message catalogue. Both are reactive: change either and the mounted components update.
- English is the default. Eleven additional message packs are available as separate imports, and applications can supply partial, type-checked overrides.
- Counts, numbers, sizes and dates are formatted through `Intl` for the active locale.
- Components that take authored text, currently `Tooltip` and `TruncatedText`, accept an Agua `IString` and resolve it for the active locale.
- Components follow the direction the host sets with `dir`. Right-to-left behaviour is documented on the components that support it.

See [HieloLocale](project/docs/src/foundations/localization.md) in the manual.

**Status:** Hielo is in public preview. The API may change before 1.0.

## Manual

Start with the [published Hielo manual](https://wolfmcnally.github.io/hielo/). Its component gallery links to the reference for each public component, with live Svelte examples and copyable source. To build the manual locally, run the setup below, then install the pinned mdBook tools and open the book.

```bash
./bin/docs setup
```

```bash
./bin/docs
```

## Install

```bash
npm install @wolfmcnally/hielo
```

The package READMEs, [`@wolfmcnally/hielo`](project/packages/svelte/README.md) and [`@wolfmcnally/hielo-core`](project/packages/core/README.md), show first use.

## Develop

You need Git and Node 24.22 or later with Corepack. The manual also needs [`uv`](https://docs.astral.sh/uv/), and `./bin/docs setup` builds its pinned mdBook tools with Cargo unless those versions are already installed. From the repository root, install the locked packages and the Playwright browsers:

```bash
./bin/setup
```

Run every test (the whole suite builds the manual first for its browser tests, so run `./bin/docs setup` once):

```bash
./bin/test
```

Run the full check, which adds lint, formatting, type checks, the package builds and the dependency checks:

```bash
./bin/check
```

Start the playground when developing or testing components:

```bash
./bin/pnpm run dev
```

Build the release tarballs of both packages, without publishing, into `project/.release/`:

```bash
./bin/pnpm run release:pack
```

Development tests use desktop Chromium. Set `HIELO_BROWSER_PROFILE=release` for `./bin/setup` and `./bin/check` to qualify a release in Chromium, Firefox and WebKit.

## Where things are

| Path | Contents |
|---|---|
| `project/` | the pnpm workspace: `packages/core`, `packages/svelte`, `apps/playground`, `examples` and the mdBook manual in `docs/` |
| `bin/` | setup, test, check and manual commands |
| `lib/`, `documentation.toml` | the manual's builder and its configuration |

The [manual contents](project/docs/src/SUMMARY.md) list all chapters. The component dependency graphs and the roadmap in the manual are generated from the maintainer's plan and are not regenerated here.

## License

[MIT](LICENSE). Copyright 2026 Wolf McNally.
