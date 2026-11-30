# SpaceBetween

Even spacing between elements, vertically or in a wrapping row, on Hielo's spacing steps. It is one flex element and never wraps a child.

<!-- hielo:component SpaceBetween -->

<!-- hielo:graph begin one-hop SpaceBetween -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="SpaceBetween">
<div class="cg-viewport" aria-label="SpaceBetween: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 122" width="736" height="122" role="group" aria-label="SpaceBetween: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-SpaceBetween-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="SpaceBetween" data-users="" data-uses="" role="img" aria-label="This component: SpaceBetween, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">SpaceBetween</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 142" width="272" height="142" role="group" aria-label="SpaceBetween: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-SpaceBetween-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="SpaceBetween" data-users="" data-uses="" role="img" aria-label="This component: SpaceBetween, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Space</tspan><tspan x="136" dy="20">Between</tspan></text></g></g></svg>
</div>
<figcaption>SpaceBetween, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: none.
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/layout` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { SpaceBetween, type SpaceBetweenProps, type SpaceSize } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `direction` | `'vertical' \| 'horizontal'` | A column (the default) or a row that wraps onto further lines. |
| `size` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | The spacing step between items, `--hielo-space-1` to `--hielo-space-6`; 4 by default. |
| `align` | `'start' \| 'center' \| 'end'` | Cross-axis alignment of the items; without it they stretch. |
| `as` | `'div' \| 'ul' \| 'ol' \| 'dl'` | The element; `div` by default. |
| `children` | snippet | The items. |

Every other attribute, including `class`, `style`, `id`, `role`, `aria-*`, `data-*` and event handlers, goes on the element.

## Spacing

The space is the element's `gap`, so it falls between its rendered flex items, never before the first or after the last:

- a child that renders nothing leaves no gap;
- a run of bare text between elements is one item, and whitespace alone is none;
- a child with `display: contents` contributes its own children as items;
- a child may still grow, shrink or push later items to the end, for example with `flex: 1 0 0`.

The step is read where the element sits, so a `data-hielo-density` on it or on an ancestor sets the spacing, and a nested compact region spaces its items with the compact steps.

With `as="ul"` or `as="ol"` the items are the list's own `li` elements, and the list keeps its markers, numbering and padding; remove them with your own CSS when the list should look plain. With `as="dl"` the `dt`, `dd` and grouping `div` elements stay its direct children, and `dd` keeps its native indent. A table is never a SpaceBetween: its rows keep the table's own spacing.

## Example

Excerpts of the playground example, checked against it by the test suite. A row of controls:

```svelte
<SpaceBetween direction="horizontal" align="center" size={3} data-testid="layout-component-row">
  <Button>{copy('upload', 'Upload')}</Button>
  <Button>{copy('download', 'Download')}</Button>
  <Box as="span" color="secondary">{copy('twoReadings', 'Two readings')}</Box>
</SpaceBetween>
```

The same row on the stylesheet path:

```svelte
<div
  class="hielo-space-between hielo-space-between--horizontal hielo-space-between--size-3 hielo-space-between--align-center"
  data-testid="layout-class-row"
>
```

The complete example is `project/apps/playground/src/primitives/LayoutExample.svelte`.

## Without Svelte

A page whose HTML Svelte does not render links the stylesheets and writes the classes. Copy `theme.css` and `layout.css` from the installed `@wolfmcnally/hielo` package (`dist/theme.css` and `dist/layout/layout.css`), or let the application's bundler emit them, and link both, `theme.css` first:

```html
<link rel="stylesheet" href="/assets/hielo/theme.css" />
<link rel="stylesheet" href="/assets/hielo/layout.css" />
```

| Class | Effect |
|---|---|
| `hielo-space-between` | A column with gap step 4. |
| `hielo-space-between--horizontal` | A wrapping row instead. |
| `hielo-space-between--size-1` … `--size-6` | Gap step 1 to 6 (except 4, the default, which needs no class). |
| `hielo-space-between--align-start`, `--align-center`, `--align-end` | Cross-axis alignment. |

A complete row with native children:

```html
<div class="hielo-space-between hielo-space-between--horizontal hielo-space-between--size-3 hielo-space-between--align-center">
  <button type="button">Upload</button>
  <button type="button">Download</button>
  <span class="hielo-box hielo-box--secondary">Two objects</span>
</div>
```

Every modifier is a single-class selector, so your own class overrides it by order or specificity.

In a horizontal row each item keeps at least its content's width, so the row wraps rather than squeezing its controls. An item that holds wide scrolling content, such as a wrapper around a table, needs `min-width: 0` on that item so the table scrolls inside it instead of widening the row; in a vertical SpaceBetween or a [Grid](grid.md) no extra rule is needed.

## Accessibility

- SpaceBetween adds no role and no landmark; a list stays a list for assistive technology.
- It sets no `overflow`, so it never clips its items or their focus rings itself.
