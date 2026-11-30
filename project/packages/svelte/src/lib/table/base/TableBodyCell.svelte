<!--
  A body cell (`<td>`), `gridcell` in a grid. A data cell names its `column`; a structural cell
  (selection, actions, a state view) names its `kind`. Both identify the cell to the grid
  keyboard model.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import { tableContext } from './contracts.js';
  import type { StickyPlace } from './contracts.js';

  let {
    column,
    columnIndex,
    kind,
    align = 'start',
    padding = 'normal',
    colspan,
    rowspan,
    headers,
    sticky,
    class: className,
    children,
  }: {
    align?: 'start' | 'end' | undefined;
    /** Use 'none' when the cell's content supplies its own padding. */
    padding?: 'normal' | 'none' | undefined;
    /** One-based position of the first column covered, in a partial native table. */
    columnIndex?: number | undefined;
    colspan?: number | undefined;
    /** The number of rows covered within this cell's native body group. */
    rowspan?: number | undefined;
    /** Space-separated IDs of associated header cells in this table. */
    headers?: string | undefined;
    /** Stays in place while the table scrolls sideways. */
    sticky?: StickyPlace | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
  } & (
    | {
        /** The id of the data column the cell belongs to. */
        column?: string | undefined;
        kind?: undefined;
      }
    | {
        /** A structural cell that belongs to no data column, such as `select`, `actions` or `state`. */
        kind: string;
        column?: undefined;
      }
  ) = $props();

  const table = tableContext();
</script>

<td
  {colspan}
  {rowspan}
  {headers}
  class:hielo-sticky={sticky !== undefined}
  data-sticky={sticky?.side}
  class:hielo-sticky--edge-start={sticky?.edge === true && sticky.side === 'start'}
  class:hielo-sticky--edge-end={sticky?.edge === true && sticky.side === 'end'}
  style:padding-inline={padding === 'none' ? '0' : undefined}
  style:inset-inline-start={sticky?.side === 'start' ? `${sticky.offset}px` : undefined}
  style:inset-inline-end={sticky?.side === 'end' ? `${sticky.offset}px` : undefined}
  role={table.grid ? 'gridcell' : undefined}
  aria-colindex={table.grid ? undefined : columnIndex}
  data-column-key={column}
  data-column-kind={kind}
  class={[
    kind === undefined && 'hielo-table__cell',
    align === 'end' && 'hielo-table__cell--end',
    className,
  ]}
>
  {@render children?.()}
</td>

<style>
  td {
    height: var(--hielo-row-height);
    padding: 0 var(--hielo-space-3);
    border-bottom: 1px solid var(--hielo-color-border);
    text-align: start;
    vertical-align: middle;
    overflow-wrap: break-word;
  }

  .hielo-table__cell--end {
    text-align: end;
  }

  td[role='gridcell']:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: calc(-1 * var(--hielo-focus-ring-width));
  }
</style>
