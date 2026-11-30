# LiveRegion

Screen-reader announcements for changes that are not otherwise visible to assistive technology, such as the result of a command.

<!-- hielo:component LiveRegion -->

<!-- hielo:graph begin one-hop LiveRegion -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="LiveRegion">
<div class="cg-viewport" aria-label="LiveRegion: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 598" width="736" height="598" role="group" aria-label="LiveRegion: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-LiveRegion-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="608.8">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="Cards" data-to="LiveRegion" d="M183.7,201.7 C269.9,230.7 319.7,253.7 333.1,270.7 L343.6,284.1 C364.6,310.7 389.7,328.1 418.9,336.2 L443.2,343 C456.1,346.6 471.6,373.1 489.6,422.4 L512.1,483.8" marker-end="url(#cg-arrow-one-hop-LiveRegion-wide)"/><path class="cg-edge" data-from="ChoiceResultCount" data-to="LiveRegion" d="M223.4,90 C252,170.5 273.5,216 287.9,226.5 C304,238.2 322.6,257.4 343.6,284.1 C364.6,310.7 389.7,328.1 418.9,336.2 L443.2,343 C456.1,346.6 471.6,373.1 489.6,422.4 L512.1,483.8" marker-end="url(#cg-arrow-one-hop-LiveRegion-wide)"/><path class="cg-edge" data-from="CopyToClipboard" data-to="LiveRegion" d="M185.9,426.9 L438.5,492.7" marker-end="url(#cg-arrow-one-hop-LiveRegion-wide)"/><path class="cg-edge" data-from="Flashbar" data-to="LiveRegion" d="M525.7,93.5 L527.4,116.1 C532.8,187.6 539.8,224.4 548.4,226.6 L554.8,228.2 C567.7,231.5 574.1,248.3 574.1,278.6 C574.1,308.9 567.7,325.7 554.8,329 L548.4,330.7 C539.8,332.9 532.8,374.2 527.4,454.5 L525.5,483.8" marker-end="url(#cg-arrow-one-hop-LiveRegion-wide)"/><path class="cg-edge" data-from="List" data-to="LiveRegion" d="M365.4,194.4 L368.4,234.8 C372.9,294.3 383.2,326.3 399.4,330.8 L443.2,343 C456.1,346.6 471.6,373.1 489.6,422.4 L512.1,483.8" marker-end="url(#cg-arrow-one-hop-LiveRegion-wide)"/><path class="cg-edge" data-from="Pagination" data-to="LiveRegion" d="M481,309.6 L517,483.8" marker-end="url(#cg-arrow-one-hop-LiveRegion-wide)"/><path class="cg-edge" data-from="PropertyFilter" data-to="LiveRegion" d="M223.2,320.5 L244.7,383.9 C257.3,420.9 279.6,444 311.7,453.3 L439,490.3" marker-end="url(#cg-arrow-one-hop-LiveRegion-wide)"/><path class="cg-edge" data-from="ResourceTable" data-to="LiveRegion" d="M621.9,208.8 C588.6,286 566.2,326.1 554.8,329 L548.4,330.7 C539.8,332.9 532.8,374.2 527.4,454.5 L525.5,483.8" marker-end="url(#cg-arrow-one-hop-LiveRegion-wide)"/><path class="cg-edge" data-from="TablePreferences" data-to="LiveRegion" d="M404.2,424.9 L482.3,483.8" marker-end="url(#cg-arrow-one-hop-LiveRegion-wide)"/><path class="cg-edge" data-from="TreeBody" data-to="LiveRegion" d="M609.4,410.5 L549,483.8" marker-end="url(#cg-arrow-one-hop-LiveRegion-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="Cards" data-users="" data-uses="Button CollectionEmptyState ErrorState Icon ItemCard LiveRegion Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TablePreferences TextFilter" href="../cards/overview.md" aria-label="Cards, public component, implemented"><rect class="cg-box" x="16" y="143.3" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="28" cy="154.3" r="4"/><text class="cg-name" x="101" y="172.3"><tspan x="101">Cards</tspan></text></a><a class="cg-node cg-internal cg-implemented" data-name="ChoiceResultCount" data-users="Autosuggest Picker" data-uses="LiveRegion" href="../architecture/internal_components.md#choiceresultcount" aria-label="ChoiceResultCount, internal component, implemented"><rect class="cg-box" x="127.6" y="28" width="170" height="62"/><rect class="cg-inner" x="130.6" y="31" width="164" height="56"/><circle class="cg-glyph" cx="139.6" cy="39" r="4"/><text class="cg-name" x="212.6" y="57"><tspan x="212.6">ChoiceResult</tspan><tspan x="212.6" dy="20">Count</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="CopyToClipboard" data-users="KeyValuePairs" data-uses="Button Icon LiveRegion StatusIndicator" href="copy_to_clipboard.md" aria-label="CopyToClipboard, public component, implemented"><rect class="cg-box" x="16" y="373.8" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="28" cy="384.8" r="4"/><text class="cg-name" x="101" y="402.8"><tspan x="101">CopyToClipboard</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Flashbar" data-users="" data-uses="Alert Button LiveRegion" href="flashbar.md" aria-label="Flashbar, public component, implemented"><rect class="cg-box" x="438.4" y="31.5" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="450.4" cy="42.5" r="4"/><text class="cg-name" x="523.4" y="60.5"><tspan x="523.4">Flashbar</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="List" data-users="" data-uses="Button Icon LiveRegion" href="list.md" aria-label="List, public component, implemented"><rect class="cg-box" x="278.1" y="132.4" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="290.1" cy="143.4" r="4"/><text class="cg-name" x="363.1" y="161.4"><tspan x="363.1">List</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Pagination" data-users="Cards ResourceTable" data-uses="Button FormField Input LiveRegion" href="../table/pagination.md" aria-label="Pagination, public component, implemented"><rect class="cg-box" x="389.6" y="247.6" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="401.6" cy="258.6" r="4"/><text class="cg-name" x="474.6" y="276.6"><tspan x="474.6">Pagination</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="PropertyFilter" data-users="Cards ResourceTable" data-uses="FilterChips Listbox LiveRegion" href="../table/property_filter.md" aria-label="PropertyFilter, public component, implemented"><rect class="cg-box" x="127.6" y="258.5" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="139.6" cy="269.5" r="4"/><text class="cg-name" x="212.6" y="287.5"><tspan x="212.6">PropertyFilter</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="ResourceTable" data-users="" data-uses="Button CollectionEmptyState ColumnResizer Dialog EditableCell ErrorState ExpandToggle Icon LiveRegion Menu MoveDialog Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TableBody TableBodyCell TableHead TableHeaderCell TablePreferences TableRoot TableRow TextFilter" href="../table/overview.md" aria-label="ResourceTable, public component, implemented"><rect class="cg-box" x="550" y="146.8" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="562" cy="157.8" r="4"/><text class="cg-name" x="635" y="175.8"><tspan x="635">ResourceTable</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="TablePreferences" data-users="Cards ResourceTable" data-uses="Button Checkbox Dialog Icon LiveRegion" href="../table/table_preferences.md" aria-label="TablePreferences, public component, implemented"><rect class="cg-box" x="278.1" y="362.9" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="290.1" cy="373.9" r="4"/><text class="cg-name" x="363.1" y="391.9"><tspan x="363.1">TablePreferences</tspan></text></a><a class="cg-node cg-internal cg-implemented" data-name="TreeBody" data-users="MoveDialog ResourceTree" data-uses="Button CollectionEmptyState ErrorState ExpandToggle Icon LiveRegion Menu Skeleton Spinner StatusIndicator" href="../architecture/internal_components.md#treebody" aria-label="TreeBody, internal component, implemented"><rect class="cg-box" x="550" y="348.5" width="170" height="62"/><rect class="cg-inner" x="553" y="351.5" width="164" height="56"/><circle class="cg-glyph" cx="562" cy="359.5" r="4"/><text class="cg-name" x="635" y="377.5"><tspan x="635">TreeBody</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="LiveRegion" data-users="Cards ChoiceResultCount CopyToClipboard Flashbar List Pagination PropertyFilter ResourceTable TablePreferences TreeBody" data-uses="" role="img" aria-label="This component: LiveRegion, public component, implemented"><rect class="cg-box" x="438.4" y="483.8" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="450.4" cy="494.8" r="4"/><text class="cg-name" x="523.4" y="512.8"><tspan x="523.4">LiveRegion</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 955" width="272" height="955" role="group" aria-label="LiveRegion: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-LiveRegion-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="965.4">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="Cards" data-to="LiveRegion" d="M185.2,265.6 L176.4,280.2 C158.5,309.8 149.5,347.7 149.5,393.8 L149.5,480.2 C149.5,583.9 149.5,654.3 149.5,691.3 C149.5,721.3 154,764.4 163,820.4" marker-end="url(#cg-arrow-one-hop-LiveRegion-narrow)"/><path class="cg-edge" data-from="ChoiceResultCount" data-to="LiveRegion" d="M87.1,461.3 C111.3,503.5 126.2,548.4 131.8,595.8 L136.2,633.6 C143.5,695.5 152.4,757.8 162.9,820.4" marker-end="url(#cg-arrow-one-hop-LiveRegion-narrow)"/><path class="cg-edge" data-from="CopyToClipboard" data-to="LiveRegion" d="M185.3,421.1 C161.5,462.5 149.5,499.5 149.5,532.1 L149.5,558 C149.5,609.9 149.5,654.3 149.5,691.3 C149.5,721.3 154,764.4 163,820.4" marker-end="url(#cg-arrow-one-hop-LiveRegion-narrow)"/><path class="cg-edge" data-from="Flashbar" data-to="LiveRegion" d="M200.4,732.3 L179.6,820.4" marker-end="url(#cg-arrow-one-hop-LiveRegion-narrow)"/><path class="cg-edge" data-from="List" data-to="LiveRegion" d="M87.2,150.1 L96,164.7 C113.9,194.4 124.9,249 128.8,328.7 L136.2,478 C143.6,628.3 152.8,742.4 163.6,820.4" marker-end="url(#cg-arrow-one-hop-LiveRegion-narrow)"/><path class="cg-edge" data-from="Pagination" data-to="LiveRegion" d="M186.8,576.7 C161.9,624.1 149.5,662.3 149.5,691.3 C149.5,721.3 154,764.4 163,820.4" marker-end="url(#cg-arrow-one-hop-LiveRegion-narrow)"/><path class="cg-edge" data-from="PropertyFilter" data-to="LiveRegion" d="M186.8,110 C161.9,157.4 149.5,195.6 149.5,224.6 C149.5,261.6 149.5,339.4 149.5,458 C149.5,576.5 149.5,654.3 149.5,691.3 C149.5,721.3 154,764.4 163,820.4" marker-end="url(#cg-arrow-one-hop-LiveRegion-narrow)"/><path class="cg-edge" data-from="ResourceTable" data-to="LiveRegion" d="M96.1,772.4 L135.9,820.4" marker-end="url(#cg-arrow-one-hop-LiveRegion-narrow)"/><path class="cg-edge" data-from="TablePreferences" data-to="LiveRegion" d="M85.7,616.8 C113.5,669 133.7,719.6 146.2,768.7 L159.5,820.4" marker-end="url(#cg-arrow-one-hop-LiveRegion-narrow)"/><path class="cg-edge" data-from="TreeBody" data-to="LiveRegion" d="M85.6,305.7 C111.5,359.7 127.6,432.4 134,524 L136.2,555.8 C143.6,661.6 152.6,749.8 163.3,820.4" marker-end="url(#cg-arrow-one-hop-LiveRegion-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="Cards" data-users="" data-uses="Button CollectionEmptyState ErrorState Icon ItemCard LiveRegion Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TablePreferences TextFilter" href="../cards/overview.md" aria-label="Cards, public component, implemented"><rect class="cg-box" x="164" y="183.6" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="176" cy="194.6" r="4"/><text class="cg-name" x="210" y="212.6"><tspan x="210">Cards</tspan></text></a><a class="cg-node cg-internal cg-implemented" data-name="ChoiceResultCount" data-users="Autosuggest Picker" data-uses="LiveRegion" href="../architecture/internal_components.md#choiceresultcount" aria-label="ChoiceResultCount, internal component, implemented"><rect class="cg-box" x="16.4" y="379.3" width="92" height="82"/><rect class="cg-inner" x="19.4" y="382.3" width="86" height="76"/><circle class="cg-glyph" cx="28.4" cy="390.3" r="4"/><text class="cg-name" x="62.4" y="408.3"><tspan x="62.4">Choice</tspan><tspan x="62.4" dy="20">Result</tspan><tspan x="62.4" dy="20">Count</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="CopyToClipboard" data-users="KeyValuePairs" data-uses="Button Icon LiveRegion StatusIndicator" href="copy_to_clipboard.md" aria-label="CopyToClipboard, public component, implemented"><rect class="cg-box" x="164" y="339.1" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="176" cy="350.1" r="4"/><text class="cg-name" x="210" y="368.1"><tspan x="210">CopyTo</tspan><tspan x="210" dy="20">Clipboard</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Flashbar" data-users="" data-uses="Alert Button LiveRegion" href="flashbar.md" aria-label="Flashbar, public component, implemented"><rect class="cg-box" x="164" y="650.3" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="176" cy="661.3" r="4"/><text class="cg-name" x="210" y="679.3"><tspan x="210">Flashbar</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="List" data-users="" data-uses="Button Icon LiveRegion" href="list.md" aria-label="List, public component, implemented"><rect class="cg-box" x="16.4" y="68.1" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="28.4" cy="79.1" r="4"/><text class="cg-name" x="62.4" y="97.1"><tspan x="62.4">List</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Pagination" data-users="Cards ResourceTable" data-uses="Button FormField Input LiveRegion" href="../table/pagination.md" aria-label="Pagination, public component, implemented"><rect class="cg-box" x="164" y="494.7" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="176" cy="505.7" r="4"/><text class="cg-name" x="210" y="523.7"><tspan x="210">Pagination</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="PropertyFilter" data-users="Cards ResourceTable" data-uses="FilterChips Listbox LiveRegion" href="../table/property_filter.md" aria-label="PropertyFilter, public component, implemented"><rect class="cg-box" x="164" y="28" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="176" cy="39" r="4"/><text class="cg-name" x="210" y="57"><tspan x="210">Property</tspan><tspan x="210" dy="20">Filter</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="ResourceTable" data-users="" data-uses="Button CollectionEmptyState ColumnResizer Dialog EditableCell ErrorState ExpandToggle Icon LiveRegion Menu MoveDialog Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TableBody TableBodyCell TableHead TableHeaderCell TablePreferences TableRoot TableRow TextFilter" href="../table/overview.md" aria-label="ResourceTable, public component, implemented"><rect class="cg-box" x="16" y="690.4" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="28" cy="701.4" r="4"/><text class="cg-name" x="62" y="719.4"><tspan x="62">Resource</tspan><tspan x="62" dy="20">Table</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="TablePreferences" data-users="Cards ResourceTable" data-uses="Button Checkbox Dialog Icon LiveRegion" href="../table/table_preferences.md" aria-label="TablePreferences, public component, implemented"><rect class="cg-box" x="16.4" y="534.8" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="28.4" cy="545.8" r="4"/><text class="cg-name" x="62.4" y="563.8"><tspan x="62.4">Table</tspan><tspan x="62.4" dy="20">Prefer-</tspan><tspan x="62.4" dy="20">ences</tspan></text></a><a class="cg-node cg-internal cg-implemented" data-name="TreeBody" data-users="MoveDialog ResourceTree" data-uses="Button CollectionEmptyState ErrorState ExpandToggle Icon LiveRegion Menu Skeleton Spinner StatusIndicator" href="../architecture/internal_components.md#treebody" aria-label="TreeBody, internal component, implemented"><rect class="cg-box" x="16.4" y="223.7" width="92" height="82"/><rect class="cg-inner" x="19.4" y="226.7" width="86" height="76"/><circle class="cg-glyph" cx="28.4" cy="234.7" r="4"/><text class="cg-name" x="62.4" y="252.7"><tspan x="62.4">TreeBody</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="LiveRegion" data-users="Cards ChoiceResultCount CopyToClipboard Flashbar List Pagination PropertyFilter ResourceTable TablePreferences TreeBody" data-uses="" role="img" aria-label="This component: LiveRegion, public component, implemented"><rect class="cg-box" x="124" y="820.4" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="136" cy="831.4" r="4"/><text class="cg-name" x="170" y="849.4"><tspan x="170">Live</tspan><tspan x="170" dy="20">Region</tspan></text></g></g></svg>
</div>
<figcaption>LiveRegion, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [Cards](../cards/overview.md), [ChoiceResultCount](../architecture/internal_components.md#choiceresultcount), [CopyToClipboard](copy_to_clipboard.md), [Flashbar](flashbar.md), [List](list.md), [Pagination](../table/pagination.md), [PropertyFilter](../table/property_filter.md), [ResourceTable](../table/overview.md), [TablePreferences](../table/table_preferences.md), [TreeBody](../architecture/internal_components.md#treebody).
- Uses: none.
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/live-region` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { createAnnouncer, LiveRegion, type Announcer } from '@wolfmcnally/hielo';
```

## Use

Create an announcer, render its `LiveRegion` once near the top of the view, and call `announce` with the real outcome:

```ts
const announcer = createAnnouncer();

async function save() {
  try {
    await persist();
    announcer.announce('Saved');
  } catch {
    announcer.announce('Saving failed', { assertive: true });
  }
}
```

```svelte
<LiveRegion {announcer} />
```

When the status belongs on screen, such as a save confirmation beside its button, give `LiveRegion` that content instead of an announcer. It shows the content in place and writes the content's plain text to its own visually hidden region, which exists, empty, before the first message. The text is written 100 ms after the region mounts and after each change, which makes it eligible for announcement, so a `LiveRegion` can sit inside `{#if}` with its message. Keep its `tag` and `assertive` for as long as it is mounted, and change only its content:

```svelte
<LiveRegion>{draft > 0 ? `Draft ${draft} saved` : ''}</LiveRegion>
```

Use `tag="span"` where only phrasing content is allowed, such as inside a paragraph or heading; a `div` there would be moved out of the paragraph when the browser parses server-rendered markup. Use `visuallyHidden` when the visible change, such as a bare count, does not say enough on its own; the content is then not shown and only its text reaches the region:

```svelte
<span>{files}</span>
<LiveRegion visuallyHidden>{files > 0 ? `Files queued: ${files}` : ''}</LiveRegion>
```

Give each action one live message: two regions changed by the same action can both be read.

## API

| Member | Meaning |
|---|---|
| `createAnnouncer({ delayMs = 100 })` | Creates an announcer. |
| `announce(message, { assertive? })` | Announces politely, or assertively for outcomes that need immediate attention. |
| `dispose()` | Cancels a pending announcement. |
| `polite`, `assertive` | The regions' current text, read by `LiveRegion`. |

`LiveRegion` takes either an `announcer` or content, never both:

| Prop | Meaning |
|---|---|
| `announcer` | Renders the announcer's polite and assertive regions, visually hidden. |
| `children` | Content shown in place; its plain text is written to a separate visually hidden region. |
| `assertive` | With content: announces assertively, for outcomes that need immediate attention. Default `false`. |
| `visuallyHidden` | With content: the content is not shown, and is not reachable or read in place, even when a class sets its display; only its text reaches the region. Default `false`. |
| `tag` | With content: `'div'` (default) or `'span'`. |
| `class` | With an announcer: classes added to each region. With content: classes added to the content's element. |

## Accessibility

- With an announcer, `LiveRegion` renders a polite and an assertive region, visually hidden, present and empty from the first render, including server rendering: assistive technology ignores a region inserted together with its content.
- An announcer clears its region before each announcement and writes the message after `delayMs`, so the same message announced twice is read twice, and messages arriving in quick succession collapse to the last.
- With content, `LiveRegion` renders the content and, beside it, one visually hidden region that is empty when it is inserted. It reads the content's text when it mounts and whenever the content changes, and writes the text to the region through its own announcer, 100 ms later. Text present at mount, and every changed text, therefore becomes eligible for announcement; whether and how it is spoken is up to assistive technology, and so is whether browse mode meets the text both in place and in the region. Check both with a screen reader; no automated test can.
- The text written to the region is the content's plain text: each element boundary is a word break and whitespace collapses. Text inside `aria-hidden` descendants is included, and labels such as `aria-label` and image `alt` are not added. For exact phrasing, or a message that is not the visible text, use an announcer.
- Changes within the delay collapse to the last text. Emptying the content clears the region and withdraws a message still waiting, and the same text returning afterwards is written again. An unchanged text is not written again, because nothing changed; use an announcer when the same outcome can recur, such as two identical saves.
- Choose `tag` and `assertive` before the first message and keep them for that mount: changing `tag` replaces both elements.
- Hielo's components do not announce the outcome of your commands; only your code knows it.
- A native modal dialog makes the rest of the page inert, including its live region. While a [Dialog](dialog.md) is open, announce through a `LiveRegion` inside it.

## Edge cases

- Render one `LiveRegion` per announcer. Two regions for one announcer read every message twice.
- A visually hidden content element is hidden with the native `hidden` attribute and made inert, so a control inside it can neither be seen nor focused; only the text reaches the region.
- Keep `assertive` for outcomes that need immediate attention; it interrupts whatever is being read.

## Example

The playground example captures the words at the moment a user saves a draft, queues a file or shows an upload result. Switching languages updates visible statuses while the live region keeps the words already queued.

```svelte
      <LiveRegion tag="span" visuallyHidden={showTranslatedDraft}>{draftSpeech}</LiveRegion>
      {#if showTranslatedDraft}<span>{draftStatus}</span>{/if}
```

```svelte
    <span data-testid="file-count">{files}</span>
    <LiveRegion visuallyHidden>{filesSpeech}</LiveRegion>
```

```svelte
    {#if uploadSpeech}
      <LiveRegion visuallyHidden={showTranslatedUpload}>
        {#each uploadSpeech as line, index (index)}<div>{line}</div>{/each}
      </LiveRegion>
      {#if showTranslatedUpload}
        <div>
          {#each uploadStatus as line, index (index)}<div>{line}</div>{/each}
        </div>
      {/if}
    {/if}
```

Its two lines are written to the region as "Upload complete 3 files".

The complete example is `project/apps/playground/src/primitives/LiveRegionExample.svelte`.
