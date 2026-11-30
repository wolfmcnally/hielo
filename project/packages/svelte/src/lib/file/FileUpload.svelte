<!--
  File intake for a form: a dropzone around a file input, then the listed files as removable
  tokens, labelled and described by its FormField. Choosing or dropping adds files (when not
  `multiple`, a new file replaces the one listed); each file shows the declared limit it breaks,
  and one message, announced, says the form cannot be sent until those files are removed. The
  form submits exactly the listed files. Transport is the application's: read `value`, or the
  form's data. A form reset empties the list.
-->
<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import FieldMessage from '../form/FieldMessage.svelte';
  import { useField } from '../form/field.svelte.js';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import { followFormReset } from '../primitives/form-reset.js';
  import FileDropzone from './FileDropzone.svelte';
  import FilePicker, { holdFiles } from './FilePicker.svelte';
  import FileTokenGroup from './FileTokenGroup.svelte';
  import { fileErrors } from './limits.js';

  let {
    value = $bindable([]),
    name,
    accept,
    multiple = false,
    maxSize,
    maxFiles,
    showSize,
    showLastModified,
    showThumbnail,
    tokenAlignment,
    tokenLimit,
    fileError,
    fileWarning,
    warning,
    disabled = false,
    required = false,
    class: className,
    onchange,
  }: {
    /** The listed files. Bindable. */
    value?: File[] | undefined;
    name?: string | undefined;
    /** The `accept` list; dropped files are checked against it too. */
    accept?: string | undefined;
    multiple?: boolean | undefined;
    /** The largest accepted file, in bytes. */
    maxSize?: number | undefined;
    /** How many files may be listed, when `multiple`; one otherwise. */
    maxFiles?: number | undefined;
    /** Shows the localized file size. Defaults to true. */
    showSize?: boolean | undefined;
    /** Shows each file's last-modified date and time in the current locale, in UTC. */
    showLastModified?: boolean | undefined;
    /** Displays thumbnails for supported image files in the token list. */
    showThumbnail?: boolean | undefined;
    /** Layout of the file tokens. Defaults to horizontal with wrapping. */
    tokenAlignment?: ComponentProps<typeof FileTokenGroup>['alignment'];
    /** How many file tokens show before expansion. Defaults to all and does not limit the files. */
    tokenLimit?: number | undefined;
    /** Application error for a listed file. Limit errors take precedence. Display only. */
    fileError?: ((file: File) => string | undefined) | undefined;
    /** Optional advisory text for a listed file. Warnings do not affect validity. */
    fileWarning?: ((file: File) => string | undefined) | undefined;
    /** Advisory message for the upload as a whole. It does not affect validity. */
    warning?: string | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    class?: string | undefined;
    /** Called once per change of the list, with the new list. */
    onchange?: ((files: File[]) => void) | undefined;
  } = $props();

  const field = useField('FileUpload', 'single');
  const id = $props.id();
  const locale = useHieloLocale();
  let input = $state<HTMLInputElement>();

  const errorsOf = (files: readonly File[]) =>
    fileErrors(
      files,
      { accept, maxSize, maxFiles: multiple ? maxFiles : 1 },
      locale.messages.files,
      locale.format,
    );
  const overLimits = (errors: readonly (string | undefined)[]) =>
    errors.some(Boolean) ? locale.messages.files.overLimits : undefined;
  const errors = $derived(errorsOf(value));
  const summary = $derived(overLimits(errors));
  const tokenErrors = $derived(
    fileError ? value.map((file, index) => errors[index] ?? fileError?.(file)) : errors,
  );

  // What the form would submit, and whether it may: the input's files and validity.
  function sync(files: readonly File[], message: string | undefined) {
    if (input) {
      holdFiles(input, files);
      input.setCustomValidity(message ?? '');
    }
  }

  // A caller's write, or a reset, reaches the input; a change of this component's own is synced
  // before it is announced, below.
  $effect(() => sync(value, summary));

  function list(files: File[]) {
    value = files;
    sync(files, overLimits(errorsOf(files)));
    onchange?.(files);
  }

  // A pick that comes back empty (a dismissed picker may clear the input) leaves the list as it
  // was, and the input is made to hold it again.
  function add(files: File[]) {
    if (files.length === 0) {
      sync(value, summary);
    } else {
      list(multiple ? [...value, ...files] : files.slice(-1));
    }
  }
</script>

<div
  class={['hielo-file-upload', className]}
  {@attach followFormReset(() => {
    value = [];
  })}
>
  <FileDropzone ondrop={add} {disabled}>
    <FilePicker
      bind:input
      {name}
      {accept}
      {multiple}
      {disabled}
      {required}
      invalid={summary !== undefined}
      describedBy="{id}-limits"
      onpick={add}
    />
    <span>{locale.messages.files.orDropFiles}</span>
  </FileDropzone>
  <FieldMessage id="{id}-limits" error={summary} warning={field.invalid ? undefined : warning} />
  <FileTokenGroup
    files={value}
    errors={tokenErrors}
    {fileWarning}
    {showSize}
    {showLastModified}
    {showThumbnail}
    alignment={tokenAlignment}
    limit={tokenLimit}
    {disabled}
    returnFocus={() => input}
    onremove={(index) => list(value.filter((_, at) => at !== index))}
  />
</div>

<style>
  .hielo-file-upload {
    display: flex;
    flex-direction: column;
    gap: var(--hielo-space-2);
  }
</style>
