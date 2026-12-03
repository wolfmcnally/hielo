<!--
  The token list behind TokenGroup and FileTokenGroup: tokens with dismiss buttons, a display
  limit behind a show-more toggle, and focus after removal. Dismissal is a request: `ondismiss`
  names the token and the caller removes it from `items`. Once it is gone, if focus went with
  it, focus moves to the next enabled dismiss button shown, else the previous one, else the
  toggle, else `returnFocus`. Ids are unique and stable; labels may repeat.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';

  import type { TokenItem } from './Token.svelte';

  export interface TokenListProps<T extends TokenItem> {
    items: readonly T[];
    /** The list's accessible name. */
    label: string;
    /** How tokens are arranged. */
    alignment?: 'horizontal' | 'vertical' | undefined;
    /** Adds space around both the tokens and the show-more toggle. Off by default. */
    outerPadding?: boolean | undefined;
    /** How many tokens show before the show-more toggle; all when not given. Display only. */
    limit?: number | undefined;
    /** No token can be dismissed. */
    disabled?: boolean | undefined;
    /** Dismiss buttons remain focusable but cannot remove tokens. */
    readonly?: boolean | undefined;
    /** A token's own content, replacing its label and description. */
    content?: Snippet<[T]> | undefined;
    /** Where focus goes when no token or toggle is left to take it. */
    returnFocus?: (() => HTMLElement | undefined) | undefined;
    ondismiss: (id: string) => void;
    class?: string | undefined;
  }
</script>

<script lang="ts" generics="T extends TokenItem">
  import { tick } from 'svelte';

  import { useHieloLocale } from '../locale/context.svelte.js';
  import '../primitives/no-select.css';
  import Token from './Token.svelte';

  let {
    items,
    label,
    alignment = 'horizontal',
    outerPadding = false,
    limit,
    disabled = false,
    readonly = false,
    content,
    returnFocus,
    ondismiss,
    class: className,
  }: TokenListProps<T> = $props();

  const locale = useHieloLocale();
  const t = $derived(locale.messages.choice);
  let group = $state<HTMLElement>();
  let expanded = $state(false);
  const shown = $derived(
    limit === undefined || expanded ? items : items.slice(0, Math.max(0, limit)),
  );
  const hidden = $derived(items.length - shown.length);

  // The dismissed token and where it was shown, until the caller removes it.
  let pending: { id: string; at: number } | undefined;
  $effect(() => {
    const ids = items.map((item) => item.id);
    if (pending === undefined || ids.includes(pending.id)) {
      return;
    }
    const { at } = pending;
    pending = undefined;
    void tick().then(() => {
      const active = group?.ownerDocument.activeElement;
      if (active && active !== group?.ownerDocument.body) {
        return; // The user has moved on.
      }
      const buttons = [
        ...(group?.querySelectorAll<HTMLButtonElement>('[data-token-dismiss]') ?? []),
      ];
      const enabled = (b: HTMLButtonElement) =>
        !b.disabled && b.getAttribute('aria-disabled') !== 'true';
      const next =
        buttons.slice(at).find(enabled) ??
        buttons.slice(0, at).reverse().find(enabled) ??
        group?.querySelector<HTMLElement>('.hielo-token-list__toggle') ??
        returnFocus?.();
      next?.focus();
    });
  });

  function dismiss(item: T, at: number) {
    // Focus follows only a dismissal made from the token's own focused button.
    const owned = group?.contains(group.ownerDocument.activeElement) ?? false;
    pending = owned ? { id: item.id, at } : undefined;
    ondismiss(item.id);
  }
</script>

<div
  class={[
    'hielo-token-list',
    alignment === 'vertical' && 'hielo-token-list--vertical',
    outerPadding && 'hielo-token-list--padded',
    className,
  ]}
  bind:this={group}
>
  {#if items.length > 0}
    <ul class="hielo-token-list__items" aria-label={label}>
      {#each shown as item, at (item.id)}
        <Token {item} {disabled} {readonly} {content} ondismiss={() => dismiss(item, at)} />
      {/each}
    </ul>
  {/if}
  {#if limit !== undefined && items.length > limit}
    <button
      type="button"
      class="hielo-token-list__toggle hielo-no-select"
      aria-expanded={expanded ? 'true' : 'false'}
      onclick={() => (expanded = !expanded)}
    >
      {expanded
        ? t.showFewer
        : t.showMore({ count: hidden, countText: locale.format.number(hidden) })}
    </button>
  {/if}
</div>

<style>
  .hielo-token-list {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hielo-space-2);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
  }

  .hielo-token-list--padded {
    padding: var(--hielo-space-2);
  }

  .hielo-token-list:empty {
    display: none;
  }

  .hielo-token-list__items {
    display: flex;
    flex-wrap: wrap;
    gap: var(--hielo-space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .hielo-token-list--vertical,
  .hielo-token-list--vertical .hielo-token-list__items {
    flex-flow: column nowrap;
    align-items: flex-start;
  }

  .hielo-token-list--vertical .hielo-token-list__items {
    max-inline-size: 100%;
  }

  .hielo-token-list__toggle {
    padding: 0;
    border: 0;
    background: none;
    color: var(--hielo-color-accent);
    font: inherit;
    cursor: pointer;
  }

  .hielo-token-list__toggle:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }
</style>
