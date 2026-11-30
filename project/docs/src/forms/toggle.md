# Toggle

<!-- hielo:component Toggle -->

<!-- hielo:graph begin one-hop Toggle -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Toggle">
<div class="cg-viewport" aria-label="Toggle: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 122" width="736" height="122" role="group" aria-label="Toggle: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Toggle-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Toggle" data-users="" data-uses="" role="img" aria-label="This component: Toggle, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">Toggle</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 122" width="272" height="122" role="group" aria-label="Toggle: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Toggle-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Toggle" data-users="" data-uses="" role="img" aria-label="This component: Toggle, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Toggle</tspan></text></g></g></svg>
</div>
<figcaption>Toggle, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: none.
<!-- hielo:graph end -->

A switch with on and off states: a native checkbox with the switch role. Checked, it submits its `value`; off, it submits nothing. The toggle button is a different control, in a later phase.

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `checked` | `boolean` | `false` | Bindable: on. |
| `name`, `value` | `string` | none, `'on'` | Form submission. |
| `disabled` | `boolean` | `false` | Natively disabled. |
| `onchange` | `(checked: boolean) => void` | none | Called once per change. |

See [RadioGroup, Toggle and ControlGroup](choice_controls.md) for the shared examples and guidance.
