# ColumnLayout

Up to a given number of equal columns, two by default, for adjacent items such as a resource's properties. It is a [Grid](grid.md) with a ceiling: it reflows from its own width as Grid does, but never shows more columns than asked, however wide its region.

<!-- hielo:component ColumnLayout -->

<!-- hielo:graph begin one-hop ColumnLayout -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="ColumnLayout">
<div class="cg-viewport" aria-label="ColumnLayout: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 192" width="736" height="192" role="group" aria-label="ColumnLayout: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ColumnLayout-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="ColumnLayout" data-to="Grid" d="M368,70 L368,146" marker-end="url(#cg-arrow-one-hop-ColumnLayout-wide)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ColumnLayout" data-users="" data-uses="Grid" role="img" aria-label="This component: ColumnLayout, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">ColumnLayout</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Grid" data-users="ColumnLayout" data-uses="" href="grid.md" aria-label="Grid, public component, implemented"><rect class="cg-box" x="283" y="146" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="157" r="4"/><text class="cg-name" x="368" y="175"><tspan x="368">Grid</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 232" width="272" height="232" role="group" aria-label="ColumnLayout: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ColumnLayout-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="ColumnLayout" data-to="Grid" d="M120.2,90 L151.8,166" marker-end="url(#cg-arrow-one-hop-ColumnLayout-narrow)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ColumnLayout" data-users="" data-uses="Grid" role="img" aria-label="This component: ColumnLayout, public component, implemented"><rect class="cg-box" x="61.4" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="73.4" cy="39" r="4"/><text class="cg-name" x="107.4" y="57"><tspan x="107.4">Column</tspan><tspan x="107.4" dy="20">Layout</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Grid" data-users="ColumnLayout" data-uses="" href="grid.md" aria-label="Grid, public component, implemented"><rect class="cg-box" x="118.6" y="166" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="130.6" cy="177" r="4"/><text class="cg-name" x="164.6" y="195"><tspan x="164.6">Grid</tspan></text></a></g></svg>
</div>
<figcaption>ColumnLayout, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: [Grid](grid.md).
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/layout-foundations`; its "Page width" slider narrows the region without resizing the window (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { ColumnLayout, type ColumnLayoutProps } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `columns` | `1 \| 2 \| 3 \| 4` | The most columns to show; 2 by default. Any other value throws. |
| `minColumnWidth` | `string` | Desired minimum width per column as a CSS length. Defaults to `--hielo-grid-column-min`. A value that could end its style declaration is ignored, as for [Header](header.md)'s `stickyOffset`. |
| `gap` | `'normal' \| 'none'` | Spacing between items on both axes. `'normal'` uses Grid’s step 4. |
| `dividers` | `boolean` | Draw decorative dividers between neighboring cells in each row. Off by default. |
| `children` | snippet | The items, each one grid cell. |

Every other attribute goes on the element.

## Layout

The count is a ceiling, not a fixed count: when the region is too narrow for that many columns of at least the configured minimum, it shows fewer, down to one, exactly as Grid does. With fewer children than columns, the children share the whole width. The children are the items, in order; the default gap is Grid's step 4. Set `gap="none"` to remove the space between items. Set `minColumnWidth` to tune one layout. Change the `--hielo-grid-column-min` [global token](theming.md#global-tokens) to change the default. A nested ColumnLayout keeps its own count and minimum.

Set `dividers` to draw a line between adjacent cells in the same row. Wrapped rows have a line only where two cells share a gutter. Single-cell rows have none. Spans and breakpoints are outside ColumnLayout's equal-column layout. See the [inspiration map](../architecture/cloudscape_inspiration.md) for Cloudscape's Column layout.

## Example

Excerpts of the playground example, checked against it by the test suite. Six settings with dividers, at most four to a row:

```svelte
        <ColumnLayout columns={4} dividers>
          {#each settings as [name, value] (name)}
            <div><Box color="secondary">{name}</Box>{value}</div>
          {/each}
        </ColumnLayout>
```

On the stylesheet path:

```svelte
            <div
              class="hielo-grid hielo-column-layout hielo-column-layout--columns-4 hielo-column-layout--dividers"
            >
```

### Lay out short articles

Put one [TextContent](text_content.md) in each column to lay out short articles with their own headings and links. Set `minColumnWidth` to give prose room before the columns stack. Cap the grid's inline size and allow long unbroken words to wrap with ordinary CSS. Choose heading levels from the surrounding page. The playground's Page width slider shows the same two articles side by side and stacked in reading order.

```svelte
  <ColumnLayout
    minColumnWidth="20rem"
    style="max-inline-size: 120ch; overflow-wrap: anywhere"
    data-testid="foundations-editorial"
  >
    <TextContent>
      <h4>{copy('editorialReadings', 'Review readings')}</h4>
      <p>
        {copy(
          'editorialReadingsBody',
          'The harbour station uploads readings each hour. Check neighboring records before correcting a reading.',
        )}
        <a href="#/table">{copy('editorialReadingsLink', 'Browse readings')}</a>
      </p>
    </TextContent>
    <TextContent>
      <h4>{copy('editorialArchive', 'Find archived files')}</h4>
      <p>
        {copy(
          'editorialArchiveBody',
          'The archive keeps the original files by station and month. Use the file browser to find the source for a reading.',
        )}
        <a href="#/files">{copy('editorialArchiveLink', 'Open the archive')}</a>
      </p>
    </TextContent>
  </ColumnLayout>
```

The complete example is `project/apps/playground/src/primitives/LayoutFoundationsExample.svelte`.

## Without Svelte

Link `theme.css` and `layout.css` as [SpaceBetween](space_between.md#without-svelte) describes, then write both the Grid class and the ColumnLayout classes:

| Class | Effect |
|---|---|
| `hielo-grid hielo-column-layout` | Equal columns, at most two. |
| `hielo-column-layout--columns-1`, `--columns-3`, `--columns-4` | At most one, three or four columns instead. |
| `hielo-column-layout--no-gap` | Remove the spacing between items. |
| `hielo-column-layout--dividers` | Draw dividers between occupied cells in the same row in browsers with Grid gap decorations. |

```html
<div class="hielo-grid hielo-column-layout hielo-column-layout--columns-3 hielo-column-layout--dividers">
  <div>Region</div>
  <div>Owner</div>
  <div>Size</div>
</div>
```

For plain HTML, set the existing `--hielo-grid-column-min` token on the layout or a containing region, for example `style="--hielo-grid-column-min: 10rem"`. Nested layouts share that theme scope. The Svelte `minColumnWidth` prop applies to one layout only.

## Accessibility

- ColumnLayout keeps each item's semantics and reading order.
- Column dividers are decorative.
- Reflow keeps the order of the items, so the visual order always matches the reading and focus order.
