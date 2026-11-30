# TableHeaderCell

<!-- hielo:component TableHeaderCell -->

<!-- hielo:graph begin one-hop TableHeaderCell -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="TableHeaderCell">
<div class="cg-viewport" aria-label="TableHeaderCell: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 212" width="736" height="212" role="group" aria-label="TableHeaderCell: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-TableHeaderCell-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="223">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="ResourceTable" data-to="TableHeaderCell" d="M417.6,70 L318.4,118" marker-end="url(#cg-arrow-one-hop-TableHeaderCell-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ResourceTable" data-users="" data-uses="Button CollectionEmptyState ColumnResizer Dialog EditableCell ErrorState ExpandToggle Icon LiveRegion Menu MoveDialog Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TableBody TableBodyCell TableHead TableHeaderCell TablePreferences TableRoot TableRow TextFilter" href="overview.md" aria-label="ResourceTable, public component, implemented"><rect class="cg-box" x="376" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="388" cy="39" r="4"/><text class="cg-name" x="461" y="57"><tspan x="461">ResourceTable</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="TableHeaderCell" data-users="ResourceTable" data-uses="" role="img" aria-label="This component: TableHeaderCell, public component, implemented"><rect class="cg-box" x="190" y="118" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="202" cy="129" r="4"/><text class="cg-name" x="275" y="147"><tspan x="275">TableHeaderCell</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 292" width="272" height="292" role="group" aria-label="TableHeaderCell: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-TableHeaderCell-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="303">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="ResourceTable" data-to="TableHeaderCell" d="M155.9,110 L116.1,158" marker-end="url(#cg-arrow-one-hop-TableHeaderCell-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ResourceTable" data-users="" data-uses="Button CollectionEmptyState ColumnResizer Dialog EditableCell ErrorState ExpandToggle Icon LiveRegion Menu MoveDialog Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TableBody TableBodyCell TableHead TableHeaderCell TablePreferences TableRoot TableRow TextFilter" href="overview.md" aria-label="ResourceTable, public component, implemented"><rect class="cg-box" x="144" y="28" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="156" cy="39" r="4"/><text class="cg-name" x="190" y="57"><tspan x="190">Resource</tspan><tspan x="190" dy="20">Table</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="TableHeaderCell" data-users="ResourceTable" data-uses="" role="img" aria-label="This component: TableHeaderCell, public component, implemented"><rect class="cg-box" x="36" y="158" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="48" cy="169" r="4"/><text class="cg-name" x="82" y="187"><tspan x="82">Table</tspan><tspan x="82" dy="20">Header</tspan><tspan x="82" dy="20">Cell</tspan></text></g></g></svg>
</div>
<figcaption>TableHeaderCell, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [ResourceTable](overview.md).
- Uses: none.
<!-- hielo:graph end -->

A header cell (`<th>`): `scope="col"` in the head (`scope="colgroup"` with `group`), `scope="row"` in the body, and `columnheader` or `rowheader` in grid mode. A row header names its row, so give each body row one.



| Prop | Type | Meaning |
|---|---|---|
| `column` | `string` | The data column the cell belongs to (`data-column-key`). |
| `kind` | `string` | Instead of `column`: a structural cell that belongs to no data column, such as `select` or `actions` (`data-column-kind`). |
| `sort` | `'ascending' \| 'descending'` | `aria-sort`, on the primary sorted column's header only. |
| `align` | `'start' \| 'end'` | End alignment, for numbers. |
| `padding` | `'normal' \| 'none'` | Defaults to `'normal'`. Use `'none'` when the cell content supplies its own spacing. |
| `sticky` | `StickyPlace` | Stays in place while the region scrolls sideways: `{ side: 'start' \| 'end', offset, edge? }`, `offset` in pixels from that side, `edge` on the innermost sticky cell of a side to draw its separator. |
| `columnIndex` | `number` | `aria-colindex` on a column or row header in a partial native table. Count from 1 and use the first column covered by a span. |
| `colspan` | `number` | The columns the cell spans, for a group header. |
| `rowspan` | `number` | The rows the cell spans within a complete `TableHead`. Zero spans to the end of the head. |
| `id` | `string` | A document-unique ID that lets other cells reference this header. |
| `headers` | `string` | Space-separated IDs of associated header cells in the same table. |
| `group` | `boolean` | A header over the columns it spans, in a row of group headers above the column headers. |
| `ariaLabel` | `string` | An accessible name for the header cell. Its content provides the default name. |
| `ariaLabelledby` | `string` | Space-separated IDs of elements that name the cell. Takes precedence over `ariaLabel`. |
| `describedBy` | `string` | Space-separated IDs of elements that describe the cell. |
| `class` | `string` | Classes the application adds. |

For one level of grouping, put a row of group headers above the column headers. Span each group's columns and give it its own `<colgroup>` so the group header's `scope="colgroup"` relates it to those columns. Use an empty structural cell above a column outside a group. Count both head rows in `rowCount` and each body row's `rowIndex`. A sticky offset is the sum of the widths of the sticky cells before it on its side; `ResourceTable` measures each leaf by its identity across the entire table head.

For a mixed-depth head, use `rowspan` on a column header that begins above the last head row. `ResourceTable` does this for columns whose group path ends above the deepest level. Selection and actions headers span the entire mixed-depth head. Omit cells under its covered columns. Grid navigation keeps the preferred column through spanning headers and skips rows covered by the currently focused cell. This requires a complete head. Virtual body row spans are outside the keyboard model.

For a native table with several header levels, give the headers unique IDs and list all applicable group, column and row header IDs on each cell with `headers`. For example, if an amount belongs to the Usage group, its EU subgroup, the Amount column and the Q1 report row, give the corresponding header cells IDs and write `<TableBodyCell headers="usage eu amount q1">42</TableBodyCell>`.

See [Table Primitives](composition.md) for the shared examples and guidance.
