<!--
  An area that takes files dropped on it, around its content. It answers only drags that carry
  files, is marked active while one is over it, and keeps the browser from opening a dropped
  file in place of the page. Dropping needs a pointer: always pair it with a visible FileInput,
  the way to choose the same files by click, touch or keyboard.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import { useHieloLocale } from '../locale/context.svelte.js';

  let {
    ondrop,
    disabled = false,
    class: className,
    children,
  }: {
    /** Called with the files dropped, in their order. */
    ondrop: (files: File[]) => void;
    disabled?: boolean | undefined;
    class?: string | undefined;
    /** The content; "Drop files here" when there is none. */
    children?: Snippet | undefined;
  } = $props();

  const locale = useHieloLocale();
  // Enter and leave fire for every child crossed; the drag is over the area until they balance.
  let depth = $state(0);

  // Only file drags are answered, read only on drop. A disabled area still refuses the drop,
  // so the browser does not open the file in place of the page.
  const carriesFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;

  function enter(event: DragEvent) {
    if (carriesFiles(event)) {
      event.preventDefault();
      if (!disabled) {
        depth += 1;
      }
    }
  }

  function over(event: DragEvent) {
    if (carriesFiles(event)) {
      event.preventDefault();
      event.dataTransfer!.dropEffect = disabled ? 'none' : 'copy';
    }
  }

  function leave(event: DragEvent) {
    if (carriesFiles(event)) {
      depth = Math.max(0, depth - 1);
    }
  }

  function drop(event: DragEvent) {
    if (carriesFiles(event)) {
      event.preventDefault();
      depth = 0;
      if (!disabled) {
        ondrop([...event.dataTransfer!.files]);
      }
    }
  }
</script>

<!-- Dropping is a pointer shortcut with no role to announce; the keyboard way is a FileInput. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class={['hielo-file-dropzone', className]}
  data-active={depth > 0 || undefined}
  ondragenter={enter}
  ondragover={over}
  ondragleave={leave}
  ondrop={drop}
>
  {#if children}
    {@render children()}
  {:else}
    {locale.messages.files.dropFiles}
  {/if}
</div>

<style>
  .hielo-file-dropzone {
    color-scheme: var(--hielo-color-scheme);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--hielo-space-2);
    padding: var(--hielo-space-5);
    border: 2px dashed var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-2);
    color: var(--hielo-color-text-secondary);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
  }

  .hielo-file-dropzone[data-active] {
    border-color: var(--hielo-color-accent);
    background: var(--hielo-color-surface-hover);
  }
</style>
