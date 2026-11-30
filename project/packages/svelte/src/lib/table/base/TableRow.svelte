<!--
  A table row, with its position in the whole set when `rowIndex` is given. In a grid it is
  `role="row"`, and a selectable grid's rows carry `aria-selected`. `key` (a resource id) or
  `kind` (a row of the table's own: header, state) identifies the row, so a grid keeps the
  active cell across re-rendering. `shaded` gives a body row a shaded background for
  alternating row colours; selection takes precedence. In a treegrid the row also carries its
  level, position in its set, set size and, for a parent, whether it is expanded.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import { tableContext, tableSection } from './contracts.js';

  let {
    key,
    kind,
    rowIndex,
    selected,
    stale = false,
    shaded = false,
    level,
    positionInSet,
    setSize,
    expanded,
    ariaLabel,
    ariaLabelledby,
    describedBy,
    class: className,
    style,
    children,
  }: {
    /** The resource id the row shows. */
    key?: string | undefined;
    /** A row that shows no resource, such as `header` or `state`. */
    kind?: string | undefined;
    /** `aria-rowindex`, in any mode: the row's place in the whole set, the first head row being 1. */
    rowIndex?: number | undefined;
    /** Whether the row is selected; leave undefined when the table has no selection. */
    selected?: boolean | undefined;
    /** The row is from a superseded result and is shown dimmed. */
    stale?: boolean | undefined;
    /** Shades a body row, for alternating row colours; a selected row shows its selection instead. */
    shaded?: boolean | undefined;
    /** `aria-level` in a treegrid, from 1. */
    level?: number | undefined;
    /** `aria-posinset` in a treegrid. */
    positionInSet?: number | undefined;
    /** `aria-setsize` in a treegrid; -1 when unknown. */
    setSize?: number | undefined;
    /** `aria-expanded` in a treegrid; leave undefined for a row without children. */
    expanded?: boolean | undefined;
    /** Overrides the accessible name from the row contents. */
    ariaLabel?: string | undefined;
    /** Space-separated IDs of elements that name the row. */
    ariaLabelledby?: string | undefined;
    /** Space-separated IDs of elements that describe the row. */
    describedBy?: string | undefined;
    class?: string | undefined;
    style?: string | undefined;
    children: Snippet;
  } = $props();

  const table = tableContext();
  const body = tableSection() === 'body';
</script>

<tr
  data-row-key={key}
  data-row-kind={kind}
  role={table.grid ? 'row' : undefined}
  aria-rowindex={rowIndex}
  aria-selected={table.grid && selected !== undefined ? selected : undefined}
  aria-level={table.treegrid ? level : undefined}
  aria-posinset={table.treegrid ? positionInSet : undefined}
  aria-setsize={table.treegrid ? setSize : undefined}
  aria-expanded={table.treegrid && expanded !== undefined ? expanded : undefined}
  aria-label={ariaLabel}
  aria-labelledby={ariaLabelledby}
  aria-describedby={describedBy}
  data-stale={stale ? '' : undefined}
  data-shaded={body && shaded ? '' : undefined}
  class={className}
  {style}
  class:hielo-table__row--selected={selected === true}
>
  {@render children()}
</tr>

<style>
  tr[data-stale] {
    opacity: 0.55;
  }

  /* Selection outranks shading; a sticky cell, painted opaque by the table, follows the stripe. */
  tr[data-shaded]:not(.hielo-table__row--selected),
  tr[data-shaded]:not(.hielo-table__row--selected) > :global(.hielo-sticky) {
    background: var(--hielo-color-background);
  }

  /* A treegrid row takes focus itself. */
  tr:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: calc(-1 * var(--hielo-focus-ring-width));
  }

  .hielo-table__row--selected {
    background: var(--hielo-color-surface-hover);
  }
</style>
