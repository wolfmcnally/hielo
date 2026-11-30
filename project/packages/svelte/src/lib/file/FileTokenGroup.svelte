<!--
  Files as removable tokens, on the shared token list: each shows its name, size by default, optional
  last-modified date and time, an optional image thumbnail, and any error or warning. The text describes the
  file's remove button. Removal is the caller's: `onremove` gives the file's index and the caller
  removes it from `files`.
-->
<script lang="ts" module>
  // A token's id must outlive a removal before it, so it follows the File, not its place; the
  // same File listed again is told apart by its occurrence.
  const ids = new WeakMap<File, number>();
  let next = 0;
  const idOf = (file: File) => {
    if (!ids.has(file)) {
      ids.set(file, next++);
    }
    return ids.get(file)!;
  };
</script>

<script lang="ts">
  import type { Attachment } from 'svelte/attachments';

  import TokenList from '../tokens/TokenList.svelte';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import Icon from '../primitives/Icon.svelte';

  let {
    files,
    errors = [],
    fileWarning,
    label,
    alignment,
    limit,
    showSize = true,
    showLastModified = false,
    showThumbnail = false,
    disabled = false,
    readonly = false,
    returnFocus,
    onremove,
    class: className,
  }: {
    files: readonly File[];
    /** Each file's error, by index; a file without one is fine. */
    errors?: readonly (string | undefined)[] | undefined;
    /** Optional advisory text for a file that has no error. */
    fileWarning?: ((file: File) => string | undefined) | undefined;
    /** The list's accessible name; "Files" when not given. */
    label?: string | undefined;
    /** How tokens are arranged. Defaults to horizontal. */
    alignment?: 'horizontal' | 'vertical' | undefined;
    /** How many files show before the show-more toggle; all when not given. */
    limit?: number | undefined;
    /** Shows the localized file size. Defaults to true. */
    showSize?: boolean | undefined;
    /** Shows each file's last-modified date and time in the current locale, in UTC. */
    showLastModified?: boolean | undefined;
    /** Displays a decorative thumbnail for supported image files. */
    showThumbnail?: boolean | undefined;
    /** No file can be removed. */
    disabled?: boolean | undefined;
    /** Keep remove controls focusable without allowing removal. */
    readonly?: boolean | undefined;
    /** Where focus goes when the last file is removed. */
    returnFocus?: (() => HTMLElement | undefined) | undefined;
    onremove: (index: number) => void;
    class?: string | undefined;
  } = $props();

  const imageTypes = new Set(['image/avif', 'image/gif', 'image/jpeg', 'image/png', 'image/webp']);

  // TokenList mounts previews only for the visible tokens. The attachment owns the object URL.
  function attachThumbnail(file: File): Attachment<HTMLImageElement> {
    return (image) => {
      let url: string | undefined = URL.createObjectURL(file);
      function release() {
        if (url !== undefined) {
          URL.revokeObjectURL(url);
          url = undefined;
        }
      }
      image.onload = () => {
        image.hidden = false;
      };
      image.onerror = release;
      image.src = url;
      return () => {
        image.onload = null;
        image.onerror = null;
        image.hidden = true;
        image.removeAttribute('src');
        release();
      };
    };
  }

  const locale = useHieloLocale();
  const items = $derived.by(() => {
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- a tally rebuilt with the derived items
    const nameCounts = new Map<string, number>();
    for (const { name } of files) {
      nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
    }

    return files.map((file, index) => ({
      id: `${idOf(file)}.${files.slice(0, index).filter((other) => other === file).length}`,
      index,
      name: file.name,
      // Give Token's localized remove action a distinct name even when a match is hidden.
      label:
        (nameCounts.get(file.name) ?? 0) > 1
          ? `${file.name} (${locale.format.number(index + 1)})`
          : file.name,
      size: showSize ? locale.format.fileSize(file.size) : undefined,
      modified: showLastModified ? locale.format.date(new Date(file.lastModified)) : undefined,
      error: errors[index],
      warning: errors[index] ? undefined : fileWarning?.(file),
      thumbnail: showThumbnail && imageTypes.has(file.type) ? file : undefined,
    }));
  });
</script>

<TokenList
  {items}
  label={label ?? locale.messages.files.list}
  {alignment}
  {limit}
  {disabled}
  {readonly}
  {returnFocus}
  class={className}
  ondismiss={(id) => onremove(items.find((item) => item.id === id)!.index)}
>
  {#snippet content(item)}
    {@const thumbnail = item.thumbnail}
    {@const severity = item.error ? 'error' : item.warning ? 'warning' : undefined}
    {#if thumbnail}
      <img class="hielo-file-token__thumbnail" alt="" hidden {@attach attachThumbnail(thumbnail)} />
    {/if}
    <span class="hielo-file-token__name">{item.name}</span>
    {#if item.size !== undefined}
      <span class="hielo-file-token__size">{item.size}</span>
    {/if}
    {#if item.modified}
      <span class="hielo-file-token__modified">{item.modified}</span>
    {/if}
    {#if severity}
      <span
        class="hielo-file-token__message"
        class:hielo-file-token__error={severity === 'error'}
        class:hielo-file-token__warning={severity === 'warning'}
      >
        <Icon name={severity} ariaLabel={locale.messages.fields[severity]} />
        {item.error || item.warning}
      </span>
    {/if}
  {/snippet}
</TokenList>

<style>
  .hielo-file-token__thumbnail {
    inline-size: 2rem;
    block-size: 2rem;
    object-fit: contain;
  }

  .hielo-file-token__size,
  .hielo-file-token__modified {
    color: var(--hielo-color-text-secondary);
    font-size: var(--hielo-font-size-1);
  }

  .hielo-file-token__message {
    display: inline-flex;
    align-items: baseline;
    gap: var(--hielo-space-1);
    font-size: var(--hielo-font-size-1);
  }

  .hielo-file-token__error {
    color: var(--hielo-color-status-error);
  }

  .hielo-file-token__warning {
    color: var(--hielo-color-status-warning);
  }
</style>
