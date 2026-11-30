<!--
  One element with spacing and text styles from the tokens. It renders only non-landmark,
  non-interactive elements, so it never adds a landmark; an explicit role is the caller's own.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  import type { BoxOptions } from './classes.js';

  const ELEMENTS = ['div', 'span', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const;
  export type BoxElement = (typeof ELEMENTS)[number];

  export type BoxProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'class' | 'color'> &
    BoxOptions & {
      as?: BoxElement | undefined;
      class?: string | undefined;
      children?: Snippet | undefined;
    };
</script>

<script lang="ts">
  import './layout.css';

  import { boxClass } from './classes.js';

  let {
    as = 'div',
    padding,
    margin,
    fontSize,
    fontWeight,
    color,
    textAlign,
    display,
    float,
    class: className,
    children,
    ...rest
  }: BoxProps = $props();

  // A JavaScript caller can pass anything; a landmark or control would change the page's
  // structure, so refuse it rather than render something else.
  function element(name: string): BoxElement {
    if (!(ELEMENTS as readonly string[]).includes(name)) {
      throw new Error(`Box cannot render <${name}>; use one of ${ELEMENTS.join(', ')}`);
    }
    return name as BoxElement;
  }
  const classes = $derived(
    [
      boxClass({ padding, margin, fontSize, fontWeight, color, textAlign, display, float }),
      className,
    ]
      .filter(Boolean)
      .join(' '),
  );
</script>

<svelte:element this={element(as)} {...rest} class={classes}>{@render children?.()}</svelte:element>
