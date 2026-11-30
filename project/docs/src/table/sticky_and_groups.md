# Sticky Regions and Grouped Headers

A `ResourceTable` can keep its column headers in view while its rows scroll, keep leading and trailing columns in place while the table scrolls sideways, and put a header over a run of related columns. All three preserve the table's semantics and keyboard model.

Live example: the playground page `#/table` with **Sticky header and columns** checked.

## Sticky header and columns

| Prop | Effect |
|---|---|
| `stickyHeader` | The head rows stay at the top of the table's region while it scrolls |
| `stickyHeaderOffset` | Optional CSS length, such as `1.5rem`, that insets the sticky head from the top of its own scroll region. Defaults to zero. |
| `stickyColumns: { first, last }` | Default counts of columns to freeze at the start and end while the region scrolls sideways |
| `showStickyColumns` | Offers editable counts in [Preferences](preferences.md), where saved counts override the defaults |

Sticky headers and columns need a region that scrolls: give the table `maxHeight` (or `virtualization`, whose `height` is the region's) for a sticky header, and columns wider than the region, through their widths, for sticky columns. `first` counts the selection column and `last` counts the actions column when the table has them, so `{ first: 3, last: 1 }` on a selectable table with actions pins the selection column, the first two data columns and the actions column. The counts always leave at least one column to scroll; when they would not, `last` gives way first.

Each sticky column's offset comes from the measured widths of the header cells before it, and follows resizing, reordering and hiding. The innermost sticky column on each side draws a separator. The sticky cells are the same cells as before, with the same roles and order, so a screen reader reads the table exactly as it would without them.

Keyboard focus never lands under a sticky region: moving into a cell scrolls the region until the cell is clear of the sticky header and columns, and a virtualized table keeps a focused row below the header. Scrolled content does pass under the sticky regions, so a control part-way under one is partly covered until it is scrolled clear.

### Offset a sticky header

Pass `stickyHeaderOffset` with `stickyHeader` on either `ResourceTable` or the [TableRoot](composition.md#tableroot) primitive. On a virtualized resource table, the row window accounts for the inset and keeps newly focused rows below the sticky header. Leave enough height below the head for the body rows. The offset takes effect only when the header is sticky.

For a dynamic inset in a virtualized table, pass the changed length through the prop. A stylesheet-only change to an inherited CSS variable can move the sticky header without remeasuring the row window if the header and scroll region keep the same dimensions.

## Grouped column headers

Give a column a `group` and the table a `columnGroups` list of `{ id, header }`, and each run of adjacent columns in one group gets a header over it, in a row above the column headers:

- The group header is a `th` with `scope="colgroup"` spanning its columns, and each run is its own `colgroup`, so assistive technology relates every cell to both its column header and its group header.
- A group is always kept together. Whatever the saved preferences say, the table shows a group's columns side by side at the place of its first one, in their saved order, and the Preferences dialog keeps it so: a grouped column moves only among its own group's columns, and any other column moves past a whole group in one step. A move that would split a group is announced as "stays with its group" and changes nothing.
- In a grid or treegrid, the group row counts in `aria-rowcount`, so the body rows' `aria-rowindex` starts at 3. The arrow keys reach the group headers; a group header spans several columns, and moving down from it returns to the column you came up from.
- A column's `group` keeps it beside the other columns of that group in every column order; the header over them is shown when `columnGroups` lists the group. Grouped rows of data (rows gathered under a group heading) are not part of version 1.

## Example

The complete example is `project/apps/playground/src/table/TableShowcase.svelte`.

```ts
const columnGroups = $derived([
  { id: 'object', header: t('object', 'Object') },
  { id: 'storage', header: t('storage', 'Storage') },
]);
let lastAction = $state<string>();
```

```svelte
    stickyHeader={sticky}
    stickyHeaderOffset={insetHeader ? '1.5rem' : undefined}
    stickyColumns={sticky ? { first: 3, last: 1 } : undefined}
    maxHeight={sticky ? '24rem' : undefined}
```

### Nested column groups

In the [ResourceTable preview](overview.md), choose **Nested column headings**. Asset details spans Name and the nested Ownership group. Ownership spans Owner and Team. Region stands on its own.

Use `parent` on a `ColumnGroup` to place it under another group. A column still names its immediate group through `group`. Groups and leaves follow their first occurrence in the flat preference order, and a branch stays contiguous. Hiding its last visible column removes that branch from the header. An ungrouped column moves before or after a whole top-level branch.

All leaf headers stay in the final header row. Cells refer to their visible ancestor groups and leaf headers by ID, and data cells also refer to their row header. Multi-column group headers scroll across sticky boundaries while sticky leaf columns retain their offsets. Virtual row indexes include every rendered header row.
