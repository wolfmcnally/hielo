# Textarea

<!-- hielo:component Textarea -->

<!-- hielo:graph begin one-hop Textarea -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Textarea">
<div class="cg-viewport" aria-label="Textarea: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 122" width="736" height="122" role="group" aria-label="Textarea: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Textarea-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Textarea" data-users="" data-uses="" role="img" aria-label="This component: Textarea, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">Textarea</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 122" width="272" height="122" role="group" aria-label="Textarea: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Textarea-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Textarea" data-users="" data-uses="" role="img" aria-label="This component: Textarea, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Textarea</tspan></text></g></g></svg>
</div>
<figcaption>Textarea, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: none.
<!-- hielo:graph end -->

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `value` | `string` | `''` | Bindable. |
| `rows` | `number` | `3` | The visible rows. |
| `resize` | `'vertical'`, `'none'`, `'horizontal'` or `'both'` | `'vertical'` | Which way the user may drag the size. `'vertical'` drags the height of a full-width control; `'none'` keeps it at `rows`. `'horizontal'` drags the width and `'both'` the width and height: these two start at the native `cols` width (20 characters unless `cols` is set), not the full width of the field. A dragged size persists across mode changes and never exceeds the container. |
| `spellcheck` | `boolean`, `'true'` or `'false'` | none | The native attribute: `false` turns the browser's spell-check off, for text such as code, identifiers or JSON. Omitted, no attribute is rendered and the browser's own default (or an ancestor's `spellcheck`) applies. |
| any native textarea attribute | | | As for `Input`. |

See [Input and Textarea](text_entry.md) for the shared examples and guidance.
