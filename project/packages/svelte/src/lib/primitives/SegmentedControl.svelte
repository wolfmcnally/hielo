<!--
  One choice among a few, shown side by side: the WAI-ARIA radio group pattern. The group is one
  tab stop, on the selected segment; arrow keys of either axis move to the next enabled segment
  and select it. A segment shows text, an icon before its text, or an icon alone named by its
  `ariaLabel`; an icon is always decorative, so a segment with text is named by that text.
-->
<script lang="ts" module>
  /** One segment of a SegmentedControl: text with an optional icon, or an icon alone. */
  export type SegmentedControlOption = {
    id: string;
    disabled?: boolean | undefined;
  } & (
    | {
        text: string;
        /** A decorative glyph before the text: a name as `Icon` takes it. The text is the name. */
        icon?: string | undefined;
        ariaLabel?: undefined;
      }
    | {
        /** The glyph the segment shows alone: a name as `Icon` takes it. */
        icon: string;
        /** The segment's accessible name; required because it shows no text. */
        ariaLabel: string;
        text?: undefined;
      }
  );
</script>

<script lang="ts">
  import { nextRovingIndex } from '@wolfmcnally/hielo-core';

  import Icon from './Icon.svelte';

  import './no-select.css';

  let {
    ariaLabel,
    ariaLabelledby,
    options,
    selectedId = $bindable(),
    class: className,
  }: {
    options: readonly SegmentedControlOption[];
    /** The selected segment's id; bindable. */
    selectedId?: string | undefined;
    class?: string | undefined;
  } & (
    | { ariaLabel: string; ariaLabelledby?: undefined }
    | { ariaLabel?: undefined; ariaLabelledby: string }
  ) = $props();

  let group = $state<HTMLElement>();

  // The one tab stop: the selected segment, else the first enabled one. Nothing else moves it.
  const stop = $derived(
    options.find((option) => option.id === selectedId && !option.disabled)?.id ??
      options.find((option) => !option.disabled)?.id,
  );

  // Both arrow axes move to the next enabled segment, wrapping, and select it.
  const AXIS: Record<string, string> = {
    ArrowLeft: 'ArrowLeft',
    ArrowUp: 'ArrowLeft',
    ArrowRight: 'ArrowRight',
    ArrowDown: 'ArrowRight',
  };
  function onkeydown(event: KeyboardEvent, index: number) {
    const key = AXIS[event.key];
    if (!key || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const next = nextRovingIndex({
      key,
      index,
      count: options.length,
      orientation: 'horizontal',
      wrap: true,
      skipDisabled: true,
      isDisabled: (i) => options[i]!.disabled === true,
    });
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    selectedId = options[next]!.id;
    group?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  }
</script>

<div
  bind:this={group}
  class={['hielo-segmented', className]}
  role="radiogroup"
  aria-label={ariaLabel}
  aria-labelledby={ariaLabelledby}
>
  {#each options as option, index (option.id)}
    <button
      type="button"
      class={[
        'hielo-segmented__segment hielo-no-select',
        option.text === undefined && 'hielo-segmented__segment--icon',
      ]}
      role="radio"
      aria-checked={option.id === selectedId ? 'true' : 'false'}
      aria-label={option.text === undefined ? option.ariaLabel : undefined}
      tabindex={option.id === stop ? 0 : -1}
      disabled={option.disabled ? true : undefined}
      onclick={() => (selectedId = option.id)}
      onkeydown={(event) => onkeydown(event, index)}
    >
      {#if option.icon}<Icon name={option.icon} />{/if}
      {option.text}
    </button>
  {/each}
</div>

<style>
  .hielo-segmented {
    color-scheme: var(--hielo-color-scheme);
    display: inline-flex;
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-2);
    background: var(--hielo-color-surface);
  }

  .hielo-segmented__segment {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--hielo-space-3);
    min-height: calc(var(--hielo-control-height) - 2px);
    padding: 0 var(--hielo-space-5);
    border: 0;
    border-radius: calc(var(--hielo-radius-2) - 1px);
    background: transparent;
    color: var(--hielo-color-text);
    font: inherit;
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    font-weight: var(--hielo-font-weight-strong);
    line-height: var(--hielo-line-height);
    cursor: pointer;
  }

  .hielo-segmented__segment--icon {
    min-width: calc(var(--hielo-control-height) - 2px);
    padding: 0;
  }

  .hielo-segmented__segment + .hielo-segmented__segment {
    border-inline-start: 1px solid var(--hielo-color-border);
  }

  .hielo-segmented__segment:hover:not(:disabled, [aria-checked='true']) {
    background: var(--hielo-color-surface-hover);
  }

  .hielo-segmented__segment[aria-checked='true'] {
    background: var(--hielo-color-accent);
    color: var(--hielo-color-text-on-accent);
  }

  .hielo-segmented__segment:disabled {
    color: var(--hielo-color-text-secondary);
    cursor: default;
  }

  .hielo-segmented__segment:focus-visible {
    position: relative;
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }
</style>
