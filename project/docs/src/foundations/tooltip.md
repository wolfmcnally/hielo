# Tooltip

A short, non-interactive description of a control, shown on hover and focus. It opens above the control by default and can be positioned against a separate element.

<!-- hielo:component Tooltip -->

<!-- hielo:graph begin one-hop Tooltip -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Tooltip">
<div class="cg-viewport" aria-label="Tooltip: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 212" width="736" height="212" role="group" aria-label="Tooltip: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Tooltip-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="223">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="ButtonGroup" data-to="Tooltip" d="M238.1,70 L337.3,118" marker-end="url(#cg-arrow-one-hop-Tooltip-wide)"/><path class="cg-edge" data-from="TruncatedText" data-to="Tooltip" d="M523.3,70 L424.1,118" marker-end="url(#cg-arrow-one-hop-Tooltip-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ButtonGroup" data-users="" data-uses="Button Icon Menu NavigableGroup ToggleButton Tooltip" href="button_group.md" aria-label="ButtonGroup, public component, implemented"><rect class="cg-box" x="109.7" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="121.7" cy="39" r="4"/><text class="cg-name" x="194.7" y="57"><tspan x="194.7">ButtonGroup</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="TruncatedText" data-users="" data-uses="Tooltip" href="truncated_text.md" aria-label="TruncatedText, public component, implemented"><rect class="cg-box" x="481.7" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="493.7" cy="39" r="4"/><text class="cg-name" x="566.7" y="57"><tspan x="566.7">TruncatedText</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Tooltip" data-users="ButtonGroup TruncatedText" data-uses="" role="img" aria-label="This component: Tooltip, public component, implemented"><rect class="cg-box" x="295.7" y="118" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="307.7" cy="129" r="4"/><text class="cg-name" x="380.7" y="147"><tspan x="380.7">Tooltip</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 285" width="272" height="285" role="group" aria-label="Tooltip: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Tooltip-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="295.9">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="ButtonGroup" data-to="Tooltip" d="M70.6,90 L92.9,170.9" marker-end="url(#cg-arrow-one-hop-Tooltip-narrow)"/><path class="cg-edge" data-from="TruncatedText" data-to="Tooltip" d="M179.1,122.9 L131.9,170.9" marker-end="url(#cg-arrow-one-hop-Tooltip-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ButtonGroup" data-users="" data-uses="Button Icon Menu NavigableGroup ToggleButton Tooltip" href="button_group.md" aria-label="ButtonGroup, public component, implemented"><rect class="cg-box" x="16" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="28" cy="39" r="4"/><text class="cg-name" x="62" y="57"><tspan x="62">Button</tspan><tspan x="62" dy="20">Group</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="TruncatedText" data-users="" data-uses="Tooltip" href="truncated_text.md" aria-label="TruncatedText, public component, implemented"><rect class="cg-box" x="163.5" y="60.9" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="175.5" cy="71.9" r="4"/><text class="cg-name" x="209.5" y="89.9"><tspan x="209.5">Truncated</tspan><tspan x="209.5" dy="20">Text</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Tooltip" data-users="ButtonGroup TruncatedText" data-uses="" role="img" aria-label="This component: Tooltip, public component, implemented"><rect class="cg-box" x="55.5" y="170.9" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="67.5" cy="181.9" r="4"/><text class="cg-name" x="101.5" y="199.9"><tspan x="101.5">Tooltip</tspan></text></g></g></svg>
</div>
<figcaption>Tooltip, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [ButtonGroup](button_group.md), [TruncatedText](truncated_text.md).
- Uses: none.
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/toolbars` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Tooltip, type TooltipTriggerProps } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `text` or `content` | `StringOrIString` or snippet | one required | The tooltip's text or a snippet for richer content such as a shortcut hint. |
| `children` | snippet of `TooltipTriggerProps` | required | The control. It spreads the argument (`aria-describedby`) onto its focusable element. |
| `disabled` | `boolean` | `false` | Keeps the tooltip from showing, for example while the text it repeats is fully visible. |
| `positioningAnchor` | `HTMLElement` | trigger wrapper | A mounted element in the same document with a layout box. Changing the reference repositions an open tooltip. If omitted or `undefined`, including before `bind:this` resolves, positioning uses the trigger wrapper. |
| `placement` | `'block-start'\|'block-end'\|'inline-start'\|'inline-end'` | above the positioning anchor or trigger wrapper | Preferred side relative to the positioning element's computed reading direction, as for [Popover](popover.md). The tooltip can change sides to stay in view. A change applies the next time it opens. |
| `onescape` | `() => void` | | Called each time Escape hides the shown tooltip, for example to clear a highlight drawn alongside it. It is not called when the tooltip is already hidden, however it closed. |
| `class` | `string` | | A class on the element that wraps the control. |

Pass an authored [`IString`](localization.md) from `@wolfmcnally/istring` to provide locale variants, or a plain string for text to display as supplied. Tooltip passes the nearest HieloLocale's full requested tag to IString, with `en-US` outside a provider. IString handles normalization and fallback. A locale change updates the accessible description of the same trigger.

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<ButtonGroup ariaLabel={copy('resourceActions', 'Resource actions')} {items} onItemClick={run} />
<NavigableGroup ariaLabel={copy('formatting', 'Formatting')}>
  <Tooltip text={copy('wrapHelp', 'Wrap long lines')}>
    {#snippet children(trigger)}
      <ToggleButton {...trigger} bind:pressed={wrap}>{copy('wrap', 'Wrap')}</ToggleButton>
    {/snippet}
  </Tooltip>
```

```svelte
<span lang={detailsLanguage}>
  <Tooltip
    text={detailsDescription}
    placement="inline-end"
    onescape={() => (outcome = 'dismissed')}
  >
    {#snippet children(trigger)}
      <Button {...trigger} lang="en-US" onclick={() => run('details')}>Details</Button>
    {/snippet}
  </Tooltip>
</span>
```

The **Details** button keeps its English name when the playground locale changes. The wrapper marks the language of the description supplied by `detailsDescription`. In the live manual's **Default** variant, **Refresh** follows the preview language. Use **Description locale** to request the German description, or keep the current locale to see how the two-language description falls back when it has no matching text.

In the separate-anchor example, `bind:this` assigns the `Resource preview` element to `preview`. Hover or focus **Preview help** to show its tooltip above the preview where space permits. Hovering the preview itself leaves the tooltip closed.

```svelte
<div
  style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--hielo-space-4); padding-block-start: var(--hielo-space-6)"
>
  <span bind:this={preview}>{copy('resourcePreview', 'Resource preview')}</span>
  <Tooltip
    text={copy('previewHelpDescription', 'Shows the resource before saving')}
    positioningAnchor={preview}
  >
    {#snippet children(trigger)}
      <Button {...trigger}>{copy('previewHelp', 'Preview help')}</Button>
    {/snippet}
  </Tooltip>
</div>
```

The complete example is `project/apps/playground/src/primitives/ToolbarExample.svelte`.

The toolbar also runs the comparison in `project/apps/playground/src/primitives/TooltipExample.svelte`. Focus **Next preview**, then press Enter to move the open tooltip from **Saved preview** to **Draft preview**. Press Enter again for **Overview**, which clears the anchor and moves the tooltip back to the trigger. After Escape dismisses the tooltip, changing the preview keeps it closed while focus stays on the button.

## Styling the surface

The comparison example in `TooltipExample.svelte` gives its tooltip an accent surface, matching text, more horizontal padding and a rounder corner using existing [theme tokens](theming.md). The example applies `--hielo-color-surface-raised`, `--hielo-color-text`, `--hielo-space-3` and `--hielo-radius-1` to `.controls > :global([role='tooltip'])` in its Svelte stylesheet. A wrapper around a standalone Tooltip lets the rule reach the popup while keeping the trigger's theme. The popover stays inside this wrapper in the DOM when it draws in the top layer.

Pair background and text colors for at least 4.5:1 contrast, and let the browser apply system colors in forced-colors mode. Use the theme tokens for presentation and let Tooltip own the surface's position, available size and scrolling.

The surface is arrowless. An arrow that points to the anchor would need to follow the resolved side and the final position after viewport clamping, including when the anchor changes while the tooltip is open.

## Keyboard

| Key | Action |
|---|---|
| Tab | Focusing the control shows its tooltip; leaving it hides the tooltip. |
| Escape | Hides the tooltip and calls `onescape`; focus stays on the control. Inside a popover's panel, with focus on the control, the first Escape closes only the tooltip and the next closes the panel; a tooltip shown only by the pointer lets Escape through, so one press closes both. |

## Accessibility

- The tooltip has the `tooltip` role and is the control's accessible description, through the `aria-describedby` the snippet argument carries. It is not part of the control's name, so an icon-only control still needs its own name.
- It shows while the control has focus or the pointer is on the control or on the tooltip itself, with a short grace to cross between them, and Escape dismisses it wherever focus is (WCAG 1.4.13).
- It never takes focus and holds nothing focusable: a tooltip whose text overflows the room left never becomes a tab stop, and a click on it leaves focus on the control. Put interactive content in a [Popover](popover.md).

## Edge cases

- Placement uses the rectangle of `positioningAnchor` when supplied and the trigger wrapper's rectangle otherwise. With no `placement`, the tooltip prefers to open above that rectangle and align with its physical left edge in either reading direction. An explicit placement follows the positioning element's computed direction. Block sides align at its inline-start edge and inline sides align at its top edge.
- Changing the anchor updates the geometry of the same open tooltip and keeps the placement preference sampled at opening. The original trigger keeps focus, hover activation and the accessible description.
- When space is tight, a block side can flip to its opposite side, and an inline side can flip to the other inline side or fall back to above or below. The tooltip fits the space available and can shift along its side to stay in view.
- A natively disabled control receives no focus and, in some browsers, no pointer events, so its tooltip may not show. To explain why a button is unavailable, use [Button](button.md)'s `disabledReason`.
- Wrapping a [Button](button.md) that has its own `disabledReason` shows two tooltips; give one of them the text.
