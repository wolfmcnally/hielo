<!--
  A native multi-line text area, labelled and described by its FormField. Every native textarea
  attribute passes through, spellcheck included; the field owns the id and the ARIA wiring. The
  user can drag its height by default, nothing with resize 'none', and its width too with
  'horizontal' or 'both', which start at the native cols width. It is never wider than its field,
  and a size the user dragged stays when resize changes. A form reset restores the value it started
  with.
-->
<script lang="ts">
  import type { HTMLTextareaAttributes } from 'svelte/elements';

  import { useField } from './field.svelte.js';

  let {
    value = $bindable(''),
    rows = 3,
    resize = 'vertical',
    class: className,
    ...rest
  }: Omit<
    HTMLTextareaAttributes,
    'id' | 'value' | 'defaultValue' | 'class' | 'aria-describedby' | 'aria-invalid'
  > & {
    /** The field names the control; a name of the caller's own would replace its label. */
    'aria-label'?: never;
    'aria-labelledby'?: never;
    value?: string | undefined;
    rows?: number | undefined;
    /**
     * Which way the user may drag the size: 'none' keeps the rows height; 'horizontal' and 'both'
     * start at the cols width and grow at most to the field's width.
     */
    resize?: 'vertical' | 'none' | 'horizontal' | 'both' | undefined;
    class?: string | undefined;
  } = $props();

  const field = useField('Textarea', 'single');
  const initial = value;
</script>

<textarea
  {...rest}
  {rows}
  class={[
    'hielo-textarea',
    resize === 'none' && 'hielo-textarea--fixed',
    (resize === 'horizontal' || resize === 'both') && `hielo-textarea--${resize}`,
    className,
  ]}
  id={field.controlId}
  aria-label={undefined}
  aria-labelledby={undefined}
  aria-describedby={field.describedBy}
  aria-invalid={field.invalid || undefined}
  defaultValue={initial}
  bind:value></textarea>

<style>
  .hielo-textarea {
    box-sizing: border-box;
    width: 100%;
    /* A width the user dragged stays if resize changes later, still within the field. */
    max-width: 100%;
    padding: var(--hielo-space-1) var(--hielo-space-2);
    resize: vertical;
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-background);
    color: var(--hielo-color-text);
    font: inherit;
  }

  .hielo-textarea--fixed {
    resize: none;
  }

  /* Sideways resizing starts at the cols width, so there is room to grow, up to the field. */
  .hielo-textarea--horizontal,
  .hielo-textarea--both {
    width: auto;
  }

  .hielo-textarea--horizontal {
    resize: horizontal;
  }

  .hielo-textarea--both {
    resize: both;
  }

  .hielo-textarea:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 1px;
  }

  .hielo-textarea[aria-invalid='true'] {
    border-color: var(--hielo-color-status-error);
  }

  .hielo-textarea:disabled {
    color: var(--hielo-color-text-secondary);
    background: var(--hielo-color-surface);
  }
</style>
