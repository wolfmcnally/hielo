# ContentLayout

Arrange page-wide notices, breadcrumbs, and headings above a page's body with consistent spacing and a shared content width.

<!-- hielo:component ContentLayout -->

<!-- hielo:graph begin one-hop ContentLayout -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="ContentLayout">
<div class="cg-viewport" aria-label="ContentLayout: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 122" width="736" height="122" role="group" aria-label="ContentLayout: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ContentLayout-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ContentLayout" data-users="" data-uses="" role="img" aria-label="This component: ContentLayout, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">ContentLayout</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 142" width="272" height="142" role="group" aria-label="ContentLayout: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ContentLayout-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ContentLayout" data-users="" data-uses="" role="img" aria-label="This component: ContentLayout, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Content</tspan><tspan x="136" dy="20">Layout</tspan></text></g></g></svg>
</div>
<figcaption>ContentLayout, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: none.
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/layout-foundations` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { ContentLayout, type ContentLayoutProps } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `notifications` | snippet | Page-wide notices, placed first when supplied. |
| `breadcrumbs` | snippet | Breadcrumb navigation, placed after notifications and before the header. |
| `header` | snippet | The page header, usually a [Header](header.md) at level 1; absent by default. |
| `secondaryHeader` | snippet | Optional heading content before the body. It can appear on its own or follow the page header. |
| `overlap` | boolean | Extends the header surface behind the start of the body when a primary header is supplied. Defaults to false. |
| `children` | snippet | The page's content. |
| `maxContentWidth` | CSS length | Optional maximum width shared by all regions, centered together. A value that could end its style declaration is ignored, as for [Header](header.md)'s `stickyOffset`. |
| `padding` | `'none'` or `'inset'` | Defaults to `'none'`. Use `'inset'` to add inline gutters to all regions. |

Every other attribute goes on the root element.

## Layout

Regions are spaced by step 6, the largest step, and fill their available width by default. ContentLayout has a transparent background and adds no sticky behaviour. The application owns the page width and supplies any navigation and notification content. Set `padding="inset"` to give every region inline gutters of up to spacing step 4. Set `maxContentWidth` to a length such as `72rem` to center the regions within that limit. The regions still shrink to fit narrow containers, and the root keeps its full available width. The body can use [Containers](container.md) for inset groups and set its own spacing.

The secondary header sits in a neutral wrapper that shares the width and spacing of the other regions. Omit it to keep the existing flow with no empty row or extra gap. A sticky [Header](header.md) inside either header region stays within its wrapper.

### Header surfaces

The header follows the page background by default. For a panel around just the title and actions, give the [Header](header.md) in the snippet an application class. Pair the surface with the matching text token. A border can keep the panel edge visible when forced colors flatten the fills. Leave forced-color adjustment enabled so the browser can apply system colors to the content and its focus indicators.

Use `overlap` when the same themed surface should continue behind the optional secondary header and into the top of the body. The overlap stays within the layout's content width and gutters.

## Example

Excerpts of the playground example, checked against it by the test suite. A page header above the page's content:

```svelte
  <ContentLayout data-testid="foundations-components">
    {#snippet header()}
      <Header level={4} headingId="foundations-title" class="station-header-surface">
```

The example styles that class inside its layout demo. In a plain stylesheet, use the application class directly.

```css
  .region :global(.station-header-surface) {
    padding: var(--hielo-space-4);
    border: 1px solid var(--hielo-color-border);
    border-radius: var(--hielo-radius-1);
    background-color: var(--hielo-color-surface);
    color: var(--hielo-color-text);
  }
```

The placement example lets you toggle overlap and inline gutters independently. Narrow the page width to see the regions reach the layout's edges when gutters are off.

```svelte
  <ContentLayout
    maxContentWidth="30rem"
    overlap={overlapHeader}
    padding={insetPage ? 'inset' : 'none'}
    data-testid="foundations-placement"
  >
    {#snippet notifications()}<p>
        {copy('maintenance', 'Scheduled storage maintenance')}
      </p>{/snippet}
```

On the stylesheet path:

```svelte
  <div class="hielo-content-layout" data-testid="foundations-classes">
    <div class="hielo-content-layout__header">
      <div class="hielo-header station-header-surface">
```

The complete example is `project/apps/playground/src/primitives/LayoutFoundationsExample.svelte`.

## Without Svelte

Link `theme.css` and `layout.css` as [SpaceBetween](space_between.md#without-svelte) describes, then write:

| Class | Element |
|---|---|
| `hielo-content-layout` | The page content. |
| `hielo-content-layout--inset` | Add inline gutters to every region. Add to the root. |
| `hielo-content-layout--overlap` | Extend the header surface into the body. Add to the root when it has a primary header. |
| `hielo-content-layout__notifications` | The optional notifications region. |
| `hielo-content-layout__breadcrumbs` | The optional breadcrumbs region. |
| `hielo-content-layout__header` | The optional page header region. |
| `hielo-content-layout__secondary-header` | The optional secondary header region. |
| `hielo-content-layout__body` | The content region. |

```html
<main>
  <div class="hielo-content-layout">
    <div class="hielo-content-layout__header">…</div>
    <div class="hielo-content-layout__secondary-header">…</div>
    <div class="hielo-content-layout__body">…</div>
  </div>
</main>
```

## Accessibility

- ContentLayout renders neutral `div`s and adds no landmark. Put it inside the application's own `main`, so the page has exactly one.
- The reading and focus order follows notifications, breadcrumbs, page header, secondary header, then body. Choose heading levels that fit the page outline. The supplied content owns any navigation or announcement semantics.
