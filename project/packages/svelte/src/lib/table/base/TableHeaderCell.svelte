<!--
  A header cell (`<th>`): a column header in the table's head, a row header in its body. In a
  grid it is `columnheader` or `rowheader`. A data cell names its `column`; a structural cell
  (selection, actions) names its `kind`. Both identify the cell to the grid keyboard model.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import { tableContext, tableSection } from './contracts.js';
  import type { StickyPlace } from './contracts.js';

  let {
    column,
    columnIndex,
    kind,
    sort,
    align = 'start',
    padding = 'normal',
    sticky,
    colspan,
    rowspan,
    id,
    headers,
    group = false,
    ariaLabel,
    ariaLabelledby,
    describedBy,
    class: className,
    children,
  }: {
    /** The column's sort direction, on the primary sorted column's header only. */
    sort?: 'ascending' | 'descending' | undefined;
    align?: 'start' | 'end' | undefined;
    /** Use 'none' when the cell's content supplies its own padding. */
    padding?: 'normal' | 'none' | undefined;
    /** Stays in place while the table scrolls sideways. */
    sticky?: StickyPlace | undefined;
    /** One-based position of the first column covered, in a partial native table. */
    columnIndex?: number | undefined;
    colspan?: number | undefined;
    /** Rows this header covers within a complete TableHead. Zero spans to its end. */
    rowspan?: number | undefined;
    /** A document-unique ID other cells can reference through their headers. */
    id?: string | undefined;
    /** Space-separated IDs of associated header cells in this table. */
    headers?: string | undefined;
    /** A header for the columns it spans (`scope="colgroup"`), in a group header row. */
    group?: boolean | undefined;
    /** Overrides the accessible name from the header content. */
    ariaLabel?: string | undefined;
    /** Space-separated IDs of elements that name the cell. */
    ariaLabelledby?: string | undefined;
    /** Space-separated IDs of elements that describe the cell. */
    describedBy?: string | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
  } & (
    | {
        /** The id of the data column the cell belongs to. */
        column?: string | undefined;
        kind?: undefined;
      }
    | {
        /** A structural cell that belongs to no data column, such as `select` or `actions`. */
        kind: string;
        column?: undefined;
      }
  ) = $props();

  const table = tableContext();
  const section = tableSection();
  const base = section === 'head' ? 'hielo-table__header' : 'hielo-table__cell';
</script>

<th
  scope={section === 'head' ? (group ? 'colgroup' : 'col') : 'row'}
  {colspan}
  rowspan={section === 'head' ? rowspan : undefined}
  {id}
  {headers}
  class:hielo-sticky={sticky !== undefined}
  data-sticky={sticky?.side}
  class:hielo-sticky--edge-start={sticky?.edge === true && sticky.side === 'start'}
  class:hielo-sticky--edge-end={sticky?.edge === true && sticky.side === 'end'}
  style:padding-inline={padding === 'none' ? '0' : undefined}
  style:inset-inline-start={sticky?.side === 'start' ? `${sticky.offset}px` : undefined}
  style:inset-inline-end={sticky?.side === 'end' ? `${sticky.offset}px` : undefined}
  role={table.grid ? (section === 'head' ? 'columnheader' : 'rowheader') : undefined}
  aria-colindex={table.grid ? undefined : columnIndex}
  data-column-key={column}
  data-column-kind={kind}
  class={[kind === undefined && base, align === 'end' && `${base}--end`, className]}
  aria-label={ariaLabel}
  aria-labelledby={ariaLabelledby}
  aria-describedby={describedBy}
  aria-sort={section === 'head' ? sort : undefined}
>
  {@render children?.()}
</th>

<style>
  th {
    height: var(--hielo-row-height);
    padding: 0 var(--hielo-space-3);
    border-bottom: 1px solid var(--hielo-color-border);
    text-align: start;
    vertical-align: middle;
    overflow-wrap: break-word;
  }

  :global(tbody) > :global(tr) > th {
    font-weight: var(--hielo-font-weight-normal);
  }

  :global(thead) > :global(tr) > th {
    position: relative;
    background: var(--hielo-color-surface-raised);
    color: var(--hielo-color-text-secondary);
    font-weight: var(--hielo-font-weight-strong);
    white-space: nowrap;
  }

  .hielo-table__header--end,
  .hielo-table__cell--end {
    text-align: end;
  }

  th[role='columnheader']:focus-visible,
  th[role='rowheader']:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: calc(-1 * var(--hielo-focus-ring-width));
  }
</style>
