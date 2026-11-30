<!--
  The native file input that FileInput and FileUpload share, labelled and described by its
  FormField and drawn as a button. The input itself lies, transparent, over the button's face,
  so a click, Space, Enter or the field's label opens the platform's picker, with or without
  scripts, and a native form submits its files. The caller owns the files; this has no state.
  Internal.
-->
<script lang="ts" module>
  /** Makes `input` hold exactly `files`, so a native submission sends what is listed. */
  export function holdFiles(input: HTMLInputElement, files: readonly File[]): void {
    const held = input.files ?? [];
    if (held.length === files.length && files.every((file, i) => held[i] === file)) {
      return;
    }
    const transfer = new DataTransfer();
    for (const file of files) {
      transfer.items.add(file);
    }
    input.files = transfer.files;
  }
</script>

<script lang="ts">
  import { useField } from '../form/field.svelte.js';
  import { useHieloLocale } from '../locale/context.svelte.js';

  let {
    input = $bindable(),
    name,
    accept,
    triggerText,
    multiple = false,
    disabled = false,
    required = false,
    invalid = false,
    describedBy,
    onpick,
  }: {
    input?: HTMLInputElement | undefined;
    name?: string | undefined;
    accept?: string | undefined;
    triggerText?: string | undefined;
    multiple?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    /** Invalid for the caller's own reason, besides the field's error. */
    invalid?: boolean | undefined;
    /** Ids describing the input after the field's own. */
    describedBy?: string | undefined;
    /** The files just picked: a copy, which the input will hold until the caller writes. */
    onpick: (picked: File[]) => void;
  } = $props();

  const field = useField('FileInput', 'single');
  const locale = useHieloLocale();
  const triggerId = $props.id();
  const customText = $derived(triggerText?.trim() || undefined);
  const description = $derived(
    [field.describedBy, describedBy].filter(Boolean).join(' ') || undefined,
  );
</script>

<span class="hielo-file-picker">
  <input
    bind:this={input}
    type="file"
    class="hielo-file-picker__native"
    id={field.controlId}
    {name}
    {accept}
    {multiple}
    {disabled}
    {required}
    aria-labelledby={customText === undefined ? undefined : `${field.labelId} ${triggerId}`}
    aria-describedby={description}
    aria-invalid={field.invalid || invalid || undefined}
    onchange={() => onpick([...(input?.files ?? [])])}
  />
  <span
    class="hielo-file-picker__face"
    id={customText === undefined ? undefined : triggerId}
    aria-hidden="true"
  >
    {customText ??
      (multiple ? locale.messages.files.chooseFiles : locale.messages.files.chooseFile)}
  </span>
</span>

<style>
  .hielo-file-picker {
    color-scheme: var(--hielo-color-scheme);
    position: relative;
    display: inline-flex;
    width: fit-content;
  }

  /* Over the face, the whole of it, invisible but focusable and clickable. */
  .hielo-file-picker__native {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  .hielo-file-picker__native:disabled {
    cursor: default;
  }

  .hielo-file-picker__face {
    display: inline-flex;
    align-items: center;
    min-height: var(--hielo-control-height);
    padding: 0 var(--hielo-space-5);
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-2);
    background: var(--hielo-color-surface);
    color: var(--hielo-color-text);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    font-weight: var(--hielo-font-weight-strong);
    line-height: var(--hielo-line-height);
  }

  .hielo-file-picker:hover:not(:has(:disabled)) .hielo-file-picker__face {
    background: var(--hielo-color-surface-hover);
  }

  .hielo-file-picker:has(:focus-visible) .hielo-file-picker__face {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }

  .hielo-file-picker:has([aria-invalid='true']) .hielo-file-picker__face {
    border-color: var(--hielo-color-status-error);
  }

  .hielo-file-picker:has(:disabled) .hielo-file-picker__face {
    border-color: var(--hielo-color-border);
    color: var(--hielo-color-text-secondary);
  }
</style>
