# TableBodyCell

<!-- hielo:component TableBodyCell -->

<!-- hielo:graph begin one-hop TableBodyCell -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="TableBodyCell">
<div class="cg-viewport" aria-label="TableBodyCell: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 212" width="736" height="212" role="group" aria-label="TableBodyCell: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-TableBodyCell-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="223">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="ResourceTable" data-to="TableBodyCell" d="M417.6,70 L318.4,118" marker-end="url(#cg-arrow-one-hop-TableBodyCell-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ResourceTable" data-users="" data-uses="Button CollectionEmptyState ColumnResizer Dialog EditableCell ErrorState ExpandToggle Icon LiveRegion Menu MoveDialog Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TableBody TableBodyCell TableHead TableHeaderCell TablePreferences TableRoot TableRow TextFilter" href="overview.md" aria-label="ResourceTable, public component, implemented"><rect class="cg-box" x="376" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="388" cy="39" r="4"/><text class="cg-name" x="461" y="57"><tspan x="461">ResourceTable</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="TableBodyCell" data-users="ResourceTable" data-uses="" role="img" aria-label="This component: TableBodyCell, public component, implemented"><rect class="cg-box" x="190" y="118" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="202" cy="129" r="4"/><text class="cg-name" x="275" y="147"><tspan x="275">TableBodyCell</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 252" width="272" height="252" role="group" aria-label="TableBodyCell: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-TableBodyCell-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="263">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="ResourceTable" data-to="TableBodyCell" d="M159.6,90 L112.4,138" marker-end="url(#cg-arrow-one-hop-TableBodyCell-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ResourceTable" data-users="" data-uses="Button CollectionEmptyState ColumnResizer Dialog EditableCell ErrorState ExpandToggle Icon LiveRegion Menu MoveDialog Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TableBody TableBodyCell TableHead TableHeaderCell TablePreferences TableRoot TableRow TextFilter" href="overview.md" aria-label="ResourceTable, public component, implemented"><rect class="cg-box" x="144" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="156" cy="39" r="4"/><text class="cg-name" x="190" y="57"><tspan x="190">Resource</tspan><tspan x="190" dy="20">Table</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="TableBodyCell" data-users="ResourceTable" data-uses="" role="img" aria-label="This component: TableBodyCell, public component, implemented"><rect class="cg-box" x="36" y="138" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="48" cy="149" r="4"/><text class="cg-name" x="82" y="167"><tspan x="82">TableBody</tspan><tspan x="82" dy="20">Cell</tspan></text></g></g></svg>
</div>
<figcaption>TableBodyCell, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [ResourceTable](overview.md).
- Uses: none.
<!-- hielo:graph end -->

A body cell (`<td>`), `gridcell` in grid mode. It takes `column` or `kind`, `align`, `padding`, `sticky` and `class` as `TableHeaderCell` does, plus native `colspan` and `rowspan`. A row span stays within its `TableBody`. In a partial native table, `columnIndex` (`number`) sets `aria-colindex`. Count from 1 and use the first column covered by a span.



A data cell (one without a `kind`) carries the table's cell class; a structural cell does not, so a selection or actions column can be styled on its own. Alignment is independent of the identity: `align="end"` aligns any cell.

Use `headers` to name associated header cells by ID in the same table when the built-in scope is insufficient.

See [Table Primitives](composition.md) for the shared examples and guidance.
