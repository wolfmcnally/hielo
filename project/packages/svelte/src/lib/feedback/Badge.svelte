<!-- A short inline label, such as a count or a state, in a tone. Its text carries the meaning. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { StatusTone } from '../primitives/Icon.svelte';

  let {
    tone = 'neutral',
    emphasis = 'outline',
    children,
    class: className,
    element = $bindable(),
    ...rest
  }: Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'class'> & {
    tone?: StatusTone | undefined;
    emphasis?: 'outline' | 'solid' | undefined;
    children: Snippet;
    class?: string | undefined;
    /** The root span for measurement or observation. */
    element?: HTMLSpanElement | undefined;
  } = $props();
</script>

<span
  {...rest}
  bind:this={element}
  class={[
    'hielo-badge',
    `hielo-badge--${tone}`,
    emphasis === 'solid' && 'hielo-badge--solid',
    className,
  ]}
>
  {@render children()}
</span>

<style>
  .hielo-badge {
    display: inline-block;
    padding: 0 var(--hielo-space-2);
    border: 1px solid currentColor;
    border-radius: 999px;
    background: var(--hielo-color-surface);
    color: var(--_hielo-badge-tone);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-1);
    font-weight: var(--hielo-font-weight-strong);
    line-height: var(--hielo-line-height);
    white-space: nowrap;
  }

  .hielo-badge--solid {
    border-color: var(--_hielo-badge-tone);
    background: var(--_hielo-badge-tone);
    color: var(--hielo-color-surface);
  }

  .hielo-badge--neutral {
    --_hielo-badge-tone: var(--hielo-color-status-neutral);
  }

  .hielo-badge--info {
    --_hielo-badge-tone: var(--hielo-color-status-info);
  }

  .hielo-badge--success {
    --_hielo-badge-tone: var(--hielo-color-status-success);
  }

  .hielo-badge--warning {
    --_hielo-badge-tone: var(--hielo-color-status-warning);
  }

  .hielo-badge--error {
    --_hielo-badge-tone: var(--hielo-color-status-error);
  }
</style>
