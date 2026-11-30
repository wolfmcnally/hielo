<!--
  Equal columns of at least a minimum width, as many as fit the Grid's own width, so it reflows
  wherever it sits; or, with twelveColumns, twelve equal columns its items place themselves on
  with gridItemClass. Responsive spans also follow this Grid's own width. Its children are its
  grid items.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  import type { GridOptions } from './classes.js';

  export type GridProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> &
    GridOptions & {
      /** The narrowest a column may be, as a CSS length; `--hielo-grid-column-min` otherwise.
       *  No effect with `twelveColumns`. */
      minColumnWidth?: string | undefined;
      class?: string | undefined;
      children?: Snippet | undefined;
    };
</script>

<script lang="ts">
  import './layout.css';

  import { gridClass } from './classes.js';
  import { declarationValue } from './css-value.js';

  let {
    size,
    gap,
    twelveColumns,
    minColumnWidth,
    class: className,
    children,
    ...rest
  }: GridProps = $props();

  const classes = $derived(
    [gridClass({ size, gap, twelveColumns }), className].filter(Boolean).join(' '),
  );
</script>

<div {...rest} class={classes} style:--_hielo-grid-min={declarationValue(minColumnWidth)}>
  {@render children?.()}
</div>
