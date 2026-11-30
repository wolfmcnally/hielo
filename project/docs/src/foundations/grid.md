# Grid

Equal columns of at least a minimum width, as many as fit the Grid's own width. Because the columns are computed from the width of the Grid itself, it reflows wherever it sits, in a sidebar as on a full page, with no breakpoints and no script. For a fixed asymmetric layout, such as a dashboard row, the Grid can instead have twelve equal columns that its items span, offset, push and pull.

<!-- hielo:component Grid -->

<!-- hielo:graph begin one-hop Grid -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Grid">
<div class="cg-viewport" aria-label="Grid: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 212" width="736" height="212" role="group" aria-label="Grid: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Grid-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="223">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="ColumnLayout" data-to="Grid" d="M417.6,70 L318.4,118" marker-end="url(#cg-arrow-one-hop-Grid-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ColumnLayout" data-users="" data-uses="Grid" href="column_layout.md" aria-label="ColumnLayout, public component, implemented"><rect class="cg-box" x="376" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="388" cy="39" r="4"/><text class="cg-name" x="461" y="57"><tspan x="461">ColumnLayout</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Grid" data-users="ColumnLayout" data-uses="" role="img" aria-label="This component: Grid, public component, implemented"><rect class="cg-box" x="190" y="118" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="202" cy="129" r="4"/><text class="cg-name" x="275" y="147"><tspan x="275">Grid</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 252" width="272" height="252" role="group" aria-label="Grid: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Grid-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="263">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="ColumnLayout" data-to="Grid" d="M159.6,90 L112.4,138" marker-end="url(#cg-arrow-one-hop-Grid-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ColumnLayout" data-users="" data-uses="Grid" href="column_layout.md" aria-label="ColumnLayout, public component, implemented"><rect class="cg-box" x="144" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="156" cy="39" r="4"/><text class="cg-name" x="190" y="57"><tspan x="190">Column</tspan><tspan x="190" dy="20">Layout</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Grid" data-users="ColumnLayout" data-uses="" role="img" aria-label="This component: Grid, public component, implemented"><rect class="cg-box" x="36" y="138" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="48" cy="149" r="4"/><text class="cg-name" x="82" y="167"><tspan x="82">Grid</tspan></text></g></g></svg>
</div>
<figcaption>Grid, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [ColumnLayout](column_layout.md).
- Uses: none.
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/layout`; its "Region width" slider narrows the region around the Grid without resizing the window (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Grid, gridItemClass, type GridItemOptions, type GridProps } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `minColumnWidth` | CSS length | The narrowest a column may be, for this Grid alone; otherwise `--hielo-grid-column-min`, `14rem` by default. No effect with `twelveColumns`. A value that could end its style declaration is ignored, as for [Header](header.md)'s `stickyOffset`. |
| `size` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | The spacing step between columns and rows; 4 by default. |
| `gap` | `'normal' \| 'none'` | `'none'` sets the column and row gaps to zero, so `size` has no effect; `'normal'` by default. |
| `twelveColumns` | boolean | Twelve equal columns that the items place themselves on with `gridItemClass`, instead of auto-fit columns; `false` by default. |
| `children` | snippet | The items, each one grid cell. |

Every other attribute goes on the element; a `style` you pass is kept beside the column minimum.

## Layout

In the default auto-fit mode, the Grid's children are its items, in order, one per cell, and every column is the same width. When fewer items than columns fit, the items share the whole width. When the Grid is narrower than the minimum, it shows one column as wide as itself. A Grid's `minColumnWidth` applies to that Grid alone, never to a Grid nested inside it; the `--hielo-grid-column-min` token, like any token, applies to the whole subtree it is set on, nested Grids included.

Items may shrink below their content's width, so a wide table inside an item scrolls in its own region and keeps its focus instead of widening the page. The Grid sets no `overflow`, so it never clips its items or their focus rings itself.

With `gap="none"` the column and row gaps are zero, so tiles that draw their own borders or backgrounds meet edge to edge; margins or alignment the items set themselves still apply. Only that Grid loses its gap, never a Grid nested inside it.

## Twelve columns

With `twelveColumns` the Grid has twelve equal columns separated by its gap, and each item spans the whole row unless it says otherwise. An item places itself by putting the classes `gridItemClass` returns on its own element, so it stays a direct child:

| Option | Values | Meaning |
|---|---|---|
| `span` | 1 to 12, or an object with optional `base`, `medium` and `wide` spans | The columns the item spans. A number applies at every width. |
| `offset` | 0 to 11 | Columns left empty before the item. The offset is reduced so that offset and span fit in twelve, and the empty columns travel with the item when it wraps to the next row. |
| `push` | 0 to 11 | Columns to draw the item later by. |
| `pull` | 0 to 11 | Columns to draw the item earlier by; with `push` as well, the item moves by the difference. |

Any value outside its range, or not a whole number, is ignored, and the defaults name no class, so `gridItemClass({})` is the empty string. The classes do nothing outside a twelve-column Grid, and only an offset, pushed or pulled item gets a margin or positioning. Items fill each row in source order and wrap when the next one does not fit. Push and pull move only the drawn box, relative to the slot the item keeps, so the items after it keep their slots; a shifted box may cover a neighbour or extend past the Grid's edge, and it never changes the reading or focus order (see [Accessibility](#accessibility)).

For a width-dependent span, use `gridItemClass({ span: { medium: 8, wide: 6 } })`. The item uses `base`, or 12 if omitted, below 32rem. At 32rem it uses `medium` if set, and at 48rem it uses `wide` if set. A missing tier keeps the previous span. Set a tier to 12 to make the item full-width again. Each Grid measures its own content width, so a nested Grid can use a different span tier at the same viewport width. Offsets are fitted to the span in effect, and push and pull still move by the Grid's column step.

A Grid narrower than its eleven gaps has columns of zero width. The gap comes from `size` and `gap="none"`, as in the auto-fit mode; a `column-gap` or `gap` set directly on the Grid is not used by offsets, pushes or pulls, so they would step by the wrong amount. A font-relative spacing token resolves once, with the Grid's font size, so items in smaller or larger type still step by the Grid's gap; set that font size on an element around the Grid rather than on the Grid itself, since Firefox resolves it against the Grid's parent there.

Two things go on an element inside an item rather than on the item itself:

- A nested Grid. An item that is itself a Grid would step by its own gap rather than its parent's, so put the nested Grid inside a wrapper element that carries the item classes.
- A different text direction. Offsets, pushes and pulls start from the item's own inline start, which is the Grid's in a right-to-left Grid as in a left-to-right one; an item whose `dir` differed from the Grid's would be offset from the wrong side, so set that `dir` on an element inside the item.

## Example

Excerpts of the playground example, checked against it by the test suite. Cards that reflow with their region:

```svelte
    <Grid data-testid="layout-grid">
      {#each cards as card (card)}
        <Box padding={4} class="card">{card}</Box>
      {/each}
    </Grid>
```

Tiles with no space between them:

```svelte
<Grid gap="none" minColumnWidth="10rem" data-testid="layout-flush-grid">
  {#each [copy('running', 'Running'), copy('stopped', 'Stopped'), copy('pending', 'Pending'), copy('failed', 'Failed')] as state (state)}
    <Box padding={3} class="card">{state}</Box>
  {/each}
</Grid>
```

A twelve-column dashboard row: a full-width overview, an 8 and 4 split, a centred item offset by three columns, and a pair whose drawn order is swapped by push and pull:

```svelte
<Grid twelveColumns data-testid="layout-twelve-grid">
  <Box padding={3} class="card">{copy('overview', 'Overview')}</Box>
  <Box padding={3} class="card {gridItemClass({ span: 8 })}">
    {copy('requests', 'Requests')}
  </Box>
  <Box padding={3} class="card {gridItemClass({ span: 4 })}">{copy('errors', 'Errors')}</Box>
  <Box padding={3} class="card {gridItemClass({ span: 6, offset: 3 })}">
    {copy('latency', 'Latency')}
  </Box>
  <Box padding={3} class="card {gridItemClass({ span: 4, push: 8 })}">
    {copy('alarms', 'Alarms')}
  </Box>
  <Box padding={3} class="card {gridItemClass({ span: 8, pull: 4 })}">
    {copy('traffic', 'Traffic')}
  </Box>
</Grid>
```

Under **Responsive spans and direction**, keep the window wide and move **Responsive grid width** from 28 to 36 to 60 rem. Requests and Errors sit inside their own Grid, so they can still stack after Traffic has moved beside them. Toggle **Right-to-left grid** to mirror the placement. Tab still reaches Requests, Errors, then Traffic.

```svelte
<Grid
  twelveColumns
  dir={rightToLeft ? 'rtl' : 'ltr'}
  data-testid="layout-responsive-outer"
  style="inline-size: min(100%, {responsiveWidth}rem)"
>
  <div
    class={gridItemClass({ span: { medium: 8, wide: 7 } })}
    data-testid="layout-responsive-wrapper"
  >
    <Grid twelveColumns gap="none" data-testid="layout-responsive-inner">
      <button
        type="button"
        class="responsive-demo-button {gridItemClass({ span: { medium: 6 } })}"
      >
        {copy('requests', 'Requests')}
      </button>
      <button
        type="button"
        class="responsive-demo-button {gridItemClass({ span: { medium: 6 } })}"
      >
        {copy('errors', 'Errors')}
      </button>
    </Grid>
  </div>
  <button
    type="button"
    class="responsive-demo-button {gridItemClass({ span: { medium: 4, wide: 5 } })}"
  >
    {copy('traffic', 'Traffic')}
  </button>
  <div class={gridItemClass({ span: { medium: 8, wide: 9 }, offset: 6 })}>
    {copy('latency', 'Latency')}
  </div>
</Grid>
```

On the stylesheet path, with the public token setting the minimum:

```svelte
<div class="hielo-grid" style="--hielo-grid-column-min: 10rem" data-testid="layout-class-grid">
```

The complete example is `project/apps/playground/src/primitives/LayoutExample.svelte`.

## Without Svelte

Link `theme.css` and `layout.css` as [SpaceBetween](space_between.md#without-svelte) describes, then write the classes:

| Class | Effect |
|---|---|
| `hielo-grid` | Equal columns of at least `--hielo-grid-column-min`, gap step 4. |
| `hielo-grid--size-1` … `--size-6` | Gap step 1 to 6 (except 4, the default). |
| `hielo-grid--no-gap` | Zero column and row gaps; it wins over a size class beside it. |
| `hielo-grid--twelve` | Twelve equal columns; each item spans all twelve unless it has a span class. |
| `hielo-grid-item--span-1` … `--span-11` | On an item: span 1 to 11 columns. |
| `hielo-grid-item--responsive` | On a direct item with a medium or wide span: make its twelve-column Grid measure its content width. |
| `hielo-grid-item--span-medium-1` … `--span-medium-12` | On a responsive item: span 1 to 12 columns at 32rem and above. |
| `hielo-grid-item--span-wide-1` … `--span-wide-12` | On a responsive item: span 1 to 12 columns at 48rem and above. |
| `hielo-grid-item--offset-1` … `--offset-11` | On an item: leave 1 to 11 columns empty before it; keep offset and span within twelve. |
| `hielo-grid-item--push-1` … `--push-11` | On an item: draw it 1 to 11 columns later. |
| `hielo-grid-item--pull-1` … `--pull-11` | On an item: draw it 1 to 11 columns earlier. |

Set `--hielo-grid-column-min` on the Grid or any ancestor to change the minimum; it is a [global token](theming.md#global-tokens). A complete Grid with native children:

```html
<div class="hielo-grid" style="--hielo-grid-column-min: 10rem">
  <div>North</div>
  <div>South</div>
  <div>East</div>
  <div>West</div>
</div>
```

## Accessibility

- Grid adds no role; its items keep their own semantics and reading order.
- Reflow keeps the order of the items, so in the auto-fit mode the visual order always matches the reading and focus order.
- In the twelve-column mode, push and pull displace items visually while the reading order and the Tab order stay in source order. Keep the meaningful sequence in the source (WCAG 1.3.2 Meaningful Sequence, 2.4.3 Focus Order), and use push and pull only where the drawn order does not change the meaning.
