<!--
  A native form with an optional header, fields, a form-level error, and a row of actions.
  It submits and resets as the platform does, with or without scripts.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLFormAttributes } from 'svelte/elements';

  import FieldMessage from './FieldMessage.svelte';

  let {
    header,
    error,
    errorIconAriaLabel,
    actions,
    secondaryActions,
    class: className,
    children,
    ...rest
  }: Omit<HTMLFormAttributes, 'children' | 'class'> & {
    /** Authored heading and optional related content, above the fields. */
    header?: Snippet | undefined;
    /** A message about the whole form, shown and announced above the actions. */
    error?: string | undefined;
    /** Accessible name for the form error icon. Blank names use the localized default. */
    errorIconAriaLabel?: string | undefined;
    /** The main actions at the inline end of the footer. */
    actions?: Snippet | undefined;
    /** Optional supporting actions at the inline start of the footer. */
    secondaryActions?: Snippet | undefined;
    class?: string | undefined;
    children: Snippet;
  } = $props();

  const id = $props.id();
</script>

<form {...rest} class={['hielo-form', className]}>
  {#if header}<div>{@render header()}</div>{/if}
  {@render children()}
  <FieldMessage id="{id}-error" {error} {errorIconAriaLabel} />
  {#if actions || secondaryActions}
    <div class="hielo-form__actions" class:hielo-form__actions--split={secondaryActions}>
      {#if secondaryActions}
        {#if actions}<div class="hielo-form__primary-actions">{@render actions()}</div>{/if}
        <div class="hielo-form__secondary-actions">{@render secondaryActions()}</div>
      {:else if actions}
        {@render actions()}
      {/if}
    </div>
  {/if}
</form>

<style>
  .hielo-form {
    display: flex;
    flex-direction: column;
    gap: var(--hielo-space-4);
    font-family: var(--hielo-font-family);
  }

  .hielo-form__actions,
  .hielo-form__primary-actions,
  .hielo-form__secondary-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--hielo-space-2);
  }

  .hielo-form__actions,
  .hielo-form__primary-actions {
    justify-content: flex-end;
  }

  .hielo-form__actions--split {
    flex-direction: row-reverse;
    justify-content: flex-start;
  }

  .hielo-form__secondary-actions {
    margin-inline-end: auto;
  }
</style>
