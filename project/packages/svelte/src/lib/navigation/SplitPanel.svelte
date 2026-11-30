<!--
  A main region with a resizable, collapsible panel at its inline or block end, for the details of what
  the main region shows. It needs no application shell. The separator between them is the
  WAI-ARIA window splitter: drag it, or press the arrow keys along its movement axis to move it by 10 px, Home and
  End for the smallest and largest panel, and Enter to collapse the panel. A collapsed panel keeps
  its size for when it opens again; `bind:size` lets the application remember it longer. Closing
  the panel from its close button or Enter moves focus to the button that opens it again, and
  opening it moves focus to the panel; when the application closes it, placing focus is the
  application's. The separator is named by the panel's heading.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { tick } from 'svelte';

  import { separatorDelta } from '../a11y/separator.js';
  import { createAvailableWidth } from '../layout/available-width.svelte.js';
  import Header from '../layout/Header.svelte';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import Icon from '../primitives/Icon.svelte';

  let {
    header,
    headerBefore,
    headerInfo,
    headerDescription,
    headerActions,
    open = $bindable(true),
    size = $bindable(320),
    placement = 'inline-end',
    stackBelow,
    minSize = 200,
    maxSize = 800,
    mainMinSize = 240,
    closeLabel,
    openLabel,
    children,
    panel,
    class: className,
  }: {
    /** The panel's heading, which also names it. */
    header: string;
    headerBefore?: Snippet | undefined;
    headerInfo?: Snippet | undefined;
    headerDescription?: Snippet | undefined;
    headerActions?: Snippet | undefined;
    open?: boolean | undefined;
    placement?: 'inline-end' | 'block-end' | undefined;
    /** When the measured host is narrower than this many pixels, temporarily stack the panel. */
    stackBelow?: number | undefined;
    /** The panel's size along the resize axis in pixels, kept within its bounds. */
    size?: number | undefined;
    minSize?: number | undefined;
    maxSize?: number | undefined;
    /** The narrowest the main region becomes; the panel gives way before it does. */
    mainMinSize?: number | undefined;
    /** The close button's name; the catalogue's `dialogs.close` by default. */
    closeLabel?: string | undefined;
    /** The collapsed panel's open button; the catalogue's `navigation.openPanel` by default. */
    openLabel?: string | undefined;
    /** The main region's content. */
    children: Snippet;
    /** The panel's content. */
    panel: Snippet;
    class?: string | undefined;
  } = $props();

  const STEP = 10;
  const id = $props.id();
  const locale = useHieloLocale();
  const t = $derived(locale.messages.navigation);
  const available = createAvailableWidth();
  let panelElement = $state<HTMLElement>();
  let separatorThickness = $state(0);
  let openButton = $state<HTMLButtonElement>();
  const forcedStack = $derived(
    placement === 'inline-end' &&
      stackBelow !== undefined &&
      available.width !== undefined &&
      available.width < stackBelow,
  );
  const resizeMode = $derived(forcedStack ? 'temporary' : placement);
  const blockEnd = $derived(resizeMode !== 'inline-end');
  let stackedSize = $state<number>();
  const orientation = $derived(blockEnd ? 'horizontal' : 'vertical');
  let drag:
    | {
        pointer: number;
        coordinate: number;
        size: number;
        direction: 1 | -1;
        mode: typeof resizeMode;
      }
    | undefined;
  $effect(() => {
    if (resizeMode !== drag?.mode) drag = undefined;
  });

  // The largest panel that leaves the main region its minimum beside the separator, never below
  // the smallest panel: where both minimums cannot fit, the panel keeps its own and the main
  // region shrinks. `size` stays as requested, so widening the region again restores it.
  const max = $derived(
    Math.max(
      minSize,
      blockEnd || available.width === undefined
        ? maxSize
        : Math.min(maxSize, available.width - separatorThickness - mainMinSize),
    ),
  );
  // Whole pixels inside the bounds: the smallest rounds up and the largest down, so a rounded
  // value never leaves them or takes width promised to the main region.
  const low = $derived(Math.ceil(minSize));
  const high = $derived(Math.max(low, Math.floor(max)));
  const clamp = (value: number) => Math.min(Math.max(Math.round(value), low), high);
  const current = $derived(clamp(forcedStack ? (stackedSize ?? size) : size));

  function resize(value: number) {
    const next = clamp(value);
    if (next === current) return;
    // Resizing a temporary stack is independent of the caller's preferred panel size.
    if (forcedStack) {
      stackedSize = next;
    } else {
      size = next;
    }
  }

  // Moving toward the opposite edge gives the panel more room.
  const growDirection = () =>
    !blockEnd && panelElement && getComputedStyle(panelElement).direction === 'rtl' ? 1 : -1;
  const coordinate = (event: PointerEvent) => (blockEnd ? event.clientY : event.clientX);

  async function setOpen(value: boolean) {
    open = value;
    await tick();
    if (value) {
      panelElement?.focus();
    } else {
      openButton?.focus();
    }
  }

  function end(event: PointerEvent) {
    if (drag?.pointer === event.pointerId) {
      drag = undefined;
    }
  }

  function attachSeparator(element: HTMLElement) {
    const measure = () => {
      // Use the rendered orientation so the measurement always matches the current layout.
      separatorThickness =
        element.getAttribute('aria-orientation') === 'horizontal'
          ? element.offsetHeight
          : element.offsetWidth;
    };
    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(element, { box: 'border-box' });
    return () => {
      observer.disconnect();
      // A drag ends with its separator, even if the pointer is released elsewhere.
      drag = undefined;
    };
  }
