<!--
  The search box of a collection: it proposes the query's free text, from the first page. Local
  text applies on input; remote text after a pause. Composing text stays in the box. The box
  holds the user's draft; the query holds the applied text. A query change from elsewhere
  (Clear filters, a page, the consumer) cancels a pending update and shows the query's text,
  while the late arrival of the box's own earlier proposal keeps a newer draft. Leaving the box
  with a proposal its owner has not taken shows the applied text again.
-->
<script lang="ts" generics="T">
  import { untrack } from 'svelte';

  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import type { ResourceCollection } from '../state/collection.svelte.js';
  import { firstPage, withoutParts } from '../query/query.js';

  let {
    collection,
    label,
    placeholder,
    clearLabel,
    debounceMs,
    disabled = false,
  }: {
    collection: ResourceCollection<T>;
    label?: string | undefined;
    placeholder?: string | undefined;
    /** A localized label that enables an explicit clear button. */
    clearLabel?: string | undefined;
    /** Defaults to 0 for local data and 300 ms for a remote source. */
    debounceMs?: number | undefined;
    /** Prevents text input and discards any pending draft. */
    disabled?: boolean | undefined;
  } = $props();

  const id = $props.id();
  const locale = useHieloLocale();
  const clearText = $derived(clearLabel?.trim());
  let input = $state<HTMLInputElement>();
  let clearButton = $state<HTMLButtonElement>();
  const delay = $derived(debounceMs ?? (collection.kind === 'remote' ? 300 : 0));
  let value = $state(untrack(() => collection.query.text ?? ''));
  let timer: ReturnType<typeof setTimeout> | undefined;
  let composing = false;
  // Texts proposed and not yet seen in the query, oldest first.
  let proposed: string[] = [];

  function cancelTimer() {
    clearTimeout(timer);
    timer = undefined;
  }

  function resetDraft(text = collection.query.text ?? '') {
    cancelTimer();
    composing = false;
    value = text;
  }

  function apply(text: string) {
    if (disabled) {
      resetDraft();
      return;
    }
    cancelTimer();
    const query = collection.query;
    if ((query.text ?? '') !== text) {
      proposed = [...proposed, text];
      const rest = withoutParts(query, 'text');
      collection.setQuery(firstPage(text === '' ? rest : { ...rest, text }));
    }
  }

  function schedule(text: string) {
    if (disabled) {
      resetDraft();
      return;
    }
    cancelTimer();
    if (delay === 0) {
      apply(text);
    } else {
      timer = setTimeout(() => apply(text), delay);
    }
  }

  function reconcile() {
    if (timer === undefined) {
      proposed = [];
      resetDraft();
    }
  }

  function leave(event: FocusEvent) {
    if (
      event.relatedTarget !== input &&
      event.relatedTarget !== clearButton &&
      !disabled &&
      value !== (collection.query.text ?? '')
    ) {
      reconcile();
    }
  }

  function clear() {
    resetDraft('');
    apply('');
    input?.focus();
  }

  let seen = untrack(() => collection.query);
  $effect(() => {
    const query = collection.query;
    const unavailable = disabled;
    untrack(() => {
      const text = query.text ?? '';
      if (unavailable) {
        // Reset only the unapplied draft, keeping proposals that the owner may still accept.
        resetDraft(text);
      }
      if (query === seen) {
        return;
      }
      seen = query;
      // The box's own proposal arrived: it and every older one are settled, and the box keeps
      // whatever the user has typed since.
      const own = proposed.lastIndexOf(text);
      if (own >= 0) {
        const newer = proposed.length - 1 - own;
        proposed = proposed.slice(own + 1);
        if (newer > 0 || composing || timer !== undefined || value === text) {
          return;
        }
      }
      if (unavailable || composing || text !== value || timer !== undefined) {
        proposed = [];
        resetDraft(text);
      }
    });
  });
  $effect(() => () => clearTimeout(timer));

  const loading = $derived(collection.status === 'loading');
  const matches = $derived.by(() => {
    const query = collection.query;
    const filtering = (query.text ?? '') !== '' || query.filter !== undefined;
    const count = collection.counts.matchingCount;
    return filtering && count !== undefined && collection.status === 'loaded' && !collection.stale
      ? count
      : undefined;
  });
  const resultText = $derived(
    loading
      ? locale.messages.states.loading
      : matches === undefined
        ? undefined
        : locale.messages.states.matches({
            count: matches,
            countText: locale.format.number(matches),
          }),
  );
</script>

<div class="hielo-text-filter">
  <input
    class="hielo-text-filter__input"
    type="search"
    aria-label={label ?? locale.messages.filtering.search}
    aria-busy={loading || undefined}
    aria-describedby={resultText === undefined ? undefined : `${id}-result`}
    {placeholder}
    {disabled}
    data-explicit-clear={clearText ? '' : undefined}
    bind:this={input}
    bind:value
    onblur={leave}
    oncompositionstart={() => {
      cancelTimer();
      composing = true;
    }}
    oncompositionend={(event) => {
      if (!composing) return;
      composing = false;
      schedule(event.currentTarget.value);
    }}
    oninput={(event) => {
      if ((event instanceof InputEvent && event.isComposing) || composing) return;
      schedule(event.currentTarget.value);
    }}
  />
  {#if clearText && value !== ''}
    <Button
      {disabled}
      bind:element={clearButton}
      onmousedown={(event) => event.preventDefault()}
      onblur={leave}
      onclick={clear}
    >
      {clearText}
    </Button>
  {/if}
  {#if resultText !== undefined}
    <span class="hielo-text-filter__count" id="{id}-result">
      {resultText}
    </span>
  {/if}
</div>

<style>
  .hielo-text-filter {
    display: flex;
    align-items: center;
    gap: var(--hielo-space-3);
    flex: 1 1 14rem;
  }

  .hielo-text-filter__input {
    flex: 1;
    min-width: 8rem;
    height: var(--hielo-control-height);
    padding: 0 var(--hielo-space-3);
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-surface);
    color: var(--hielo-color-text);
    font: inherit;
  }

  .hielo-text-filter__input[data-explicit-clear]::-webkit-search-cancel-button {
    display: none;
  }

  .hielo-text-filter__input:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 1px;
  }

  .hielo-text-filter__input:disabled {
    color: var(--hielo-color-text-secondary);
  }

  .hielo-text-filter__count {
    color: var(--hielo-color-text-secondary);
    white-space: nowrap;
  }
</style>
