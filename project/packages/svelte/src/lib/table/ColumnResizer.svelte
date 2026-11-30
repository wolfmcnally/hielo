<!--
  A column's resize handle: a focusable vertical separator whose value is the header's rendered
  width in pixels, kept current as layout changes. Drag it, or press Left and Right Arrow to
  change the width by 10 px; the width is committed when the pointer or key is released. A drag
  belongs to the pointer that started it; a cancelled drag or lost capture drops the preview.
-->
<script lang="ts">
  import { useHieloLocale } from '../locale/context.svelte.js';
  import { separatorDelta } from '../a11y/separator.js';
  import { clampToBounds } from './base/contracts.js';

  let {
    label,
    minWidth,
    maxWidth,
    onResize,
    onCancel,
  }: {
    label: string;
    minWidth: number;
    maxWidth: number;
    onResize: (width: number, commit: boolean) => void;
    onCancel: () => void;
  } = $props();

  const locale = useHieloLocale();
  const STEP = 10;
  let handle = $state<HTMLElement>();
  let measured = $state<number>();
  let drag: { pointer: number; x: number; width: number } | undefined;

  const current = $derived(Math.round(measured ?? minWidth));
  const clamp = (value: number) => clampToBounds(value, { minWidth, maxWidth });

  function header(): HTMLElement | undefined {
    return handle?.closest('th') ?? undefined;
  }

  function measure(): number {
    const cell = header();
    measured = cell === undefined ? undefined : cell.getBoundingClientRect().width;
    return measured ?? minWidth;
  }

  // The header's rendered width, as layout, the viewport or a preview changes it.
  $effect(() => {
    const cell = header();
    if (cell === undefined) {
      return;
    }
    measure();
    const observer = new ResizeObserver(() => measure());
    observer.observe(cell);
    return () => observer.disconnect();
  });

  function end(event: PointerEvent, commit: boolean) {
    if (drag?.pointer !== event.pointerId) {
      return;
    }
    const width = clamp(drag.width + event.clientX - drag.x);
    drag = undefined;
    if (commit) {
      onResize(width, true);
    } else {
      onCancel();
    }
  }
</script>

<!-- A focusable separator with a value is an interactive widget (WAI-ARIA window splitter). -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<span
  bind:this={handle}
  class="hielo-resizer"
  role="separator"
  tabindex="0"
  aria-orientation="vertical"
  aria-label={label}
  aria-valuenow={current}
  aria-valuemin={minWidth}
  aria-valuemax={maxWidth}
  aria-valuetext={locale.messages.table.width({ widthText: locale.format.number(current) })}
  onpointerdown={(event) => {
    if (drag !== undefined) {
      return;
    }
    event.preventDefault();
    handle?.setPointerCapture(event.pointerId);
    drag = { pointer: event.pointerId, x: event.clientX, width: measure() };
  }}
  onpointermove={(event) => {
    if (drag?.pointer === event.pointerId) {
      onResize(clamp(drag.width + event.clientX - drag.x), false);
    }
  }}
  onpointerup={(event) => end(event, true)}
  onpointercancel={(event) => end(event, false)}
  onlostpointercapture={(event) => end(event, false)}
  onkeydown={(event) => {
    const step = separatorDelta(event.key, 'vertical') * STEP;
    if (step !== 0) {
      event.preventDefault();
      onResize(clamp(measure() + step), false);
    }
  }}
  onkeyup={(event) => {
    if (separatorDelta(event.key, 'vertical') !== 0) {
      onResize(clamp(measure()), true);
    }
  }}
></span>

<style>
  .hielo-resizer {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: max(8px, var(--hielo-target-min));
    cursor: col-resize;
    touch-action: none;
  }

  .hielo-resizer::after {
    content: '';
    position: absolute;
    top: 20%;
    bottom: 20%;
    right: 3px;
    width: 2px;
    background: var(--hielo-color-border-control);
  }

  .hielo-resizer:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: calc(-1 * var(--hielo-focus-ring-width));
  }
</style>
