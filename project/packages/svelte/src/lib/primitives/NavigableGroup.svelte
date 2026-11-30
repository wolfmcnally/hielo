<!--
  An application's own toolbar: the WAI-ARIA toolbar pattern. Its enabled buttons and links are
  one tab stop, and arrow keys, Home and End move between them. With both axes enabled, arrows
  follow the rendered rows and columns, including in right-to-left layouts. Controls inside an
  overlay in the group (a menu's popup, a popover's panel) are not its items; the group itself may
  sit inside one. In a horizontal group laid out right to left, Left Arrow moves to the next
  control.
  Controls marked `hidden` or `inert` are not items either; one hidden only by a style is still
  an item. A control that uses the same arrow keys itself (a radio group in a horizontal toolbar, a
  menu button in a vertical one) competes with the group for them. It imports no control.
-->
<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { createRovingFocus, type ArrowTarget } from '../a11y/roving-focus.js';

  let {
    ariaLabel,
    orientation = 'horizontal',
    getItemKey,
    children,
    class: className,
  }: {
    ariaLabel: string;
    /** Which arrow keys move between the controls; fixed when the group is created. */
    orientation?: 'horizontal' | 'vertical' | 'both' | undefined;
    /** A unique, stable key for a control that may be recreated. Defaults to the control node. */
    getItemKey?: ((control: HTMLElement) => string | number | undefined) | undefined;
    children: Snippet;
    class?: string | undefined;
  } = $props();

  const getSpatialTarget: ArrowTarget = (key, items, index) => {
    const horizontal = key === 'ArrowLeft' || key === 'ArrowRight';
    const forward = key === 'ArrowRight' || key === 'ArrowDown';
    const [start, end] = horizontal ? (['left', 'right'] as const) : (['top', 'bottom'] as const);
    const [crossStart, crossEnd] = horizontal
      ? (['top', 'bottom'] as const)
      : (['left', 'right'] as const);
    const origin = items[index]!.getBoundingClientRect();
    const originCenter = (origin[start] + origin[end]) / 2;
    const originCrossCenter = (origin[crossStart] + origin[crossEnd]) / 2;
    let best: number | undefined;
    let bestDistance = Infinity;
    let bestCrossDistance = Infinity;

    // Match the current row or column, leaving gaps from native disabled controls in place.
    for (const [candidate, item] of items.entries()) {
      if (candidate === index) {
        continue;
      }
      const rect = item.getBoundingClientRect();
      if (
        rect.width === 0 ||
        rect.height === 0 ||
        rect[crossStart] >= origin[crossEnd] ||
        rect[crossEnd] <= origin[crossStart]
      ) {
        continue;
      }
      const center = (rect[start] + rect[end]) / 2;
      const distance = forward ? center - originCenter : originCenter - center;
      const crossDistance = Math.abs((rect[crossStart] + rect[crossEnd]) / 2 - originCrossCenter);
      const closerAcross = distance === bestDistance && crossDistance < bestCrossDistance;
      if (distance > 0 && (distance < bestDistance || closerAcross)) {
        best = candidate;
        bestDistance = distance;
        bestCrossDistance = crossDistance;
      }
    }
    return best;
  };

  // Unavailable controls marked aria-disabled stay items, so their reasons can be read. The
  // orientation is the one the group was created with.
  const initialOrientation = untrack(() => orientation);
  const roving = createRovingFocus({
    selector:
      ':is(button, a[href]):not(:disabled, [hidden], [inert], :scope :is([popover], [hidden], [inert]) *)',
    orientation: initialOrientation === 'both' ? 'horizontal' : initialOrientation,
    getArrowTarget: initialOrientation === 'both' ? getSpatialTarget : undefined,
    followTextDirection: true,
    getItemKey: (control) => untrack(() => getItemKey?.(control)) ?? control,
  });
</script>

<div
  {@attach roving.attach}
  class={['hielo-navigable-group', `hielo-navigable-group--${orientation}`, className]}
  role="toolbar"
  aria-label={ariaLabel}
  aria-orientation={orientation === 'both' ? undefined : orientation}
>
  {@render children()}
</div>

<style>
  .hielo-navigable-group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hielo-space-2);
  }

  .hielo-navigable-group--vertical {
    flex-direction: column;
    align-items: stretch;
  }
</style>
