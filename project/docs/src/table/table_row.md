# TableRow

<!-- hielo:component TableRow -->

<!-- hielo:graph begin one-hop TableRow -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="TableRow">
<div class="cg-viewport" aria-label="TableRow: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 212" width="736" height="212" role="group" aria-label="TableRow: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-TableRow-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="223">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="ResourceTable" data-to="TableRow" d="M417.6,70 L318.4,118" marker-end="url(#cg-arrow-one-hop-TableRow-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ResourceTable" data-users="" data-uses="Button CollectionEmptyState ColumnResizer Dialog EditableCell ErrorState ExpandToggle Icon LiveRegion Menu MoveDialog Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TableBody TableBodyCell TableHead TableHeaderCell TablePreferences TableRoot TableRow TextFilter" href="overview.md" aria-label="ResourceTable, public component, implemented"><rect class="cg-box" x="376" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="388" cy="39" r="4"/><text class="cg-name" x="461" y="57"><tspan x="461">ResourceTable</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="TableRow" data-users="ResourceTable" data-uses="" role="img" aria-label="This component: TableRow, public component, implemented"><rect class="cg-box" x="190" y="118" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="202" cy="129" r="4"/><text class="cg-name" x="275" y="147"><tspan x="275">TableRow</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 252" width="272" height="252" role="group" aria-label="TableRow: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-TableRow-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="263">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="ResourceTable" data-to="TableRow" d="M159.6,90 L112.4,138" marker-end="url(#cg-arrow-one-hop-TableRow-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ResourceTable" data-users="" data-uses="Button CollectionEmptyState ColumnResizer Dialog EditableCell ErrorState ExpandToggle Icon LiveRegion Menu MoveDialog Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TableBody TableBodyCell TableHead TableHeaderCell TablePreferences TableRoot TableRow TextFilter" href="overview.md" aria-label="ResourceTable, public component, implemented"><rect class="cg-box" x="144" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="156" cy="39" r="4"/><text class="cg-name" x="190" y="57"><tspan x="190">Resource</tspan><tspan x="190" dy="20">Table</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="TableRow" data-users="ResourceTable" data-uses="" role="img" aria-label="This component: TableRow, public component, implemented"><rect class="cg-box" x="36" y="138" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="48" cy="149" r="4"/><text class="cg-name" x="82" y="167"><tspan x="82">TableRow</tspan></text></g></g></svg>
</div>
<figcaption>TableRow, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [ResourceTable](overview.md).
- Uses: none.
<!-- hielo:graph end -->

A row (`<tr>`); `role="row"` in grid mode.



| Prop | Type | Meaning |
|---|---|---|
| `key` | `string` | The resource id the row shows (`data-row-key`). |
| `kind` | `string` | A row of the table's own that shows no resource, such as `header` or `state` (`data-row-kind`). |
| `rowIndex` | `number` | `aria-rowindex`, in a native table or a grid: the row's position in the whole set, counting the first head row as 1. Leave it undefined when the table shows all its rows. |
| `selected` | `boolean` | The selected styling, and `aria-selected` in grid mode. Leave it undefined when the table has no selection. |
| `ariaLabel`, `ariaLabelledby` | `string` | Give the row an explicit accessible name, directly or from space-separated element IDs. Prefer a visible label when possible. |
| `describedBy` | `string` | Space-separated IDs of elements that describe the row. |
| `class`, `style` | `string` | Class names and CSS applied directly to the row. Use these for application-owned positioning and visual styles. |
| `stale` | `boolean` | The row is from a superseded result and is shown dimmed. |
| `shaded` | `boolean` | Shades a body row's background, for alternating row colours, in any table mode; ignored in the head. A selected row shows its selection instead, and a sticky cell in a shaded row keeps the shade. The shade is decorative: selection and its control remain the state signals, and forced colours may remove the shade. |
| `level`, `positionInSet`, `setSize` | `number` | `aria-level`, `aria-posinset` and `aria-setsize` in a treegrid (`setSize` -1 when unknown). |
| `expanded` | `boolean` | `aria-expanded` in a treegrid; leave it undefined for a row without children. The treegrid's arrow keys read these attributes. |

When a table shows a window of a larger set, such as one page of results, give every row, head rows included, its `rowIndex` in the whole set and give `TableRoot` the set's `rowCount`, so assistive technology reports each row's place in the set rather than in the page. This works the same in a native table and a grid. A table that shows all its rows needs neither: the browser counts them. `ResourceTable` states positions only in its grid and treegrid modes, where they count the rows it shows (the current page); a native `ResourceTable` states none.

Applications that position their own rows own the resulting layout and focus model. `rowIndex` retains the row number in the complete set even if surrounding rows are absent. [ResourceTable virtualization](virtualization.md) manages its own layout and keyboard navigation.

See [Table Primitives](composition.md) for the shared examples and guidance.
