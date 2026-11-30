# Table Primitives

The building blocks `ResourceTable` is made of, for an application that composes its own table: `TableRoot`, `TableHead`, `TableBody`, `TableRow`, `TableHeaderCell` and `TableBodyCell`. This chapter explains how the six work together and links to each primitive’s reference.

Compose a table when `ResourceTable`'s toolbar, footer or feature set does not fit, for example a compact list with its own controls, a table inside another component or a layout the composite does not offer. The primitives render native table semantics, the shared table styling and density, and only the attributes their semantics need. They render state they are given: sorting, selection, actions, preferences and editing stay in the application's controller (see [Columns](columns.md) for a consumer-owned controller built from column definitions). `ResourceTable` is composed from the same primitives.

Live example: the playground page `#/table/custom`, beside the objects table at `#/table`; start the playground with `./bin/pnpm run dev`.

## Import

```ts
import {
  TableRoot,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableBodyCell,
  type TableRootProps,
} from '@wolfmcnally/hielo';
```

Each component's props are exported as a type of the same name with a `Props` suffix.

## Structure

A table is `TableRoot`, then `TableHead` and `TableBody`, each holding `TableRow`s, each holding cells, directly: `table > thead | tbody > tr > th | td`. Other elements may sit inside cells, and a `<colgroup>` may precede the head, but not between these levels; the grid keyboard model reads this structure.

## Author column widths

Set `fixedLayout` on `TableRoot` and put one native `<col>` per physical column in a `<colgroup>` before `TableHead`. Set a CSS width on each fixed column and leave at least one column unsized to take the remaining space. Header and body cells use the same column tracks, including under spanning headers. If all columns have widths, native table layout can distribute extra space among them.

To keep flexible columns usable in a narrow region, set a minimum width on the native table with a stylesheet scoped to your example's containing element. In the grid with spanning headers at `#/table/spanned-header`, the three fixed columns total 430px and the table has a 580px minimum, leaving at least 150px for Low. Above that minimum Low takes the extra space. The table scrolls inside the region below that minimum.

```svelte
    <colgroup><col style:width="130px" /></colgroup>
    <colgroup>
      <col style:width="140px" />
      <col />
      <col style:width="160px" />
    </colgroup>
```

The Account header and body cells use the same start offset of zero. If several columns stay pinned on one side, use the actual widths of the preceding pinned columns on that side to calculate each offset. The sticky header keeps the Account header above cells scrolling in either direction.

The complete example is `project/apps/playground/src/table/SpannedHeaderGrid.svelte`.

## TableRoot

See [TableRoot](table_root.md).

## TableHead and TableBody

`<thead>` and `<tbody>`. They exist for one contract: a `TableHeaderCell` in the head is a column header, and one in the body is a row header, without repeating it on every cell.

### TableHead

See [TableHead](table_head.md).

### TableBody

See [TableBody](table_body.md).

## TableRow

See [TableRow](table_row.md).

## TableHeaderCell

See [TableHeaderCell](table_header_cell.md).

## TableBodyCell

See [TableBodyCell](table_body_cell.md).

## Row positions

A table that shows part of a larger set, such as one page, states the set's size with `TableRoot`'s `rowCount` and each row's place in it with `TableRow`'s `rowIndex`, both counting head rows, in a native table or a grid. The example at the end of this chapter counts every matching object and offsets each row by the page's start. A table that shows all its rows needs neither.

## Column positions

When a native table shows only part of its columns, give `TableRoot` the whole set's `columnCount` (or `-1` if unknown). Give every rendered header and body cell its `columnIndex` in that set, with indices increasing across each row in table order. Count from 1, include structural columns such as selection, and give a spanning cell the index of the first column it covers. A complete native table can omit both props. Grid and treegrid navigation use the physical column count.

## Native table or grid

Without `grid`, the table is a native table: assistive technology reads it as a table, and the controls inside its cells are reached by ordinary Tab order.

