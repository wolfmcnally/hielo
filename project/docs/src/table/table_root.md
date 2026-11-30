# TableRoot

<!-- hielo:component TableRoot -->

<!-- hielo:graph begin one-hop TableRoot -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="TableRoot">
<div class="cg-viewport" aria-label="TableRoot: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 212" width="736" height="212" role="group" aria-label="TableRoot: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-TableRoot-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="223">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="ResourceTable" data-to="TableRoot" d="M417.6,70 L318.4,118" marker-end="url(#cg-arrow-one-hop-TableRoot-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ResourceTable" data-users="" data-uses="Button CollectionEmptyState ColumnResizer Dialog EditableCell ErrorState ExpandToggle Icon LiveRegion Menu MoveDialog Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TableBody TableBodyCell TableHead TableHeaderCell TablePreferences TableRoot TableRow TextFilter" href="overview.md" aria-label="ResourceTable, public component, implemented"><rect class="cg-box" x="376" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="388" cy="39" r="4"/><text class="cg-name" x="461" y="57"><tspan x="461">ResourceTable</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="TableRoot" data-users="ResourceTable" data-uses="" role="img" aria-label="This component: TableRoot, public component, implemented"><rect class="cg-box" x="190" y="118" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="202" cy="129" r="4"/><text class="cg-name" x="275" y="147"><tspan x="275">TableRoot</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 252" width="272" height="252" role="group" aria-label="TableRoot: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-TableRoot-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="263">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="ResourceTable" data-to="TableRoot" d="M159.6,90 L112.4,138" marker-end="url(#cg-arrow-one-hop-TableRoot-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ResourceTable" data-users="" data-uses="Button CollectionEmptyState ColumnResizer Dialog EditableCell ErrorState ExpandToggle Icon LiveRegion Menu MoveDialog Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TableBody TableBodyCell TableHead TableHeaderCell TablePreferences TableRoot TableRow TextFilter" href="overview.md" aria-label="ResourceTable, public component, implemented"><rect class="cg-box" x="144" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="156" cy="39" r="4"/><text class="cg-name" x="190" y="57"><tspan x="190">Resource</tspan><tspan x="190" dy="20">Table</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="TableRoot" data-users="ResourceTable" data-uses="" role="img" aria-label="This component: TableRoot, public component, implemented"><rect class="cg-box" x="36" y="138" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="48" cy="149" r="4"/><text class="cg-name" x="82" y="167"><tspan x="82">TableRoot</tspan></text></g></g></svg>
</div>
<figcaption>TableRoot, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [ResourceTable](overview.md).
- Uses: none.
<!-- hielo:graph end -->

The table's root: a scroll region labelled by the table's caption, with the `<table>` inside it. The region joins the tab order only while its content overflows horizontally, so keyboard users can scroll it (WCAG 2.1.1).



On a narrow screen a table scrolls sideways inside its region rather than squeezing its columns until words break. In automatic layout (no column widths), a body cell breaks a line only between words, or inside a word too long for a whole line on its own, so an ordinary cell is at least as wide as its longest word and the table grows past a narrow region; a hyphen is an ordinary place to wrap. Column headings do not wrap. The hierarchical table's name sits beside its disclosure and edit button in a box that may shrink, so a name longer than the space left wraps inside it rather than widening the column. With a column width set, or with virtualization, `ResourceTable` uses fixed layout: a column with a width keeps it, the table is kept at least as wide as the sum of every column's width or, where none is set, its minimum width, and the space left over is shared equally among the unsized columns, so none shrinks to a sliver, though an unsized column whose minimum is larger than the others' can get less than its minimum. A word longer than its fixed column breaks inside it. The file tree, one column, wraps long names anywhere.

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `label` | `string` | required | The table's accessible name: its caption (visually hidden) and the region's label. |
| `grid` | `boolean` | `false` | Render `role="grid"` with the grid keyboard model, below. |
| `treegrid` | `boolean` | `false` | Render `role="treegrid"` with the treegrid keyboard model (row and cell focus; see [Hierarchical Tables](hierarchy.md)); `grid` is then implied. Fixed when the root is created. |
| `onExpandChange` | `(key, expanded) => void` | none | A treegrid row asks to be expanded or collapsed by the arrow keys; `key` is the row's `key`. |
| `onRowSelect` | `(key, { range }) => void` | none | Space (or Shift+Space, `range`) on a treegrid row. |
| `rowCount` | `number` | none | `aria-rowcount`, in a native table or a grid: the rows in the whole set, head rows included, when the table shows only some of them; -1 when the total is unknown. Pair it with each row's [`rowIndex`](table_row.md). |
| `columnCount` | `number` | none | `aria-colcount`: the total columns in the whole set for a partial native table, including structural columns, or -1 when unknown. Pair it with each rendered cell’s `columnIndex`. In a grid or treegrid, supply the physical column count. |
| `multiselectable` | `boolean` | `false` | `aria-multiselectable`, in grid mode only. |
| `busy` | `boolean` | `false` | `aria-busy` while rows are being replaced. |
| `description` | `string` | none | Text that describes the table, such as its sort order; rendered visually hidden after the table and referenced by `aria-describedby`. |
| `describedBy` | `string` | none | Ids of the application's own elements that describe the table, added to `aria-describedby`. |
| `fixedLayout` | `boolean` | `false` | Use [authored column widths](composition.md#author-column-widths) with native fixed table layout. |
| `maxHeight` | CSS length | none | The region scrolls vertically beyond it. A value that could end its style declaration is ignored, as for [Header](../foundations/header.md)'s `stickyOffset`. |
| `stickyHeader` | `boolean` | `false` | The head rows stay at the top while the region scrolls; needs `maxHeight` to scroll. Sticky cells (below) are layered over scrolling ones in both directions. |
| `density` | `'comfortable' \| 'compact'` | inherited | The theme density for this table; otherwise the density of its surroundings. |
| `region` | `HTMLElement` | | Bindable: the scroll region element. |

The component exposes `focusTarget()`: where focus belongs when the element that had it is gone: the grid's active cell in grid mode, and the region when the root is not a grid or the grid has no active cell yet.

See [Table Primitives](composition.md) for the shared examples and guidance.
