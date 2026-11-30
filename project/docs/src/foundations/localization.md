# HieloLocale

<!-- hielo:component HieloLocale -->

<!-- hielo:graph begin one-hop HieloLocale -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="HieloLocale">
<div class="cg-viewport" aria-label="HieloLocale: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 122" width="736" height="122" role="group" aria-label="HieloLocale: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-HieloLocale-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="HieloLocale" data-users="" data-uses="" role="img" aria-label="This component: HieloLocale, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">HieloLocale</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 142" width="272" height="142" role="group" aria-label="HieloLocale: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-HieloLocale-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="HieloLocale" data-users="" data-uses="" role="img" aria-label="This component: HieloLocale, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Hielo</tspan><tspan x="136" dy="20">Locale</tspan></text></g></g></svg>
</div>
<figcaption>HieloLocale, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: none.
<!-- hielo:graph end -->

Hielo's built-in UI copy comes from the typed `HieloMessages` catalogue. `HieloLocale` supplies that catalogue and the active locale to its mounted descendants. Date and number formatting uses Intl, and supported authored Agua `IString` values resolve through Agua with that active locale. Outside a provider, Hielo uses its English messages and `en-US`.

Live example: the playground page `#/locale` with the settings bar's Language, Catalogue and Locale choices (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import {
  HieloLocale,
  useHieloLocale,
  englishMessages,
  mergeMessages,
  pseudoMessages,
  createFormatters,
  type HieloMessages,
  type HieloMessagesInput,
} from '@wolfmcnally/hielo';
```

## Example

The playground supplies its active catalogue and formatting locale from the shared settings.

```svelte
<HieloLocale
  locale={settings.pack?.tag ?? settings.locale}
  messages={settings.messages === 'pseudo' ? pseudo : demoMessages[active.tag]}
>
```

The complete example is `project/apps/playground/src/App.svelte`.

## Host-provided catalogue and direction

Choose the text and formatting in the host and pass typed overrides to the provider. Set `lang` and `dir` on the element containing the affected content. The provider adds context without creating an HTML element.

```ts
import { HieloLocale, LoadingState, type HieloMessagesInput } from '@wolfmcnally/hielo';

const persian = {
  states: { loading: 'در حال بارگیری' },
} satisfies HieloMessagesInput;
```

```svelte
<section lang="fa-IR" dir="rtl">
  <HieloLocale locale="fa-IR-u-nu-arabext" messages={persian}>
    <LoadingState />
    <p lang="en" dir="ltr">Report-2026.csv</p>
  </HieloLocale>
</section>
```

Missing entries inherit the enclosing catalogue, including the original grammar of message functions. The active formatting locale still supplies values such as `countText`. Mark any known mixed-language content with its own semantic attributes.

## HieloLocale

| Prop | Type | Meaning |
|---|---|---|
| `messages` | `HieloMessagesInput` | Entries to replace. Partial: each group merges over the enclosing catalogue, so a nested provider changes only what it names. |
| `locale` | `string` | A BCP 47 tag such as `de-DE`. Inherited from the enclosing provider when omitted; `en-US` outside any provider. |
| `children` | snippet | The components that use it. |

A change to either prop reaches mounted components. Built-in labels, counts and new announcements use the active catalogue and locale. A validator's returned string stays with its existing result until the next validation. Queued announcements retain the wording from when they were created.

## Switching the host locale

Bind the host's active locale to `HieloLocale`. The same mounted descendants update their authored text and built-in messages when that value changes. Set `lang` and `dir` on existing markup where the host knows the content language and direction.

```ts
import { IString } from '@wolfmcnally/istring';
import { HieloLocale, ResourceCount, TruncatedText, type HieloMessagesInput } from '@wolfmcnally/hielo';

let locale = $state<'en-US' | 'de-DE'>('en-US');
const title = new IString({ variants: { 'en-US': 'Ridge temperature', 'de-DE': 'Temperaturwerte' } });
const german = {
  states: { resources: ({ countText }) => `${countText} Ressourcen` },
} satisfies HieloMessagesInput;
const records = [{ id: 'q3', value: 3 }, { id: 'q4', value: 4 }];
```

```svelte
<label>
  Language
  <select bind:value={locale}>
    <option value="en-US" lang="en-US">English</option>
    <option value="de-DE" lang="de-DE">Deutsch</option>
  </select>
</label>
<section lang={locale} dir="ltr">
  <HieloLocale {locale} messages={locale === 'de-DE' ? german : undefined}>
    <TruncatedText text={title} />
    <ResourceCount {records} />
  </HieloLocale>
</section>
```

## Built-in message packs

Import only the packs your application supports. Each subpath exports a complete typed catalogue; the main entry does not import them. For Hebrew, add these imports to the component's script:

```ts
import { HieloLocale, LoadingState } from '@wolfmcnally/hielo';
import hebrewMessages from '@wolfmcnally/hielo/locale/he-IL';
```

Then render the provider in the component's markup:

```svelte
<section lang="he-IL" dir="rtl">
  <HieloLocale locale="he-IL" messages={hebrewMessages}>
    <LoadingState />
  </HieloLocale>