With `grid`, it is an ARIA grid with the grid keyboard model of [Keyboard and Accessibility](keyboard.md): one tab stop; arrow keys, Home and End, Ctrl+Home and Ctrl+End, and Page Up and Page Down move between cells; Enter or F2 moves into a cell's controls, Tab and Shift+Tab cycle among them, and Escape returns to the cell; Tab from a cell leaves the grid. The grid remembers the active cell by its row's `key` or `kind` and its cell's `column` or `kind`, and restores it after re-rendering, for example when a sort moves its row, while focus stayed in the grid. Give every row an identity unique in the table and every cell one unique in its row; without them it falls back to the same position. Switching `grid` off restores every control's own tab order.

Choose by interaction, as `ResourceTable` does (ADR-006): a read-only table is a native table; a table whose cells are edited in place, or that is meant to be operated cell by cell from the keyboard, is a grid. Never give a table `role="grid"` without the grid keyboard model.

## Edge cases

- In grid mode, the controls the grid manages inside a cell are native focusable elements (links, buttons, inputs, selects, text areas, resize separators and editable content) and elements given a non-negative `tabindex` before the grid attaches. Other focusable content, such as a `<details>` summary, and a `tabindex` changed after attachment, are not managed; put such content in a button or set its `tabindex` before rendering.
- A table nested in a grid cell is not supported in grid mode: the outer grid treats the nested table's controls as its own cell's content. A nested native table in a native table is fine.
- The region's tab stop follows horizontal overflow as the region or table is resized; content that overflows without changing either size, such as a fixed-layout cell whose content grows, is not detected until the next resize.
- The hierarchical-resource-tree phase kept these three limits as they are. The treegrid and the tree render only native controls, so the first does not arise in their own markup. Hierarchy is rendered as sibling rows with levels in one table, never as nested tables, so the second does not arise either; nested tables in a row's details stay unsupported. Expanding and collapsing change the table's size, which the observer sees; deep indentation or a long unbroken name in a fixed-layout cell can still overflow undetected, as the third limit says.

- Cells render the state they are given: a sort header's `sort` and a row's `selected` should come from the same controller that sorts and selects, so the accessible state follows the visual state.
- A disabled control inside a grid cell is not focusable; the cell itself still is.
- Ids are generated per table, so several tables on one page do not collide, and server rendering produces deterministic markup.

## Example

A table composed over the application's own local controller, excerpted from the playground and checked against it by the test suite:

```svelte
<TableRoot label={t('custom-objects', 'Custom objects')} {...gridProps} multiselectable>
  <TableHead>
    <TableRow kind="header" rowIndex={1}>
      <TableHeaderCell kind="select" columnIndex={1}>
        <span class="custom-hidden">{t('selected', 'Selected')}</span>
      </TableHeaderCell>
      {#each columns as column (column.id)}
        <TableHeaderCell
          column={column.id}
          columnIndex={column.columnIndex}
          sort={directionOf(column.id)}
          align={column.align}
          sticky={column.id === 'name' ? nameSticky : undefined}
        >
          <button type="button" class="custom-sort" onclick={() => sortBy(column.id)}>
            {column.header}
          </button>
        </TableHeaderCell>
      {/each}
    </TableRow>
  </TableHead>
```

The page is a window of the whole set, so the root counts every matching object and the header row, and each row adds the page's start to its place on the page:

```svelte
  const paging = $derived(collection.query.page);
  const offset = $derived(
    paging?.kind === 'offset' ? ((collection.pageIndex ?? 1) - 1) * paging.size : 0,
  );
  const matching = $derived(collection.counts.matchingCount);
  // The native table shows four of seven logical columns, including selection.
  // The grid uses the physical count.
  const gridProps = $derived<Pick<TableRootProps, 'grid' | 'rowCount' | 'columnCount'>>({
    grid: mode === 'grid',
    rowCount: matching === undefined ? -1 : matching + 1,
    columnCount: mode === 'grid' ? columns.length + 1 : 7,
  });
```

Each body row is keyed by its resource, its selection state comes from the controller, every second row is shaded, and the object's name is the row header, which stays in view when the table scrolls sideways:

```svelte
      <TableRow
        key={row.record.id}
        rowIndex={offset + index + 2}
        {selected}
        shaded={index % 2 === 1}
      >
```

```svelte
            <TableHeaderCell
              column={column.id}
              columnIndex={column.columnIndex}
              sticky={nameSticky}
            >
              {row.record.value.name}
            </TableHeaderCell>
```

The complete example is `project/apps/playground/src/table/CustomObjects.svelte`.
