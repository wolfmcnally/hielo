<!--
  A native file input, labelled and described by its FormField and drawn as a button: a click,
  Space, Enter or the field's label opens the platform's picker, with or without scripts, and a
  native form submits the files it holds, whose names show beside it. Picking replaces them, as
  the platform does; writing `files` replaces them too. A form reset empties it.
-->
<script lang="ts">
  import { followFormReset } from '../primitives/form-reset.js';
  import FilePicker, { holdFiles } from './FilePicker.svelte';

  let {
    files = $bindable([]),
    name,
    accept,
    triggerText,
    multiple = false,
    disabled = false,
    required = false,
    class: className,
    onchange,
  }: {
    /** The files the input holds. Bindable; writing it replaces them. */
    files?: File[] | undefined;
    name?: string | undefined;
    /** The native `accept` list, which the platform's picker filters by. */
    accept?: string | undefined;
    /** Visible text for the picker trigger; defaults to the localized choose-file text. */
    triggerText?: string | undefined;
    multiple?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    class?: string | undefined;
    /** Called once per pick, with the files picked. */
    onchange?: ((files: File[]) => void) | undefined;
  } = $props();

  let input = $state<HTMLInputElement>();

  // A caller's write reaches the input; a pick is already there.
  $effect(() => {
    if (input) {
      holdFiles(input, files);
    }
  });

  function pick(picked: File[]) {
    files = picked;
    onchange?.(picked);
  }
</script>

<span
  class={['hielo-file-input', className]}
  {@attach followFormReset(() => {
    files = [];
  })}
>
  <FilePicker
    bind:input
    {name}
    {accept}
    {triggerText}
    {multiple}
    {disabled}
    {required}
    onpick={pick}
  />
  {#if files.length > 0}
    <span class="hielo-file-input__chosen">{files.map((file) => file.name).join(', ')}</span>
  {/if}
</span>

<style>
  .hielo-file-input {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hielo-space-2);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    overflow-wrap: anywhere;
  }
</style>
