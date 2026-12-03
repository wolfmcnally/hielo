# <img class="hielo-book-mark" src="favicon.svg" alt="" width="40" height="40"> Hielo

by Wolf McNally

[View on GitHub](https://github.com/wolfmcnally/hielo)

Resource-management screens need to make large collections searchable, navigable, and easy to act on. Hielo provides Svelte 5 tables, trees, and the controls around them, with keyboard and screen-reader behavior built in.

[Get started with Hielo](getting-started.md) or explore the components below. Open a component to try it and copy the Svelte source.

## Component Gallery

<!-- hielo:gallery -->

Hielo ships as two packages. `@wolfmcnally/hielo-core` is the collection engine: plain TypeScript with no Svelte, DOM or browser dependency. `@wolfmcnally/hielo` is the Svelte 5 user interface built on it.

## Inspiration and foundations

Hielo is inspired by the [Cloudscape Design System](https://cloudscape.design/). It is an independent project, not affiliated with or endorsed by AWS. The [Cloudscape Inspiration Map](architecture/cloudscape_inspiration.md) records what was studied and where Hielo differs.

Hielo's components are built on [Agua](https://github.com/wolfmcnally/agua). Agua Color supplies the adaptive colour values behind the theme and colour swatches, and Agua IString carries authored text with locale variants.

## Internationalization and localization

Hielo is designed for i18n and l10n. [HieloLocale](foundations/localization.md) gives the components inside it the application's locale and a typed message catalogue; both are reactive, so changing either updates the mounted components. Every built-in string comes from that catalogue: English is the default, and an application supplies other languages as partial, type-checked overrides. Counts, numbers, sizes and dates are formatted through `Intl` for the active locale. Components that take authored text, currently [Tooltip](foundations/tooltip.md) and [TruncatedText](foundations/truncated_text.md), accept an Agua `IString` and resolve it for the active locale. Components follow the direction the host sets with `dir`, and right-to-left behaviour is documented on the components that support it.

```admonish note
Version 0.1.0 is the first public preview: a complete resource table and tree with the controls around them. Until 1.0.0 a minor version may break compatibility; see [Versioning](architecture/versioning.md).
```

Hielo is built with the [Agentic Coding Starter](https://wolfmcnally.github.io/agentic-coding-starter/) methodology.
