<!--
  A list's status, outside the listbox: first or additional load, error with Retry, or no matches.
  A polite live region announces changes while focus stays on the control.
-->
<script lang="ts">
  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import Spinner from '../primitives/Spinner.svelte';
  import type { PickerStatus } from './options.js';

  let {
    status,
    empty,
    announceEmpty = true,
    errorText,
    emptyText,
    onretry,
    retryFocus,
  }: {
    status: PickerStatus;
    /** No supplied option is shown. */
    empty: boolean;
    /** Whether this region announces the empty message. */
    announceEmpty?: boolean | undefined;
    errorText?: string | undefined;
    emptyText?: string | undefined;
    onretry?: (() => void) | undefined;
    /** The open popup's control, when focus can return to it. */
    retryFocus?: HTMLElement | undefined;
  } = $props();

  const locale = useHieloLocale();
  const t = $derived(locale.messages);
  const showRetry = $derived(status === 'error' && onretry !== undefined);
  let retryButton = $state<HTMLButtonElement>();

  $effect.pre(() => {
    // Removing the focused button would send focus outside the popup and close it.
    if (
      !showRetry &&
      retryFocus &&
      retryButton &&
      retryButton.ownerDocument.activeElement === retryButton
    ) {
      retryFocus.focus();
    }
  });
</script>

<div
  class="hielo-choice-status"
  role="status"
  aria-live={status === undefined && empty && !announceEmpty ? 'off' : undefined}
>
  {#if status === 'loading' || status === 'loading-more'}
    <span class="hielo-choice-status__row">
      <Spinner />{status === 'loading-more' ? t.choice.loadingMore : t.states.loading}
    </span>
  {:else if status === 'error'}
    <span class="hielo-choice-status__row hielo-choice-status__error">
      {errorText ?? t.choice.loadFailed}
    </span>
  {:else if empty}
    <span class="hielo-choice-status__row">{emptyText ?? t.choice.noMatches}</span>
  {/if}
</div>
{#if showRetry}
  <Button bind:element={retryButton} onclick={onretry}>{t.states.retry}</Button>
{/if}

<style>
  .hielo-choice-status__row {
    display: flex;
    align-items: center;
    gap: var(--hielo-space-2);
    padding: var(--hielo-space-3) var(--hielo-space-5);
    color: var(--hielo-color-text-secondary);
  }

  .hielo-choice-status__error {
    color: var(--hielo-color-status-error);
  }
</style>
