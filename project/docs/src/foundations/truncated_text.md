# TruncatedText

One line of text cut short with an ellipsis when it does not fit, with the full text in a tooltip. Pass plain text, an authored localized value, or passive inline formatting.

<!-- hielo:component TruncatedText -->

<!-- hielo:graph begin one-hop TruncatedText -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="TruncatedText">
<div class="cg-viewport" aria-label="TruncatedText: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 192" width="736" height="192" role="group" aria-label="TruncatedText: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-TruncatedText-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="TruncatedText" data-to="Tooltip" d="M368,70 L368,146" marker-end="url(#cg-arrow-one-hop-TruncatedText-wide)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="TruncatedText" data-users="" data-uses="Tooltip" role="img" aria-label="This component: TruncatedText, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">TruncatedText</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Tooltip" data-users="ButtonGroup TruncatedText" data-uses="" href="tooltip.md" aria-label="Tooltip, public component, implemented"><rect class="cg-box" x="283" y="146" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="157" r="4"/><text class="cg-name" x="368" y="175"><tspan x="368">Tooltip</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 232" width="272" height="232" role="group" aria-label="TruncatedText: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-TruncatedText-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="TruncatedText" data-to="Tooltip" d="M120.2,90 L151.8,166" marker-end="url(#cg-arrow-one-hop-TruncatedText-narrow)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="TruncatedText" data-users="" data-uses="Tooltip" role="img" aria-label="This component: TruncatedText, public component, implemented"><rect class="cg-box" x="61.4" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="73.4" cy="39" r="4"/><text class="cg-name" x="107.4" y="57"><tspan x="107.4">Truncated</tspan><tspan x="107.4" dy="20">Text</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Tooltip" data-users="ButtonGroup TruncatedText" data-uses="" href="tooltip.md" aria-label="Tooltip, public component, implemented"><rect class="cg-box" x="118.6" y="166" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="130.6" cy="177" r="4"/><text class="cg-name" x="164.6" y="195"><tspan x="164.6">Tooltip</tspan></text></a></g></svg>
</div>
<figcaption>TruncatedText, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: [Tooltip](tooltip.md).
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/truncated` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { TruncatedText } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `text` | `StringOrIString` | | The full text, as a plain string or an authored `IString`. Give either `text` or `children`. |
| `children` | `Snippet` | | Inline content. Supply `tooltipText` when the content includes controls or IDs. |
| `tooltipText` | `StringOrIString` | | Separate help text shown on hover or focus while the line overflows. When omitted, the tooltip repeats the line's text or passive markup. |
| `class` | `string` | | A class on the text. |

Import `IString` from `@wolfmcnally/istring` for authored locale variants. TruncatedText looks up the nearest [HieloLocale](localization.md)'s full requested tag, with `en-US` outside a provider. IString handles normalization and fallback. The same locale resolves the visible text and any separate tooltip text. A locale change can change whether the line fits. Pass user data such as filenames as plain strings to display them as supplied.

## Setting the locale in your app

Set the active locale on a shared `HieloLocale`. When the app changes that value, the mounted components update authored text and Intl formatting. The same provider can supply a typed Hielo messages catalogue. A nested provider inherits the locale until it supplies its own.

Keep fixed feature copy beside its use. The live example parses its quoted translations once in module scope, using Agua's `~locale` literals.

```ts
import { parseIStringLiteral } from '@wolfmcnally/istring';

const title = parseIStringLiteral(`
  'Temperature readings along the northern ridge'~en-US
  'Temperaturwerte'~de-DE
`);
```

In your component's script, import the components and read the active locale from your host state. This example lets the reader change it directly.

```ts
import { HieloLocale, TruncatedText } from '@wolfmcnally/hielo';
let locale = $state('en-US');
```

Bind the host control to the locale and pass it to the provider.

```svelte
<label>
  Report language
  <select bind:value={locale}>
    <option value="en-US">English</option>
    <option value="de-DE">Deutsch</option>
  </select>
</label>
<section lang={locale}>
  <HieloLocale {locale}>
    <TruncatedText text={title} />
  </HieloLocale>
</section>
```

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<div class="truncated-box" data-testid="truncated-long"><TruncatedText text={long} /></div>
```

```svelte
<TruncatedText class="truncated-fixed">
  {copy.owner} <strong>{showTeam ? copy.reliability : 'Ana'}</strong>
</TruncatedText>
```

Use **Change the file name** to switch between a short and a long name. When the line overflows, hover or focus it to see the report title as help text. The button remains usable in either case.

```svelte
<div class="truncated-box truncated-box--changing" data-testid="truncated-changing">
  <TruncatedText tooltipText={reportTitle} class="truncated-fixed">
    <Button onclick={() => (text = text === 'notes.txt' ? long : 'notes.txt')}>
      {copy.changeFilename}
    </Button>
    {text}
  </TruncatedText>
</div>
```

The report title uses the current locale until you choose **Report title locale**. It fits in German and falls back to the English title in French. The wrapper marks the language actually displayed, including when the English title is the fallback.

```svelte
<div lang={reportLanguage}>
  <HieloLocale locale={reportLocale}>
    <TruncatedText text={reportTitle} class="truncated-fixed" />
  </HieloLocale>
</div>
```

The complete example is `project/apps/playground/src/primitives/TruncatedTextExample.svelte`.

## Keyboard

| Key | Action |
|---|---|
| Tab | An overflowing line is a tab stop. Focus shows its tooltip. Inline controls keep their own tab stops. |
| Escape | Hides the tooltip. |

## Accessibility

- Assistive technology can read the full inline content. Separate tooltip text describes the line while it overflows. A tooltip that repeats the line adds no description reference.
- A fitting line has no tooltip or tab stop of its own. Inline controls keep their native focus and behavior. Place controls in the visible part of the line.
- With `tooltipText`, inline content renders once and the tooltip contains only the separate text. Otherwise, authored children must be safe to render twice. Use passive formatting without IDs, interactive or focusable elements, or live regions.

## Edge cases

- It fills the width its container gives it; it is remeasured when that width changes, or when its text or anything inside authored children changes.
