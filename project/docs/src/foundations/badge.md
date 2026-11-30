# Badge

A short inline label, such as a count or a state, in a tone.

<!-- hielo:component Badge -->

<!-- hielo:graph begin one-hop Badge -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Badge">
<div class="cg-viewport" aria-label="Badge: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 122" width="736" height="122" role="group" aria-label="Badge: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Badge-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Badge" data-users="" data-uses="" role="img" aria-label="This component: Badge, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">Badge</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 122" width="272" height="122" role="group" aria-label="Badge: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Badge-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Badge" data-users="" data-uses="" role="img" aria-label="This component: Badge, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Badge</tspan></text></g></g></svg>
</div>
<figcaption>Badge, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: none.
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/feedback` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Badge } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `tone` | `'neutral' \| 'info' \| 'success' \| 'warning' \| 'error'` | The semantic colour of the badge. Defaults to `'neutral'`. |
| `emphasis` | `'outline' \| 'solid'` | `'outline'` by default. `'solid'` uses the tone as the background, with contrasting text. |
| `children` | snippet | The text, which carries the meaning. |
| `class` | `string` | A class added to the badge. |
| `element` | `HTMLSpanElement` | Bindable root span for measurement or observation. |

Native span attributes, including `id`, `data-*`, ARIA attributes, and `style`, go on the root. Style application-specific categories through the root's `class`, `id` or `style`. Choose the foreground and background together, keep the category in visible text, and check at least 4.5:1 text contrast in each supported theme.

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<Badge id="feedback-draft-badge">{copy('draft', 'Draft')}</Badge>
<Badge tone="info">12</Badge>
<Badge tone="success">{copy('active', 'Active')}</Badge>
<Badge tone="warning">{copy('expiring', 'Expiring')}</Badge>
<Badge tone="error">{copy('failed', 'Failed')}</Badge>
```

Draft uses an application-owned violet fill with the current Hielo surface token as its text color. Using the surface token pairs white text with the darker light-theme fill and dark text with the lighter dark-theme fill. The authored pairs measure 8.73:1 in light and 9.21:1 in dark. The default neutral badge supplies the fallback when the browser lacks `light-dark()`. The example leaves forced colors to the browser, and the visible Draft label carries the category in every mode.

```css
@supports (background-color: light-dark(black, white)) {
  :global(#feedback-draft-badge) {
    --draft-badge-fill: light-dark(#63358a, #d9b5f5);
    color-scheme: var(--hielo-color-scheme);
    color: var(--hielo-color-surface);
    background-color: var(--draft-badge-fill);
    border-color: var(--draft-badge-fill);
  }
}
```

The complete example is `project/apps/playground/src/primitives/FeedbackExample.svelte`.

## Keyboard

None: a badge is not interactive.

## Accessibility

- A badge is plain text; its tone is decoration, so the text must say what the colour means.
- Each tone meets 4.5:1 contrast on surfaces in both themes.
