# ResourceCount

The number of resources in a list, worded by the catalogue in effect: "1 resource", "1,204 resources", with the number formatted for the locale.

<!-- hielo:component ResourceCount -->

<!-- hielo:graph begin one-hop ResourceCount -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="ResourceCount">
<div class="cg-viewport" aria-label="ResourceCount: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 122" width="736" height="122" role="group" aria-label="ResourceCount: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ResourceCount-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ResourceCount" data-users="" data-uses="" role="img" aria-label="This component: ResourceCount, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">ResourceCount</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 142" width="272" height="142" role="group" aria-label="ResourceCount: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ResourceCount-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ResourceCount" data-users="" data-uses="" role="img" aria-label="This component: ResourceCount, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Resource</tspan><tspan x="136" dy="20">Count</tspan></text></g></g></svg>
</div>
<figcaption>ResourceCount, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: none.
<!-- hielo:graph end -->

## Import

```ts
import { ResourceCount } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `records` | `readonly ResourceRecord<unknown>[]` | The records to count. The text is the catalogue's `states.resources` for their number (see [Localization](localization.md)). |

## Accessibility

Plain text in a `<span>`. It announces nothing when the count changes; a change that should be spoken belongs in a [LiveRegion](live_region.md).