</script>

<div
  {@attach available.attach}
  class={['hielo-split-panel', className]}
  class:hielo-split-panel--block-end={blockEnd}
>
  <div class="hielo-split-panel__main">{@render children()}</div>
  {#if open}
    <!-- A focusable separator with a value is an interactive widget (WAI-ARIA window splitter). -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
    <div
      {@attach attachSeparator}
      class="hielo-split-panel__separator"
      role="separator"
      tabindex="0"
      aria-orientation={orientation}
      aria-labelledby="{id}-heading"
      aria-controls="{id}-panel"
      aria-valuenow={current}
      aria-valuemin={low}
      aria-valuemax={high}
      aria-valuetext={t.panelSize({ sizeText: locale.format.number(current) })}
      onpointerdown={(event) => {
        if (drag !== undefined) {
          return;
        }
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag = {
          pointer: event.pointerId,
          coordinate: coordinate(event),
          size: current,
          direction: growDirection(),
          mode: resizeMode,
        };
      }}
      onpointermove={(event) => {
        if (drag?.pointer === event.pointerId) {
          resize(drag.size + drag.direction * (coordinate(event) - drag.coordinate));
        }
      }}
      onpointerup={end}
      onpointercancel={end}
      onlostpointercapture={end}
      onkeydown={(event) => {
        const delta = separatorDelta(event.key, orientation);
        let next: number | undefined;
        if (delta !== 0) {
          next = current + delta * growDirection() * STEP;
        } else if (event.key === 'Home') {
          next = low;
        } else if (event.key === 'End') {
          next = high;
        } else if (event.key === 'Enter') {
          event.preventDefault();
          void setOpen(false);
          return;
        }
        if (next !== undefined) {
          event.preventDefault();
          resize(next);
        }
      }}
    ></div>
    <section
      bind:this={panelElement}
      id="{id}-panel"
      class="hielo-split-panel__panel"
      style:inline-size={blockEnd ? undefined : `${current}px`}
      style:block-size={blockEnd ? `${current}px` : undefined}
      aria-labelledby="{id}-heading"
      tabindex="-1"
    >
      <Header
        headingId={headerBefore ? undefined : `${id}-heading`}
        info={headerInfo}
        description={headerDescription}
      >
        {#if headerBefore}
          <span class="hielo-split-panel__header-before">{@render headerBefore()}</span><span
            id="{id}-heading"
          >
            {header}
          </span>
        {:else}
          {header}
        {/if}
        {#snippet actions()}
          {@render headerActions?.()}
          <Button
            variant="icon"
            ariaLabel={closeLabel ?? locale.messages.dialogs.close}
            onclick={() => setOpen(false)}
          >
            {#snippet icon()}<Icon name="close" />{/snippet}
          </Button>
        {/snippet}
      </Header>
      <div class="hielo-split-panel__body">{@render panel()}</div>
    </section>
  {:else}
    <div class="hielo-split-panel__rail">
      <Button bind:element={openButton} onclick={() => setOpen(true)}>
        {openLabel ?? t.openPanel}
      </Button>
    </div>
  {/if}
</div>

<style>
  .hielo-split-panel {
    display: flex;
    align-items: stretch;
    min-width: 0;
    font-family: var(--hielo-font-family);
    color: var(--hielo-color-text);
  }

  .hielo-split-panel--block-end {
    flex-direction: column;
  }

  .hielo-split-panel__main {
    flex: 1 1 0;
    min-width: 0;
  }

  .hielo-split-panel__separator {
    --_hielo-split-panel-separator-thickness: max(8px, var(--hielo-target-min));
    flex: none;
    position: relative;
    width: var(--_hielo-split-panel-separator-thickness);
    cursor: col-resize;
    touch-action: none;
  }

  .hielo-split-panel__separator::after {
    content: '';
    position: absolute;
    inset-block: 0;
    inset-inline-start: calc(50% - 1px);
    width: 2px;
    background: var(--hielo-color-border-control);
  }

  .hielo-split-panel--block-end .hielo-split-panel__separator {
    width: auto;
    height: var(--_hielo-split-panel-separator-thickness);
    cursor: row-resize;
  }

  .hielo-split-panel--block-end .hielo-split-panel__separator::after {
    inset-inline: 0;
    inset-block: calc(50% - 1px) auto;
    width: auto;
    height: 2px;
  }

  .hielo-split-panel__separator:focus-visible,
  .hielo-split-panel__panel:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: calc(-1 * var(--hielo-focus-ring-width));
  }

  .hielo-split-panel__panel {
    flex: none;
    box-sizing: border-box;
    min-width: 0;
    padding: var(--hielo-space-4);
    overflow: auto;
    background: var(--hielo-color-surface);
  }

  .hielo-split-panel__header-before {
    display: inline-block;
    margin-inline-end: var(--hielo-space-2);
  }

  .hielo-split-panel__body {
    margin-block-start: var(--hielo-space-3);
  }

  .hielo-split-panel__rail {
    flex: none;
    padding: var(--hielo-space-2);
    border-inline-start: 1px solid var(--hielo-color-border);
  }

  .hielo-split-panel--block-end .hielo-split-panel__rail {
    border-inline-start: 0;
    border-block-start: 1px solid var(--hielo-color-border);
  }
</style>
