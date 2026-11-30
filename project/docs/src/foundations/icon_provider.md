# IconProvider

<!-- hielo:component IconProvider -->

<!-- hielo:graph begin one-hop IconProvider -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="IconProvider">
<div class="cg-viewport" aria-label="IconProvider: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 122" width="736" height="122" role="group" aria-label="IconProvider: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-IconProvider-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="IconProvider" data-users="" data-uses="" role="img" aria-label="This component: IconProvider, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">IconProvider</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 142" width="272" height="142" role="group" aria-label="IconProvider: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-IconProvider-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="IconProvider" data-users="" data-uses="" role="img" aria-label="This component: IconProvider, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Icon</tspan><tspan x="136" dy="20">Provider</tspan></text></g></g></svg>
</div>
<figcaption>IconProvider, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: none.
<!-- hielo:graph end -->

Pass a map of case-sensitive names as `glyphs`. An [Icon](icon.md) drawn by name uses the closest enclosing provider that defines it, then searches farther out, then uses Hielo’s stock glyph. A name missing from all three renders nothing. The provider adds no wrapper element and leaves labels and controls in place. See the [Icon example](icon.md#example) for the glyph shape and built-in names.

## Choose how narrowly to override an icon

Wrap the smallest subtree that should share a drawing. In the **Scoped overrides** example, `backupGlyphs` supplies the drawing for the daily backup’s `success` icon. The nested `archiveGlyphs` changes that same name for the archive. Inside that scope, `pending` still comes from `backupGlyphs` and `warning` comes from Hielo. The export sits outside both providers and uses Hielo’s `success` glyph.

Use an existing icon snippet when you own the drawing for one control. The pin toggle supplies [ToggleButton’s](toggle_button.md) `icon` and `pressedIcon` snippets with explicit `Icon glyph` drawings. An explicit drawing bypasses the provider. The visible “Pin backup report” label names the button in both states, and the SVGs are decorative.

A provider affects every descendant named `Icon` using that name, including icons inside child components. Its keys identify glyphs, so two uses of the same name inside the same scope share the drawing. To vary one, put it in its own provider or use an icon snippet if the component exposes one. A provider can only replace named `Icon` drawings. For example, the loading [StatusIndicator](status_indicator.md) uses a [Spinner](spinner.md).