</section>
```

The maintained subpath tags are `ar-SA`, `de-DE`, `es-ES`, `fr-FR`, `he-IL`, `hi-IN`, `ja-JP`, `ko-KR`, `ru-RU`, `th-TH` and `zh-CN`. English uses `englishMessages` from the main entry and remains the default. Choosing a formatting locale does not automatically choose a message pack. Configurator and sample labels used by the handbook demonstrations are not part of the package.

## The catalogue

`HieloMessages` has one group per part: `states`, `dialogs`, `fields`, `table`, `sorting`, `pagination`, `actions`, `filtering`, `propertyFilter`, `preferences`, `editing`, `tree` and `rearranging`. An entry is a string, or a function of one object of named values when the text includes something:

```ts
const german: HieloMessagesInput = {
  states: {
    retry: 'Erneut versuchen',
    noMatches: 'Keine Treffer',
    matches: (v) => (v.count === 1 ? `${v.countText} Ergebnis` : `${v.countText} Ergebnisse`),
  },
};
```

A count arrives as `count`, the number for choosing a plural form, and `countText`, the number formatted for the locale; show `countText`, also for one. Interpolate the other values as they are, without changing their case or branching on them: a catalogue derived with `pseudoMessages(base)` passes them through unchanged, so a transformation in `base` would be lost. `englishMessages` is the complete English catalogue, and `mergeMessages(base, input)` is the merge the provider applies, for building a catalogue outside a component.

A component's own text prop, where it has one (for example `ErrorState`'s `retryLabel` or `Pagination`'s `label`), takes precedence over the catalogue.

Hielo's own errors are worded by the catalogue: a source that refuses a query part with `UnsupportedQueryError` shows the `states` group's matching entry. An error your source or action rejects with is shown as its own message, so word it in your application's language.

## Numbers and dates

The locale formats counts, page numbers, sizes and positions Hielo renders, and the default text of a number or `Date` cell value. Numbers keep their fractional digits and take the locale's digits and grouping. Percentages, such as a progress bar's, take the locale's own percent pattern (`format.percent(0.425)` is `42.5%` in en-US and `%42,5` in tr-TR), to two decimals. Dates show the medium date and short time in UTC, so a server render, its hydration and a screenshot agree whatever the reader's time zone; an invalid date shows nothing. A column's own `text` or cell snippet replaces the default, and `useHieloLocale().format` gives the same formatters to that code:

```ts
const locale = useHieloLocale();
const text = (bytes: number) => `${locale.format.number(bytes / 1024)} KB`;
```

Call `useHieloLocale()` while a component initializes and read its properties where they are used, so they follow a change of provider. Search and filtering read the raw values, not the formatted text.

## Dates in Safari

Dates and times are worded by the browser's own locale data, and Safari's differs from the data Node, Chrome, Edge and Firefox share for some locales: where they write `Jan 1, 2026, 11:30 PM`, Safari writes `Jan 1, 2026 at 11:30 PM`, and likewise `1 janv. 2026 à 23:30` for fr-FR and `23:30 ngày 1 thg 1, 2026` for vi-VN (measured 2026-11-24 in Node 24 and Playwright 1.65.1's engines, in 9 of 30 locales tried). A page rendered on the server therefore words such a date the server's way until it hydrates in Safari, and Safari's way after; numbers and the moment shown never change. No built-in date format reads the same everywhere, so Hielo keeps the locale's own medium date and short time rather than inventing one. Where identical text matters, give the column its own `text` with a format of your choosing.

## Server rendering

The default locale is fixed, never read from the server or the browser, so the server's markup and the hydrated page match, apart from Safari's own wording of some dates (see [Dates in Safari](#dates-in-safari)). Pass the reader's locale to the provider on both sides.

## Checking a translation

`pseudoMessages()` marks every entry `⟦…⟧`, leaving the values passed in unmarked. Render your pages under it: any text outside the marks that is not your own data is a string that bypassed the catalogue. Hielo's own suite does this over every surface, in the browser and on the server: it reads the text and naming attributes of every Hielo part, open dialog and popover, the drag label and the live regions, and allows only digits, spaces and a few separators (`. , : ; / % + - – ( ) …`) outside the marks.

## Accessibility

- Set `lang` and `dir` where the catalogue applies, and mark nested content in a different language or direction.
- Accessible names, descriptions and announcements come from the same catalogue as the visible text.

## Locales included in the package

The `@wolfmcnally/hielo` package defaults to the complete `englishMessages` catalogue with `en-US` as the default locale. Pass a typed catalogue or partial overrides through `messages` to translate component copy. Setting `locale="de-DE"` changes the formatting and the tag passed to supported authored Agua `IString` values. The component catalogue still comes from the provider or its parent.

Use a BCP 47 tag such as `fa-IR-u-nu-arabext` for `locale`. Formatting follows the running environment's Intl data. Agua uses the full requested tag for authored values and applies its own canonicalization and fallback rules. A host can use a tag outside the demo language choices with the same provider.

## Demo language and source

The handbook and playground supply eleven additional component catalogues as hosts: `ar-SA`, `de-DE`, `es-ES`, `fr-FR`, `he-IL`, `hi-IN`, `ja-JP`, `ko-KR`, `ru-RU`, `th-TH` and `zh-CN`. The demos also have their own translated headings, control labels and fixture copy. Both sets of translations belong to the examples. The playground's Language control selects a demo catalogue explicitly, so choosing German there changes component wording as well as formatting.

The playground and live manual have a Language control for their previews. A demo language sets the wording, formatting and direction of the live example, including its configuration buttons and instructions. The handbook prose, component names and copied Svelte source keep their original wording. Sample filenames, identifiers and explicit demonstrations of language fallback also retain their authored values. In the playground, `?locale=de-DE` requests German formatting with English messages when there is no explicit `?pack=…`. The Locale diagnostic returns to format-only mode. The Pseudo diagnostic uses the English pseudo catalogue while retaining the active formatting and direction.

The manual's source and copy button use exactly the Svelte compiled for the selected variant. A demo can accept optional reactive labels and default to English when pasted elsewhere. The preview supplies those labels on a language change while keeping the mounted variant and its state.
