<!--
  The root of a table: a labelled scroll region around a native `<table>` with its caption.
  The region joins the tab order only while its content overflows, so keyboard users can scroll
  it (WCAG 2.1.1). With `grid`, the table is `role="grid"` with the full grid keyboard model
  (ADR-006): one tab stop, arrow, Home, End and page navigation, and Enter or F2 into a cell's
  content. With `treegrid`, the table is `role="treegrid"` with the treegrid keyboard model
  (row and cell focus; arrows expand and collapse rows through `onExpandChange`). Rows and
  cells read whether the root is a grid from its context.
-->
<script lang="ts">
  import { untrack, type Snippet } from 'svelte';

  import { createGridNavigation } from './grid-navigation.js';
  import { createTreegridNavigation } from './treegrid-navigation.js';
  import { declarationValue } from '../../layout/css-value.js';
  import { rowModel, setTableContext } from './contracts.js';
  import '../../primitives/visually-hidden.css';

  let {
    label,
    grid = false,
    treegrid = false,
    onExpandChange,
    onRowSelect,
    rowCount,
    columnCount,
    multiselectable = false,
    busy = false,
    description,
    describedBy,
    fixedLayout = false,
    stickyHeader = false,
    stickyHeaderOffset,
    maxHeight,
    density,
    region = $bindable(),
    children,
  }: {
    /** The table's accessible name: its caption and the region's label. */
    label: string;
    /** Render `role="grid"` with the grid keyboard model. */
    grid?: boolean | undefined;
    /** Render `role="treegrid"` with the treegrid keyboard model; `grid` is then implied. */
    treegrid?: boolean | undefined;
    /** A treegrid row asks to be expanded or collapsed; `key` is the row's `key`. */
    onExpandChange?: ((key: string, expanded: boolean) => void) | undefined;
    /** Space on a treegrid row, with `range` for Shift+Space. */
    onRowSelect?: ((key: string, intent: { readonly range: boolean }) => void) | undefined;
    /**
     * `aria-rowcount`, in any mode: the rows in the whole set, head rows included, when the
     * shown rows are not all of them; -1 when unknown.
     */
    rowCount?: number | undefined;
    /**
     * `aria-colcount`: the whole set's column count for a partial native table (-1 when
     * unknown), or the existing physical column count for grid navigation.
     */
    columnCount?: number | undefined;
    /** `aria-multiselectable` in grid mode. */
    multiselectable?: boolean | undefined;
    /** The rows are being replaced: `aria-busy`. */
    busy?: boolean | undefined;
    /** Visually hidden text that describes the table, such as its sort order. */
    description?: string | undefined;
    /** Ids of further elements that describe the table. */
    describedBy?: string | undefined;
    /**
     * Use native fixed table layout with an authored `<colgroup>` before the head.
     * Set widths on fixed columns and leave flexible columns unsized to share the remaining width.
     */
    fixedLayout?: boolean | undefined;
    /** The head rows stay at the top while the region scrolls; needs `maxHeight` to scroll. */
    stickyHeader?: boolean | undefined;
    /** A CSS length from the top of the scroll region to the sticky head. Defaults to zero. */
    stickyHeaderOffset?: string | undefined;
    /** A CSS length; the region scrolls vertically beyond it. */
    maxHeight?: string | undefined;
    /** The theme density for this table. */
    density?: 'comfortable' | 'compact' | undefined;
    /** The scroll region element. */
    region?: HTMLElement | undefined;
    children: Snippet;
  } = $props();

  const id = $props.id();
  const isGrid = $derived(grid === true || treegrid === true);
  setTableContext({
    get grid() {
      return isGrid;
    },
    get treegrid() {
      return treegrid === true;
    },
  });

  // The model is fixed when the root is created, as a table's interaction mode is (ADR-006).
  // A virtualized `ResourceTable` provides its logical rows; a composition has none.
  const model = rowModel();
  const navigation = untrack(() => treegrid)
    ? createTreegridNavigation({
        pageRows: 10,
        onExpandChange: (key, expanded) => onExpandChange?.(key, expanded),
        onRowSelect: (key, intent) => onRowSelect?.(key, intent),
        model,
      })
    : createGridNavigation({ pageRows: 10, model });
  let table = $state<HTMLElement>();

  // Horizontal overflow makes the region focusable, so keyboard users can scroll it. It is
  // measured when observing starts as well as on every resize: WebKit may not deliver the
  // observer's first notification for a table already wider than its region.
  let overflowing = $state(false);
  $effect(() => {
    if (!region) {
      return;
    }
    const element = region;
    const measure = () => {
      overflowing = element.scrollWidth > element.clientWidth;
    };
    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(element);
    if (table) {
      observer.observe(table);
    }
    return () => observer.disconnect();
  });

  const describing = $derived(
    [description ? `${id}-description` : undefined, describedBy]
      .filter((part) => part !== undefined && part !== '')
      .join(' ') || undefined,
  );

  // The keys that scroll the focused region itself. The region scrolls them on its own rather
  // than leaving it to the browser: WebKit on macOS does not scroll a focused scrolling element
  // with the arrow keys, and Safari's plain Tab passes over the buttons inside it, so a keyboard
  // user could not reach columns out of view. A key is taken only when the region can move that
  // way; otherwise, and with a modifier, the browser keeps it (to scroll the page, for example).
  // Keys pressed on anything inside the region are its controls' or the grid's.
  const LINE = 40;
  function onRegionKeydown(event: KeyboardEvent) {
    const element = region;
    if (
      element === undefined ||
      event.target !== element ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    ) {
      return;
    }
    const page = Math.max(element.clientHeight - LINE, LINE);
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [-LINE, 0],
      ArrowRight: [LINE, 0],
      ArrowUp: [0, -LINE],
      ArrowDown: [0, LINE],
      PageUp: [0, -page],
      PageDown: [0, page],
      Home: [0, -element.scrollHeight],
      End: [0, element.scrollHeight],
    };
    const step = steps[event.key];
    if (step === undefined) {
      return;
    }
    const [left, top] = step;
    const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), Math.max(max, 0));
    const toLeft = clamp(element.scrollLeft + left, element.scrollWidth - element.clientWidth);
    const toTop = clamp(element.scrollTop + top, element.scrollHeight - element.clientHeight);
    if (toLeft !== element.scrollLeft || toTop !== element.scrollTop) {
      event.preventDefault();
      element.scrollTo({ left: toLeft, top: toTop });
    }
  }

  /** Where focus belongs when the element that had it is gone: the grid's active cell, or the region. */
  export function focusTarget(): HTMLElement | undefined {
    return (isGrid ? navigation.activeCell() : undefined) ?? region;
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
  bind:this={region}
  class="hielo-table__region"
  role="region"
  aria-labelledby="{id}-caption"
  tabindex={overflowing ? 0 : -1}
  onkeydown={onRegionKeydown}
  style:max-height={declarationValue(maxHeight)}
  data-hielo-density={density}
>
  <table
    bind:this={table}
    class="hielo-table__table"
    class:hielo-table__table--fixed={fixedLayout}
    class:hielo-table__table--sticky-head={stickyHeader}
    style:--_hielo-sticky-header-offset={declarationValue(stickyHeaderOffset)}
    role={treegrid ? 'treegrid' : grid ? 'grid' : undefined}
    aria-rowcount={rowCount}
    aria-multiselectable={isGrid && multiselectable ? 'true' : undefined}
    aria-colcount={columnCount}
    aria-busy={busy ? 'true' : undefined}
    aria-describedby={describing}
    {@attach isGrid ? (node: HTMLElement) => untrack(() => navigation.attach(node)) : undefined}
  >
    <caption id="{id}-caption" class="hielo-visually-hidden">{label}</caption>
    {@render children()}
  </table>
  {#if description}
    <span class="hielo-visually-hidden" id="{id}-description">{description}</span>
  {/if}
</div>

<style>
  .hielo-table__region {
    overflow: auto;
    border: 1px solid var(--hielo-color-border);
    border-radius: var(--hielo-radius-2);
    background: var(--hielo-color-surface);
    color: var(--hielo-color-text);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
  }

  .hielo-table__region:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }

  .hielo-table__table {
    --_hielo-sticky-header-offset: 0px;
    width: 100%;
    border-collapse: collapse;
  }

  .hielo-table__table--fixed {
    table-layout: fixed;
  }

  /* Sticky regions: the head rows at the top, and sticky cells (TableHeaderCell and
     TableBodyCell with \`sticky\`) at their inline offsets, above the scrolling cells. */
  .hielo-table__table--sticky-head {
    /* Reserve the inset at rest so the sticky head cannot cover the first row. */
    margin-top: var(--_hielo-sticky-header-offset);
  }

  .hielo-table__table--sticky-head :global(thead) {
    position: sticky;
    top: var(--_hielo-sticky-header-offset);
    z-index: 2;
  }

  .hielo-table__table :global(.hielo-sticky) {
    position: sticky;
    z-index: 1;
    background: var(--hielo-color-surface);
  }

  .hielo-table__table :global(thead .hielo-sticky) {
    z-index: 3;
    background: var(--hielo-color-surface-raised);
  }

  .hielo-table__table :global(.hielo-table__row--selected .hielo-sticky) {
    background: var(--hielo-color-surface-hover);
  }

  .hielo-table__table :global(.hielo-sticky--edge-start) {
    box-shadow: inset -1px 0 0 var(--hielo-color-border);
  }

  .hielo-table__table :global(.hielo-sticky--edge-end) {
    box-shadow: inset 1px 0 0 var(--hielo-color-border);
  }
</style>
