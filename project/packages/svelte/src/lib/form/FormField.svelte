<!--
  Labels and describes the one control inside it through the field contract: the label, a
  description, constraint and count text, and an error or warning, with their ids wired to the control.
  Validation is the application's; the field shows the message it is given.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import FieldMessage from './FieldMessage.svelte';
  import SecondaryFieldScope from './SecondaryFieldScope.svelte';
  import { provideField } from './field.svelte.js';

  let {
    label,
    controlId,
    info,
    description,
    constraint,
    characterCountText,
    error,
    warning,
    group = false,
    inlineLabel = false,
    secondaryControl,
    stretch = false,
    class: className,
    children,
  }: {
    /** The visible label, which names the control. */
    label: string;
    /** An explicit ID for the primary control or a RadioGroup or ControlGroup root. */
    controlId?: string | undefined;
    /** Optional help beside the label, outside the control’s accessible name. */
    info?: Snippet | undefined;
    description?: string | undefined;
    /** What the value must be, such as "Up to 63 characters". */
    constraint?: string | undefined;
    /** A character count or remaining allowance, formatted by the application. */
    characterCountText?: string | undefined;
    /** Shown, announced and marks the control invalid. */
    error?: string | undefined;
    /** Shown and announced; the control stays valid. An error takes its place. */
    warning?: string | undefined;
    /** Captions a group control (RadioGroup, ControlGroup) instead of labelling one input. */
    group?: boolean | undefined;
    /** Places the caption beside the controls when the field has enough room. */
    inlineLabel?: boolean | undefined;
    /** Optional adjacent content with its own independent labeling. */
    secondaryControl?: Snippet | undefined;
    /** Stack the primary and secondary controls at full width. */
    stretch?: boolean | undefined;
    class?: string | undefined;
    children: Snippet;
  } = $props();

  const id = $props.id();
  const ids = {
    control: `${id}-control`,
    label: `${id}-label`,
    description: `${id}-description`,
    constraint: `${id}-constraint`,
    characterCount: `${id}-character-count`,
    message: `${id}-message`,
  };
  const resolvedControlId = $derived(controlId || ids.control);
  const describedBy = $derived(
    [
      description && ids.description,
      constraint && ids.constraint,
      characterCountText && ids.characterCount,
      (error || warning) && ids.message,
    ]
      .filter(Boolean)
      .join(' ') || undefined,
  );

  provideField({
    get controlId() {
      return resolvedControlId;
    },
    labelId: ids.label,
    idPrefix: id,
    get describedBy() {
      return describedBy;
    },
    get invalid() {
      return Boolean(error);
    },
    get group() {
      return group;
    },
  });
</script>

{#snippet caption()}
  {#if group}
    <span class="hielo-form-field__label" id={ids.label}>{label}</span>
  {:else}
    <label class="hielo-form-field__label" id={ids.label} for={resolvedControlId}>{label}</label>
  {/if}
{/snippet}

<div class={['hielo-form-field', className]} class:hielo-form-field--inline={inlineLabel}>
  {#if info}
    <div class="hielo-form-field__label-row">
      {@render caption()}
      {@render info()}
    </div>
  {:else}
    {@render caption()}
  {/if}
  {#if description}
    <span class="hielo-form-field__description" id={ids.description}>{description}</span>
  {/if}
  <div
    class:hielo-form-field__controls={secondaryControl !== undefined}
    class:hielo-form-field__controls--stretch={secondaryControl !== undefined && stretch}
    class:hielo-form-field__inline-control={inlineLabel}
  >
    <div class="hielo-form-field__control">{@render children()}</div>
    {#if secondaryControl}
      <div class="hielo-form-field__secondary">
        <SecondaryFieldScope>{@render secondaryControl()}</SecondaryFieldScope>
      </div>
    {/if}
  </div>
  {#if constraint}
    <span class="hielo-form-field__constraint" id={ids.constraint}>{constraint}</span>
  {/if}
  {#if characterCountText}
    <span class="hielo-form-field__character-count" id={ids.characterCount}>
      {characterCountText}
    </span>
  {/if}
  <FieldMessage id={ids.message} {error} {warning} />
</div>

<style>
  .hielo-form-field {
    color-scheme: var(--hielo-color-scheme);
    display: flex;
    flex-direction: column;
    gap: var(--hielo-space-1);
    color: var(--hielo-color-text);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    line-height: var(--hielo-line-height);
  }

  .hielo-form-field--inline {
    flex-flow: row wrap;
    align-items: center;
    column-gap: var(--hielo-space-3);
    overflow-wrap: anywhere;
  }

  .hielo-form-field--inline > :global(*) {
    flex: 0 0 100%;
    min-inline-size: 0;
  }

  .hielo-form-field--inline > :is(.hielo-form-field__label, .hielo-form-field__label-row) {
    flex: 0 1 auto;
    order: -1;
    max-inline-size: 100%;
  }

  .hielo-form-field--inline > .hielo-form-field__inline-control {
    flex: 1 1 var(--hielo-grid-column-min);
    order: -1;
  }

  .hielo-form-field__label-row {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--hielo-space-1);
  }

  .hielo-form-field__controls {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: var(--hielo-space-3);
  }

  .hielo-form-field__controls--stretch {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }

  .hielo-form-field__controls > .hielo-form-field__control {
    flex: 1 1 var(--hielo-grid-column-min);
    min-inline-size: 0;
  }

  .hielo-form-field__secondary {
    min-inline-size: 0;
    max-inline-size: 100%;
  }

  .hielo-form-field__label {
    font-weight: var(--hielo-font-weight-strong);
  }

  .hielo-form-field__description,
  .hielo-form-field__constraint,
  .hielo-form-field__character-count {
    color: var(--hielo-color-text-secondary);
    font-size: var(--hielo-font-size-1);
  }
</style>
