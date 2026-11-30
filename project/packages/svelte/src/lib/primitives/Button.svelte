<!--
  A native button. Disabled with a reason, or loading, it stays focusable and announces why it
  is unavailable instead of disappearing from the tab order.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  type Common = Omit<HTMLButtonAttributes, 'disabled' | 'children' | 'class'> & {
    class?: string | undefined;
    disabled?: boolean | undefined;
    /** Why the button is unavailable; keeps it focusable and shows the reason. */
    disabledReason?: string | undefined;
    loading?: boolean | undefined;
    /** A polite announcement while the action is loading. */
    loadingDescription?: string | undefined;
    icon?: Snippet | undefined;
    iconAlign?: 'start' | 'end' | undefined;
    /** Fill the container's inline size. */
    fullWidth?: boolean | undefined;
    /** Keep the label on one line; the button grows to fit it instead of wrapping. */
    noWrap?: boolean | undefined;
    /** Short text such as a page number: a square minimum and tighter padding. */
    narrow?: boolean | undefined;
    /** The element, for focus management by a composing component. */
    element?: HTMLButtonElement | undefined;
  };

  export type ButtonProps = Common &
    (
      | { variant?: 'normal' | 'primary'; children: Snippet; ariaLabel?: string | undefined }
      | { variant: 'icon'; icon: Snippet; ariaLabel: string; children?: undefined }
    );
</script>

<script lang="ts">
  import { createAnnouncer } from '../a11y/announcer.svelte.js';
  import { createTooltip } from '../overlay/tooltip.svelte.js';
  import Spinner from './Spinner.svelte';
  import '../overlay/surface.css';
  import './no-select.css';
  import './visually-hidden.css';

  let {
    variant = 'normal',
    disabled = false,
    disabledReason,
    loading = false,
    loadingDescription,
    ariaLabel,
    icon,
    iconAlign = 'start',
    fullWidth = false,
    noWrap = false,
    narrow = false,
    children,
    class: className,
    type = 'button',
    onclick,
    onfocus,
    onblur,
    onpointerenter,
    onpointerleave,
    'aria-label': nativeLabel,
    'aria-describedby': describedBy,
    'aria-disabled': nativeAriaDisabled,
    element = $bindable(),
    ...rest
  }: ButtonProps = $props();

  const id = $props.id();
  const withReason = $derived(disabled && disabledReason !== undefined && disabledReason !== '');
  const unavailable = $derived(
    disabled || loading || nativeAriaDisabled === true || nativeAriaDisabled === 'true',
  );
  const loadingText = $derived(loadingDescription?.trim());
  const announcer = createAnnouncer();
  $effect(() => {
    if (!loadingText) return;
    announcer.announce(loading ? loadingText : '');
    return () => announcer.dispose();
  });
  let tooltip = $state<HTMLElement>();
  const reason = createTooltip(
    () => element,
    () => tooltip,
    () => withReason,
  );
  const hold = reason.hold;

  function handleClick(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    if (unavailable) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    onclick?.(event);
  }

  // The component's own references come after any the caller supplied.
  const descriptions = $derived(
    [describedBy, withReason ? `${id}-reason` : undefined].filter(Boolean).join(' ') || undefined,
  );
</script>

<button
  bind:this={element}
  {...rest}
  {type}
  class={['hielo-button', `hielo-button--${variant}`, className]}
  class:hielo-button--full-width={fullWidth}
  class:hielo-button--no-wrap={noWrap}
  class:hielo-button--narrow={narrow}
  class:hielo-button--icon-end={iconAlign === 'end' && variant !== 'icon' && !!icon && !loading}
  disabled={disabled && !withReason ? true : undefined}
  aria-disabled={withReason || loading ? 'true' : nativeAriaDisabled}
  aria-label={ariaLabel ?? nativeLabel}
  aria-describedby={descriptions}
  aria-busy={loading ? 'true' : rest['aria-busy']}
  onclick={handleClick}
  onfocus={(event) => {
    hold('focus', true);
    onfocus?.(event);
  }}
  onblur={(event) => {
    hold('focus', false);
    onblur?.(event);
  }}
  onpointerenter={(event) => {
    hold('hover', true);
    onpointerenter?.(event);
  }}
  onpointerleave={(event) => {
    hold('hover', false);
    onpointerleave?.(event);
  }}
>
  {#if loading}
    <Spinner />
  {:else if icon}
    {@render icon()}
  {/if}
  {#if children}<span class="hielo-button__label hielo-no-select">{@render children()}</span>{/if}
</button>
{#if loadingText}
  <span class="hielo-visually-hidden" aria-live="polite" aria-atomic="true">
    {loading ? announcer.polite : ''}
  </span>
{/if}
{#if withReason}
  <span class="hielo-visually-hidden" id="{id}-reason">{disabledReason}</span>
  <span
    class="hielo-overlay-surface hielo-overlay-surface--tooltip hielo-button__reason"
    popover="manual"
    aria-hidden="true"
    bind:this={tooltip}
    onpointerenter={() => hold('hover', true)}
    onpointerleave={() => hold('hover', false)}
  >
    {disabledReason}
  </span>
{/if}

<style>
  .hielo-button {
    color-scheme: var(--hielo-color-scheme);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--hielo-space-3);
    min-height: var(--hielo-control-height);
    padding: 0 var(--hielo-space-5);
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-2);
    background: var(--hielo-color-surface);
    color: var(--hielo-color-text);
    font: inherit;
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    font-weight: var(--hielo-font-weight-strong);
    line-height: var(--hielo-line-height);
    cursor: pointer;
  }

  @media (prefers-reduced-motion: no-preference) {
    .hielo-button {
      transition: background-color var(--hielo-motion-duration);
    }
  }

  .hielo-button:hover:not([disabled], [aria-disabled='true']) {
    background: var(--hielo-color-surface-hover);
  }

  .hielo-button--full-width {
    display: flex;
    inline-size: 100%;
  }

  /* A full-width button breaks an unbroken label rather than letting it spill past its border. */
  .hielo-button--full-width > .hielo-button__label {
    min-inline-size: 0;
    overflow-wrap: break-word;
  }

  /* Before no-wrap, whose intrinsic minimum wins when a narrow button also keeps one line. */
  .hielo-button--narrow {
    min-inline-size: var(--hielo-control-height);
    padding: 0 var(--hielo-space-3);
  }

  /* A no-wrap label owns its one-line policy; the button never narrows below it. */
  .hielo-button--no-wrap {
    min-inline-size: max-content;
  }

  .hielo-button--no-wrap > .hielo-button__label {
    white-space: nowrap;
  }

  .hielo-button--icon-end > .hielo-button__label {
    order: -1;
  }

  .hielo-button--primary {
    border-color: var(--hielo-color-accent);
    background: var(--hielo-color-accent);
    color: var(--hielo-color-text-on-accent);
  }

  .hielo-button--primary:hover:not([disabled], [aria-disabled='true']) {
    border-color: var(--hielo-color-accent-hover);
    background: var(--hielo-color-accent-hover);
  }

  .hielo-button--icon {
    min-width: var(--hielo-control-height);
    padding: 0;
  }

  .hielo-button[disabled],
  .hielo-button[aria-disabled='true'] {
    border-color: var(--hielo-color-border);
    background: var(--hielo-color-surface);
    color: var(--hielo-color-text-secondary);
    cursor: default;
  }

  .hielo-button:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }
</style>
