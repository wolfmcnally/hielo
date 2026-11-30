# Divider

A native thematic break with a horizontal or vertical rule, one pixel in the control border colour, between distinct groups of content.

<!-- hielo:component Divider -->

<!-- hielo:graph begin one-hop Divider -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Divider">
<div class="cg-viewport" aria-label="Divider: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 122" width="736" height="122" role="group" aria-label="Divider: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Divider-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Divider" data-users="" data-uses="" role="img" aria-label="This component: Divider, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">Divider</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 122" width="272" height="122" role="group" aria-label="Divider: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Divider-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Divider" data-users="" data-uses="" role="img" aria-label="This component: Divider, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Divider</tspan></text></g></g></svg>
</div>
<figcaption>Divider, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: none.
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/layout-foundations` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Divider, type DividerProps } from '@wolfmcnally/hielo';
```

## Props

Use `orientation="horizontal"` (the default) for stacked sections and `orientation="vertical"` for side-by-side content. Divider forwards native attributes to its root element. A horizontal Divider with children uses a `div`; other dividers use an `hr`.

## Layout

The rule has no margin: the parent spaces it, for example with [SpaceBetween](space_between.md). A vertical rule stretches to the height of a flex row, including rows whose other items are centered.

A horizontal Divider can render a `children` snippet centered between two rule segments. Use it for a short section label. Vertical dividers render a rule without children.

## Example

Excerpts of the playground example, checked against it by the test suite. A break between the settings and a note about them:

```svelte
<Divider />
<p>{copy('revisions', 'Versioning keeps every revision of every object.')}</p>
```

A vertical rule separates the inline details in a centered row:

```svelte
<SpaceBetween direction="horizontal" align="center" data-testid="foundations-divider-row">
  <span>{copy('regionStatus', 'Region: {region}').replace('{region}', 'eu-north-1')}</span>
  <Divider orientation="vertical" />
  <span>{copy('readingStatus', 'Reading state: Raw')}</span>
</SpaceBetween>
```

On the stylesheet path:

```svelte
            <hr class="hielo-divider" />
```

The complete example is `project/apps/playground/src/primitives/LayoutFoundationsExample.svelte`.

## Without Svelte

Link `theme.css` and `layout.css` as [SpaceBetween](space_between.md#without-svelte) describes, then write `<hr class="hielo-divider">`. For a vertical rule, use `<hr class="hielo-divider hielo-divider--vertical" aria-orientation="vertical">` inside a flex row.

## Accessibility

- An unlabelled or vertical Divider is a native `hr` with separator semantics and no focus stop. A vertical rule announces its orientation. Authored content in a horizontal Divider is exposed once with its own semantics.
- For a purely decorative line, set `aria-hidden="true"` on it.
