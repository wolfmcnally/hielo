<!--
  The error or warning of a field or form: one region that is always present, so a new message
  is announced once, politely, when it appears or changes, and an unchanged one is not repeated.
  The icon has an accessible name, by default the localized Error or Warning.
-->
<script lang="ts">
  import { useHieloLocale } from '../locale/context.svelte.js';
  import Icon from '../primitives/Icon.svelte';

  let {
    id,
    error,
    errorIconAriaLabel,
    warning,
  }: {
    id: string;
    error?: string | undefined;
    errorIconAriaLabel?: string | undefined;
    warning?: string | undefined;
  } = $props();

  const locale = useHieloLocale();
  const kind = $derived(error ? 'error' : warning ? 'warning' : undefined);
</script>

<div {id} class="hielo-field-message" aria-live="polite" aria-atomic="true">
  {#if kind}
    <span class="hielo-field-message__{kind}">
      <Icon
        name={kind}
        ariaLabel={kind === 'error'
          ? errorIconAriaLabel?.trim() || locale.messages.fields.error
          : locale.messages.fields.warning}
      />
      {kind === 'error' ? error : warning}
    </span>
  {/if}
</div>

<style>
  .hielo-field-message {
    font-size: var(--hielo-font-size-1);
  }

  .hielo-field-message > span {
    display: inline-flex;
    align-items: baseline;
    gap: var(--hielo-space-1);
  }

  .hielo-field-message__error {
    color: var(--hielo-color-status-error);
  }

  .hielo-field-message__warning {
    color: var(--hielo-color-status-warning);
  }
</style>
