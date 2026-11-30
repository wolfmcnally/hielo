<!--
  A message about part of the page at a severity, with an optional action. Given `onDismiss`, it
  shows a dismiss button. The owner controls rendering and focus. It has no live semantics: an
  alert that appears later is announced through an announcer.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import Button from '../primitives/Button.svelte';
  import Icon from '../primitives/Icon.svelte';
  import Spinner from '../primitives/Spinner.svelte';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import { severityLabel, type FeedbackType } from './severity.js';

  let {
    type = 'info',
    iconAriaLabel,
    header,
    children,
    action,
    onDismiss,
    dismissDisabled = false,
    class: className,
  }: {
    type?: FeedbackType | undefined;
    /** Accessible name for the severity icon; defaults to the localized severity. */
    iconAriaLabel?: string | undefined;
    header?: string | undefined;
    children?: Snippet | undefined;
    /** Controls beside the message, such as a button. */
    action?: Snippet | undefined;
    /** Shows the dismiss button and runs when it is activated while enabled. */
    onDismiss?: (() => void) | undefined;
    /** Keeps dismissal unavailable and the dismiss button focusable. */
    dismissDisabled?: boolean | undefined;
    class?: string | undefined;
  } = $props();

  const locale = useHieloLocale();
  const label = $derived(iconAriaLabel?.trim() || severityLabel(locale.messages, type));
  const tone = $derived(type === 'in-progress' ? 'info' : type);
</script>

<div class={['hielo-alert', `hielo-alert--${tone}`, className]}>
  <span class="hielo-alert__icon">
    {#if type === 'in-progress'}<Spinner ariaLabel={label} />{:else}<Icon
        name={type}
        ariaLabel={label}
      />{/if}
  </span>
  <div class="hielo-alert__body">
    {#if header}<div class="hielo-alert__header">{header}</div>{/if}
    {#if children}<div class="hielo-alert__content">{@render children()}</div>{/if}
  </div>
  {#if action}<div class="hielo-alert__action">{@render action()}</div>{/if}
  {#if onDismiss}
    <Button
      variant="icon"
      ariaLabel={locale.messages.feedback.dismiss}
      aria-disabled={dismissDisabled || undefined}
      onclick={() => onDismiss()}
    >
      {#snippet icon()}<Icon name="close" />{/snippet}
    </Button>
  {/if}
</div>

<style>
  .hielo-alert {
    display: flex;
    align-items: flex-start;
    gap: var(--hielo-space-3);
    padding: var(--hielo-space-3) var(--hielo-space-4);
    border: 1px solid var(--_hielo-alert-tone);
    border-inline-start-width: var(--hielo-space-2);
    border-radius: var(--hielo-radius-2);
    background: var(--hielo-color-surface);
    color: var(--hielo-color-text);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    line-height: var(--hielo-line-height);
  }

  .hielo-alert--success {
    --_hielo-alert-tone: var(--hielo-color-status-success);
  }

  .hielo-alert--error {
    --_hielo-alert-tone: var(--hielo-color-status-error);
  }

  .hielo-alert--warning {
    --_hielo-alert-tone: var(--hielo-color-status-warning);
  }

  .hielo-alert--info {
    --_hielo-alert-tone: var(--hielo-color-status-info);
  }

  .hielo-alert__icon {
    display: inline-flex;
    align-items: center;
    min-height: calc(1em * var(--hielo-line-height));
    color: var(--_hielo-alert-tone);
  }

  .hielo-alert__body {
    flex: 1;
    min-width: 0;
  }

  .hielo-alert__header {
    font-weight: var(--hielo-font-weight-strong);
  }

  .hielo-alert__action {
    flex: none;
  }
</style>
