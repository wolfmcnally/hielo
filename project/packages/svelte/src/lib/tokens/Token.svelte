<!--
  One token in a token list: its content (the label and description, or the list's own
  snippet) and a dismiss button named for the token and described by its content. Removal is
  the list's.
-->
<script lang="ts" module>
  /** One token: its identity, what it shows, and whether it can be dismissed. */
  export interface TokenItem {
    id: string;
    label: string;
    description?: string | undefined;
    disabled?: boolean | undefined;
  }
</script>

<script lang="ts" generics="T extends TokenItem">
  import type { Snippet } from 'svelte';

  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import Icon from '../primitives/Icon.svelte';

  let {
    item,
    disabled = false,
    readonly = false,
    content,
    ondismiss,
  }: {
    item: T;
    /** Every dismiss in the list is unavailable. */
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    /** Replaces the label and description. */
    content?: Snippet<[T]> | undefined;
    ondismiss: () => void;
  } = $props();

  const id = $props.id();
  const locale = useHieloLocale();
</script>

<li class={['hielo-token', item.disabled && 'hielo-token--disabled']}>
  <span class="hielo-token__content" id="{id}-content">
    {#if content}
      {@render content(item)}
    {:else}
      <span class="hielo-token__label">{item.label}</span>
      {#if item.description}<span class="hielo-token__description">{item.description}</span>{/if}
    {/if}
  </span>
  <Button
    variant="icon"
    data-token-dismiss=""
    ariaLabel={locale.messages.choice.removeToken({ label: item.label })}
    aria-describedby="{id}-content"
    disabled={disabled || item.disabled}
    aria-disabled={readonly && !disabled && !item.disabled ? 'true' : undefined}
    onclick={readonly ? undefined : ondismiss}
  >
    {#snippet icon()}<Icon name="close" />{/snippet}
  </Button>
</li>

<style>
  .hielo-token {
    display: inline-flex;
    align-items: center;
    gap: var(--hielo-space-2);
    max-width: 100%;
    padding: var(--hielo-space-1) var(--hielo-space-1) var(--hielo-space-1) var(--hielo-space-3);
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-2);
    background: var(--hielo-color-surface);
    color: var(--hielo-color-text);
  }

  .hielo-token--disabled {
    color: var(--hielo-color-text-secondary);
  }

  .hielo-token__content {
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .hielo-token__description {
    color: var(--hielo-color-text-secondary);
    font-size: var(--hielo-font-size-1);
  }
</style>
