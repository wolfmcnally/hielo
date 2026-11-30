# Container

A padded group of related content: optional media, a header, content and a footer, spaced in that order. It is a local inset group, such as one panel of settings; for the rhythm of a whole page, use [ContentLayout](content_layout.md).

<!-- hielo:component Container -->

<!-- hielo:graph begin one-hop Container -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Container">
<div class="cg-viewport" aria-label="Container: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 122" width="736" height="122" role="group" aria-label="Container: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Container-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Container" data-users="" data-uses="" role="img" aria-label="This component: Container, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">Container</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 122" width="272" height="122" role="group" aria-label="Container: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Container-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Container" data-users="" data-uses="" role="img" aria-label="This component: Container, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Container</tspan></text></g></g></svg>
</div>
<figcaption>Container, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: none.
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/layout-foundations` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Container, type ContainerProps } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `media` | snippet | Media such as an image or video, above the other regions or beside them. |
| `mediaPosition` | `'top' \| 'side'` | `'side'` places the media in a column at the inline start, beside the header, content and footer. Defaults to `'top'`. |
| `mediaWidth` | string | The side media column's width, a CSS length or percentage of the container's width. Defaults to `33%`; used only for side media. |
| `header` | snippet | The group's header, usually a [Header](header.md); absent by default. |
| `children` | snippet | The content. |
| `footer` | snippet | The group's footer, such as its actions; absent by default. |
| `fitHeight` | boolean | Fill the available height of a parent with a set height. Only the content region scrolls when it overflows. Off by default. |
| `stickyHeader` | boolean | Keep the entire header snippet together at the start of its nearest scrollport. Off by default. |
| `stickyHeaderOffset` | string | Nonnegative CSS length above the sticky region, for example `1.5rem`. Defaults to zero and applies when there is a sticky header. |
| `headerPadding`, `contentPadding`, `footerPadding` | `'normal' \| 'none'` | Set a region to `'none'` to remove its inset to the container edge. Defaults to `'normal'`. |

Every other attribute goes on the root element.

## Layout

The container pads its regions by spacing step 5 and spaces them by step 4. Only the regions given are rendered. A region with no padding spans the container’s inline edges. It also reaches the block-start edge when first or the block-end edge when last. The gaps between regions stay the same, and top media keeps its normal inset. Padding opt-outs cancel the built-in inset. Account for any custom padding on the root in your own layout. Size the media element and supply text alternatives in the snippet. Each region keeps everything its snippet renders together; the content's own internal spacing is the caller's, for example with [SpaceBetween](space_between.md). The container draws no border, background or shadow; a surface treatment belongs to the application.

With side media, the media column runs edge to edge along the container's inline start, top and bottom, and the other regions keep their inset from it and from the other edges. In right-to-left text it is on the right. Each region gets a row. When the media is taller than the regions, the content row takes the extra height, so the footer stays at the bottom edge. An omitted `mediaWidth`, or one that is not a CSS length or percentage, gives `33%`; so does one with quotes, backslashes or unbalanced parentheses. A negative width becomes 0, and the column never grows so wide that the regions' insets leave the container. Side media stays beside the content by default. To let it stack above the header, body and footer, place the Container directly inside a wrapper with the `hielo-container-query` class. The media stacks when the wrapper is narrower than 32rem, regardless of the viewport width. Give the wrapper its width through the surrounding layout, since inline-size containment prevents its contents from determining that width. When stacked, the media uses the top layout and `mediaWidth` has no effect. To fill the column, give the media element `display: block`, full inline and block size, and `object-fit: cover`.

When `fitHeight` is enabled, the content fills the space left by the media, header, footer and gaps. Give the parent enough height for those fixed regions. Side media spans the fitted height beside them while the content scrolls between the header and footer. When fitted media stacks, it can shrink and is capped at one third of the block size so the header, body and footer have room. Size the media to fit that space. The content region is a keyboard tab stop so that long content can be scrolled without a pointer.

Omit the content snippet for a fitted side preview with just a header, a footer or both. Each supplied region keeps its natural height. The header sits at the top and the footer at the bottom, honoring their padding settings. The media fills the column even when both regions are omitted, and the column clips any part of the media that extends beyond it. Container adds no tab stop when the content is omitted.

## Sticky header

Pass `stickyHeader` when the header contains controls or other content that should stay together while the panel scrolls. Its nearest ancestor scroll area owns the pinning, or the page does when there is no enclosing scroll area. Set `stickyHeaderOffset` to clear chrome in that scroll area. A nested Container can set its own offset independently.

The offset reserves space above the header before scrolling so the header starts clear of the first body action. With `fitHeight`, the body remains the keyboard-scrollable region. Give the fitted Container enough height for the offset, header, footer and a usable body. Use the Container's flag for the whole region and compose an ordinary [Header](header.md) within it.

## Example

Excerpts of the playground example, checked against it by the test suite. A panel with a header and a footer action:

```svelte
<Container>
  {#snippet header()}<Header level={5}>{copy('general', 'General')}</Header>{/snippet}
```

```svelte
  {#snippet footer()}<Button>{copy('saveSettings', 'Save settings')}</Button>{/snippet}
</Container>
```

The playground’s fitted container sits inside a wrapper with the `hielo-container-query` class. Narrow it with the Page width slider to move the media above the header. The body remains the scroll area and the footer stays reachable.

```svelte
<Container
  data-testid="foundations-container-fitted"
  mediaPosition="side"
  mediaWidth="6rem"
  fitHeight
  contentPadding="none"
>
  {#snippet media()}<img
      class="cover"
      src={picture}
      alt={copy('sitePicture', 'Harbour weather station')}
    />{/snippet}
  {#snippet header()}<Header level={5}>
      {copy('rackActivity', 'Rack activity')}
    </Header>{/snippet}
```

The `cover` class gives the image `display: block`, full inline and block size and `object-fit: cover`.

A fitted Harbour preview uses the same side layout with optional header and footer snippets. The parent sets the preview height, and `preview-picture` gives the image a taller block size so it reaches the clipping edge.

```svelte
<Container
  data-testid="foundations-container-preview"
  mediaPosition="side"
  mediaWidth="6rem"
  fitHeight
  header={showPreviewHeader ? previewHeader : undefined}
  footer={showPreviewFooter ? previewFooter : undefined}
  headerPadding={flushHeader ? 'none' : 'normal'}
  footerPadding={flushFooter ? 'none' : 'normal'}
>
  {#snippet media()}<img
      class="cover preview-picture"
      src={picture}
      alt={copy('sitePicture', 'Harbour weather station')}
    />{/snippet}
</Container>
```

On the stylesheet path, the regions are plain elements:

```svelte
<div class="hielo-container__footer">
  <Button>{copy('saveSettings', 'Save settings')}</Button>
</div>
```

The complete example is `project/apps/playground/src/primitives/LayoutFoundationsExample.svelte`.

## Without Svelte

Link `theme.css` and `layout.css` as [SpaceBetween](space_between.md#without-svelte) describes, then write the regions you need inside `hielo-container`, in order:

| Class | Element |
|---|---|
| `hielo-container` | The padded group. |
| `hielo-container-query` | An optional wrapper. Its direct side-media containers stack below 32rem. |
| `hielo-container--fit-height` | Fill the parent height. Add `tabindex="0"` to the content region for keyboard scrolling. |
| `hielo-container--media-side` | Place the media region beside the others. On this path the column is 33% wide and the rows suit a header, content and footer; another width or set of regions needs the component. |
| `hielo-container__media` | The optional media region. |
| `hielo-container__header` | The optional header region. |
| `hielo-container__body` | The content region. |
| `hielo-container__footer` | The optional footer region. |
| `hielo-container__region--flush` | Add to a header, body or footer to remove its inset to the container edge. |

```html
<div class="hielo-container">
  <div class="hielo-container__header">…</div>
  <div class="hielo-container__body">…</div>
  <div class="hielo-container__footer">…</div>
</div>
```

## Accessibility

- Every region is a neutral `div`, so a container adds no landmark. When a group deserves one, wrap it in the application's own labelled section: `<section aria-labelledby="general-title">`, with `headingId="general-title"` on its Header.
- The regions follow source order, so reading and focus order match what is shown.
