<!--
  A Grid that shows at most a given number of equal columns, two by default. Its children are its
  grid items; it reflows from its own width like Grid, and never shows more columns than asked.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  const COLUMNS = [1, 2, 3, 4] as const;
  export type ColumnCount = (typeof COLUMNS)[number];

  export type ColumnLayoutProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & {
    /** The most columns to show; fewer when the region is narrower. 2 by default. */
    columns?: ColumnCount | undefined;
    /** Desired CSS minimum per column. Defaults to the Grid column token. */
    minColumnWidth?: string | undefined;
    /** Remove spacing between items with 'none'. */
    gap?: 'normal' | 'none' | undefined;
    /** Draw a divider between adjacent items in each row. Off by default. */
    dividers?: boolean | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
  };
</script>

<script lang="ts">
  import './grid.css';
  import './column-layout.css';

  import Grid from './Grid.svelte';
  import { join } from './classes.js';
  import { declarationValue } from './css-value.js';

  let {
    columns = 2,
    minColumnWidth,
    gap = 'normal',
    dividers = false,
    class: className,
    style,
    children,
    ...rest
  }: ColumnLayoutProps = $props();

  let dividerCells = $state<{ row: number; column: number }[]>([]);

  function observeDividers(layout: HTMLDivElement) {
    if (
      CSS.supports('column-rule-visibility-items', 'between') &&
      CSS.supports('column-rule-break', 'intersection')
    ) {
      return;
    }

    // Use the resolved auto-fit tracks so the dividers follow the same minimum and gap as Grid.
    // Collapsed empty tracks resolve to 0px. The dividers themselves are out of flow.
    const items = () =>
      Array.from(layout.children).filter(
        (child) => !child.classList.contains('hielo-column-layout__divider'),
      );
    let previousColumns = 0;
    let previousItems = 0;
    const measure = () => {
      const activeColumns = getComputedStyle(layout)
        .gridTemplateColumns.split(/\s+/)
        .filter((track) => Number.parseFloat(track) > 0).length;
      const itemCount = items().filter((item) => {
        const { position } = getComputedStyle(item);
        return position !== 'absolute' && position !== 'fixed' && item.getClientRects().length > 0;
      }).length;
      if (activeColumns === previousColumns && itemCount === previousItems) {
        return;
      }

      previousColumns = activeColumns;
      previousItems = itemCount;
      const cells: { row: number; column: number }[] = [];
      if (activeColumns > 1) {
        for (let index = 0; index < itemCount; index++) {
          const column = (index % activeColumns) + 1;
          if (column > 1) {
            cells.push({ row: Math.floor(index / activeColumns) + 1, column });
          }
        }
      }
      dividerCells = cells;
    };

    const sizes = new ResizeObserver(measure);
    const observeItems = () => {
      sizes.disconnect();
      sizes.observe(layout);
      items().forEach((item) => sizes.observe(item));
      measure();
    };
    const children = new MutationObserver(observeItems);
    children.observe(layout, { childList: true });
    observeItems();
    return () => {
      children.disconnect();
      sizes.disconnect();
      dividerCells = [];
    };
  }

  // A JavaScript caller can pass anything; a count with no rule would silently show two.
  function count(value: number): ColumnCount {
    if (!(COLUMNS as readonly number[]).includes(value)) {
      throw new Error(
        `ColumnLayout cannot show ${value} columns; use one of ${COLUMNS.join(', ')}`,
      );
    }
    return value as ColumnCount;
  }
  const minWidth = $derived(declarationValue(minColumnWidth));
  const inlineStyle = $derived(
    minWidth === undefined
      ? style
      : [style, `--_hielo-column-layout-min: ${minWidth}`].filter(Boolean).join('; '),
  );

  const classes = $derived.by(() => {
    const n = count(columns);
    return join([
      'hielo-column-layout',
      n !== 2 && `hielo-column-layout--columns-${n}`,
      gap === 'none' && 'hielo-column-layout--no-gap',
      dividers && 'hielo-column-layout--dividers',
      className || undefined,
    ]);
  });
</script>

<Grid
  {...rest}
  class={classes}
  style={inlineStyle}
  {@attach dividers ? observeDividers : undefined}
>
  {@render children?.()}
  {#if dividers}
    {#each dividerCells as { row, column } (`${row}:${column}`)}
      <span
        class="hielo-column-layout__divider"
        aria-hidden="true"
        style:grid-row={`${row} / ${row + 1}`}
        style:grid-column={`${column} / ${column + 1}`}
      ></span>
    {/each}
  {/if}
</Grid>
