# Box

One element with spacing and text styles from Hielo's tokens. It renders only elements that are not landmarks or controls, so it never changes the page's structure.

<!-- hielo:component Box -->

<!-- hielo:graph begin one-hop Box -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Box">
<div class="cg-viewport" aria-label="Box: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 122" width="736" height="122" role="group" aria-label="Box: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Box-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Box" data-users="" data-uses="" role="img" aria-label="This component: Box, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">Box</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 122" width="272" height="122" role="group" aria-label="Box: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Box-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Box" data-users="" data-uses="" role="img" aria-label="This component: Box, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Box</tspan></text></g></g></svg>
</div>
<figcaption>Box, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: none.
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/layout` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Box, type BoxElement, type BoxProps, type Margin, type Padding } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `as` | `'div' \| 'span' \| 'p' \| 'h1'` … `'h6'` | The element; `div` by default. Any other element is refused with an error. |
| `padding` | a step, or `{ block?, inline? }` | Padding on the whole box, or per block and inline axis. |
| `margin` | a step, or `{ block?, inline?, inlineStart? }` | Margin as padding, plus the inline start alone. |
| `textAlign` | `start`, `center` or `end` | Align text within the box. Start and end follow the writing direction. Omit it to inherit the text alignment. |
| `display` | `'block' \| 'inline' \| 'inline-block' \| 'none'` | How the box takes part in layout. An inline block takes its padding into the line. `none` removes the box from layout and keeps its markup in the DOM. Omit `display` to keep the element's own display. Native `hidden` takes precedence. |
| `float` | `'start' \| 'end'` | Float the box to the inline start or end so surrounding inline content can wrap around it. Omission leaves float to the browser and caller CSS. |
| `fontSize` | `1 \| 2 \| 3` | `--hielo-font-size-1` to `--hielo-font-size-3`. |
| `fontWeight` | `'normal' \| 'strong'` | Apply the corresponding Hielo font-weight token. Omit it to preserve the element's natural or inherited weight. |
| `color` | `'secondary'` | Secondary text, `--hielo-color-text-secondary`. |
| `children` | snippet | The content. |

A step is `1` to `6`, the spacing steps `--hielo-space-1` to `--hielo-space-6`, which follow the nearest density. Box sets its margin to zero unless `margin` says otherwise, so a heading's browser margins never shift a layout. Where a side and its axis are both given, the side wins, and an axis wins over the whole box, whatever the order of the object's keys. Every other attribute goes on the element, including an explicit `role`, which is yours to choose.

Select **Show details** in the gallery to see how switching between `none` and the span's default display hides and reveals text in the line.

Select **Logical float** to see prose wrap alongside a floated Box in normal flow. In horizontal left-to-right text, `start` is the left edge and `end` is the right edge. In right-to-left text, those sides reverse.

## Typography

Choose `as` from the page's heading outline or the kind of text you are marking up. Apply `fontSize` and `fontWeight` independently for a heading, caption or label. For a weight or treatment specific to your application, set a class or native `style` on the Box. Available weights depend on the font your theme uses.

Use [TextContent](text_content.md) for a passage with headings, paragraphs, lists or inline emphasis. It styles its unclassed native descendants. A Box with its own typography can sit alongside that prose, and its heading level still comes from `as`.

## Example

Excerpts of the playground example, checked against it by the test suite. Secondary text inside a row:

```svelte
<Button>{copy('upload', 'Upload')}</Button>
<Button>{copy('download', 'Download')}</Button>
<Box as="span" color="secondary">{copy('twoReadings', 'Two readings')}</Box>
```

An inline block inside a paragraph, whose block padding takes room in the line:

```svelte
{copy('versioning', 'Versioning is')}
<Box as="span" display="inline-block" padding={{ block: 2, inline: 3 }} class="tag">
  {copy('on', 'on')}
</Box>
{copy('forStation', 'for this station.')}
```

A status label floats to the start of its container, beside the following text.

```svelte
<Box float="start" class="float-label">{copy('status', 'Status')}</Box>
```

On the stylesheet path:

```svelte
<p class="hielo-box hielo-box--padding-block-3 hielo-box--font-size-1">
  {copy('paddingText', 'A paragraph with block padding in the smallest font size.')}
</p>
```

The playground shows a Box heading at font-size step 3 and a lighter paragraph. The following TextContent passage has a native heading at the same level, sized by its prose rules.

```svelte
<Box as="h4" fontSize={3} fontWeight="strong">{copy('latest', 'Latest sync')}</Box>
<Box as="p" fontSize={2} style="font-weight: 350">
  {copy('upToDate', 'All files are up to date.')}
</Box>
<Box as="span" style="font-weight: 750">{copy('status', 'Status')}</Box>
<TextContent>
  <h4>{copy('lifecycle', 'Lifecycle')}</h4>
  <p>
    {copy('versioning', 'Versioning is')}
    <strong>{copy('on', 'on')}</strong>
    {copy('forStation', 'for this station.')}
  </p>
</TextContent>
```

The complete example is `project/apps/playground/src/primitives/LayoutExample.svelte`.

## Without Svelte

Link `theme.css` and `layout.css` as [SpaceBetween](space_between.md#without-svelte) describes, then write the classes:

| Class | Effect |
|---|---|
| `hielo-box` | Margin zero. |
| `hielo-box--padding-1` … `--padding-6` | Padding on every side. |
| `hielo-box--padding-block-1` … `-6`, `hielo-box--padding-inline-1` … `-6` | Padding on one axis. |
| `hielo-box--margin-1` … `--margin-6`, `hielo-box--margin-block-1` … `-6`, `hielo-box--margin-inline-1` … `-6` | Margin on every side or one axis. |
| `hielo-box--margin-inline-start-1` … `-6` | Margin at the inline start alone. |
| `hielo-box--text-align-start`, `hielo-box--text-align-center`, `hielo-box--text-align-end` | Logical text alignment. |
| `hielo-box--display-block`, `hielo-box--display-inline`, `hielo-box--display-inline-block`, `hielo-box--display-none` | Block, inline, inline-block or none. Native `hidden` takes precedence over these classes. |
| `hielo-box--float-start`, `hielo-box--float-end` | Float to the inline start or end. |
| `hielo-box--font-size-1` … `--font-size-3` | A font-size step. |
| `hielo-box--font-weight-normal`, `hielo-box--font-weight-strong` | Explicit normal or strong font weight. |
| `hielo-box--secondary` | Secondary text colour. |

## Accessibility

- Box never renders `section`, `nav`, `main`, `aside`, `header`, `footer`, `article`, `form` or a control, so it adds no landmark and no focus stop.
- Secondary text meets 4.5:1 contrast on every surface in both themes.
