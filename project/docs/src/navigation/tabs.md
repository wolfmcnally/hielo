# Tabs

Panels of content shown one at a time, chosen from a tab list.

<!-- hielo:component Tabs -->

<!-- hielo:graph begin one-hop Tabs -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Tabs">
<div class="cg-viewport" aria-label="Tabs: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 122" width="736" height="122" role="group" aria-label="Tabs: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Tabs-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Tabs" data-users="" data-uses="" role="img" aria-label="This component: Tabs, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">Tabs</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 122" width="272" height="122" role="group" aria-label="Tabs: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Tabs-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Tabs" data-users="" data-uses="" role="img" aria-label="This component: Tabs, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Tabs</tspan></text></g></g></svg>
</div>
<figcaption>Tabs, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: none.
<!-- hielo:graph end -->

Live example: the playground page `#/details` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Tabs, type TabItem } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `tabs` | `readonly TabItem[]` | Each tab's `id`, `label`, `content` snippet and optional `disabled`. |
| `activeTabId` | `string` | The shown tab; bindable. The first enabled tab when unset or not an enabled tab. |
| `keyboardActivationMode` | `'automatic'\|'manual'` | Automatic by default. Manual keeps selection unchanged until activation. |
| `ariaLabel` | `string` | The tab list's name. |
| `actions` | `Snippet` | Controls shown at the end of the tab list's row, outside the tab list. |
| `panelPadding` | `'normal'\|'none'` | Block-start and block-end padding on every panel. Defaults to `'normal'`, which uses `--hielo-space-3`. |
| `fitHeight` | `boolean` | Fills a bounded host and makes the active panel scroll within the remaining space. Defaults to `false`. |
| `class` | `string` | A class added to the root. |

Use `panelPadding="none"` when the panel content provides its own vertical spacing.

Use `fitHeight` when the host gives Tabs a definite block size, such as `block-size: 16rem`. Leave room for the full header, including wrapped tabs and actions, and enough space to use the panel below it. The header stays in place while panel content scrolls. Omit `fitHeight` where the host cannot supply that space so the panel can grow in normal document flow.

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<Tabs
  ariaLabel={copy('station', 'Station')}
  panelPadding="none"
```

```svelte
{#snippet actions()}<Button>{copy('refresh', 'Refresh')}</Button>{/snippet}
```

The complete example is `project/apps/playground/src/details/DetailsExample.svelte`.

## Tabs in a container or a stack

To give the tab strip and its panel a single inset, put the whole `Tabs` in the body of a [Container](../foundations/container.md). The strip comes first and the active panel follows. Keep them together so the tab list and its panels share the same component instance. Container can still supply a separate heading above them.

To stack a tabbed group next to another group, put sibling containers inside a shared surface. The application supplies the outline and the separator between containers. The playground shows these two placements together below the retention rules.

```svelte
<div class="station-stack" data-testid="station-stack">
  <Container>
    {#snippet header()}<Header level={2}>
        {copy('stationDetails', 'Station details')}
      </Header>{/snippet}
    <div>{selected.name}</div>
  </Container>
  <Container style="border-block-start: 1px solid var(--hielo-color-border)">
    <Tabs
      ariaLabel={copy('station', 'Station')}
      keyboardActivationMode="manual"
      tabs={[
        { id: 'overview', label: copy('overview', 'Overview'), content: stackOverview },
        { id: 'metrics', label: copy('metrics', 'Metrics'), content: events, disabled: true },
        { id: 'readings', label: copy('readings', 'Readings'), content: events },
      ]}
    />
  </Container>
</div>
```

The complete example is `project/apps/playground/src/details/DetailsExample.svelte`.

The `station-stack` class supplies the shared border and surface with theme tokens. For separate surfaces with a gap between them, place the containers in [SpaceBetween](../foundations/space_between.md).

If the surrounding layout needs the strip in a separately rendered header region and the active panel in a body region, Tabs has no API for moving those parts into separate slots. For a bounded region where the strip must stay visible during scroll, give Tabs a definite block size and use its `fitHeight` prop so the active panel owns scrolling.

## Keyboard

| Key | Action |
|---|---|
| Tab | Enters the tab list on the shown tab, then moves to any focusable actions and then to the shown panel. |
| Left Arrow, Right Arrow | Moves focus visually left or right to the next enabled tab, wrapping at the ends. The arrows follow the inherited text direction. Automatic mode also shows that tab. |
| Home, End | Moves focus to the first or last enabled tab in list order. Automatic mode also shows that tab. |
| Enter, Space | Activates the focused tab in manual mode. |

With `fitHeight`, focus the shown panel to scroll overflowing content with the browser's native scroll keys.

## Accessibility

- In automatic mode, focusing a tab shows its panel. In manual mode, focus can move independently of the shown tab. When focus leaves the list, the shown tab becomes the tab stop again.
- Every tab controls its own panel, and every panel is named by its tab; only the shown panel is visible and renders its content.
- Actions are outside the tab list: the arrow keys never reach them, and they keep their own names and roles. When the tabs and the actions no longer fit side by side, the actions wrap beneath the tabs, still at the row's end, and the tabs can wrap within their own row.
- A disabled tab carries `aria-disabled`, is skipped by the arrow keys and cannot be shown; clicking it moves neither focus nor the tab stop. When every tab is disabled, none is shown and the first remains the tab stop.
- Tab labels are control text and cannot be highlighted for copying; the panel content and the text around the tabs can.
