<!--
  A native separator in the control border colour. The parent spaces the rule, and a vertical
  divider stretches across a row. A horizontal divider can center authored content. Set `aria-hidden="true"` for a decorative line.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  export type DividerProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'class'> & {
    children?: Snippet | undefined;
    orientation?: 'horizontal' | 'vertical' | undefined;
    class?: string | undefined;
  };
</script>

<script lang="ts">
  import './divider.css';

  import { join } from './classes.js';

  let { orientation = 'horizontal', children, class: className, ...rest }: DividerProps = $props();

  const classes = $derived(
    join(['hielo-divider', orientation === 'vertical' && 'hielo-divider--vertical', className]),
  );
</script>

{#if orientation === 'horizontal' && children}
  <div {...rest} class={[classes, 'hielo-divider--labelled']}>
    <span class="hielo-divider__label">{@render children()}</span>
  </div>
{:else}
  <hr
    {...rest}
    aria-orientation={orientation === 'vertical' ? 'vertical' : rest['aria-orientation']}
    class={classes}
  />
{/if}
