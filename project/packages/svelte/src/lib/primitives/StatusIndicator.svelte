<!-- A state shown as an icon and text, so colour is never the only signal. -->
<script lang="ts" module>
  export type StatusType =
    | 'success'
    | 'error'
    | 'warning'
    | 'info'
    | 'pending'
    | 'in-progress'
    | 'loading'
    | 'stopped'
    | 'not-started'
    | 'log';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import Icon, { type StatusTone } from './Icon.svelte';
  import Spinner from './Spinner.svelte';

  let {
    type,
    children,
    iconAriaLabel,
    tone,
    truncate = false,
    class: className,
    element = $bindable(),
    ...rest
  }: Omit<
    HTMLAttributes<HTMLSpanElement>,
    'children' | 'class' | 'role' | 'aria-label' | 'aria-labelledby' | 'aria-hidden' | 'tabindex'
  > & {
    type: StatusType;
    children: Snippet;
    /** Optional accessible name for the icon, when it conveys information beyond the text. */
    iconAriaLabel?: string | undefined;
    /** Selects a status color without changing the status type or icon. */
    tone?: StatusTone | undefined;
    /** Keeps text on one line and adds an ellipsis when it cannot fit. */
    truncate?: boolean | undefined;
    class?: string | undefined;
    /** The root span, for measurement or interoperation. */
    element?: HTMLSpanElement | undefined;
  } = $props();

  const attributes = $derived({
    ...rest,
    role: undefined,
    'aria-label': undefined,
    'aria-labelledby': undefined,
    'aria-hidden': undefined,
    tabindex: undefined,
  });
  const defaultTone = $derived(
    type === 'success' || type === 'error' || type === 'warning' || type === 'info'
      ? type
      : type === 'in-progress' || type === 'loading'
        ? 'info'
        : 'neutral',
  );
</script>

<span
  bind:this={element}
  {...attributes}
  class={[
    'hielo-status',
    `hielo-status--${tone ?? defaultTone}`,
    truncate && 'hielo-status--truncate',
    className,
  ]}
>
  {#if type === 'loading'}<Spinner ariaLabel={iconAriaLabel} />{:else}<Icon
      name={type}
      ariaLabel={iconAriaLabel}
    />{/if}
  <span class="hielo-status__text">{@render children()}</span>
</span>

<style>
  .hielo-status {
    display: inline-flex;
    max-inline-size: 100%;
    min-inline-size: 0;
    align-items: baseline;
    gap: var(--hielo-space-2);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    line-height: var(--hielo-line-height);
  }

  .hielo-status__text {
    min-inline-size: 0;
    overflow-wrap: break-word;
  }

  .hielo-status--truncate .hielo-status__text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .hielo-status--success {
    color: var(--hielo-color-status-success);
  }

  .hielo-status--error {
    color: var(--hielo-color-status-error);
  }

  .hielo-status--warning {
    color: var(--hielo-color-status-warning);
  }

  .hielo-status--info {
    color: var(--hielo-color-status-info);
  }

  .hielo-status--neutral {
    color: var(--hielo-color-status-neutral);
  }
</style>
