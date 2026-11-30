<!--
  An editable cell: its value and an edit button, or an editor. The table allows one current
  edit: starting another closes this editor, although a save already submitted keeps running.
  Enter submits, Escape or a click outside cancels before submission. A click, not a press:
  closing on press would shrink the row under the pointer, and the click would miss its target. While the
  consumer's submit runs, the editor shows the submitted value read-only. A rejection reopens
  the editor with its message only while this edit is still the current one; otherwise the
  failure is announced and the editor stays closed. An editable table is a grid, so when the
  editor closes the grid returns focus to its cell.
-->
<script lang="ts" generics="T">
  import type { ResourceRecord } from '@wolfmcnally/hielo-core';
  import type { Snippet } from 'svelte';
  import { untrack } from 'svelte';

  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import Icon from '../primitives/Icon.svelte';
  import Spinner from '../primitives/Spinner.svelte';
  import type { ColumnEdit } from './columns.js';

  let {
    record,
    initial,
    edit,
    label,
    current,
    disabled = false,
    disabledReason,
    display,
    onClaim,
    onRelease,
    onBusyChange,
    onAnnounce,
  }: {
    record: ResourceRecord<T>;
    /** The editor's starting text: the raw value, not its formatted display. */
    initial: string;
    edit: ColumnEdit<T>;
    /** "Name of q3.csv": what is edited, for labels. */
    label: string;
    /** Whether this cell holds the table's one current edit. */
    current: boolean;
    /** A row still loading, or a disabled row, cannot be edited. */
    disabled?: boolean | undefined;
    /** Why, for a disabled row; a row still loading says so. */
    disabledReason?: string | undefined;
    display: Snippet;
    onClaim: () => void;
    onRelease: () => void;
    /** A save started (true) or settled (false); the row must stay rendered meanwhile. */
    onBusyChange?: ((busy: boolean) => void) | undefined;
    onAnnounce: (message: string, assertive: boolean) => void;
  } = $props();

  const id = $props.id();
  const locale = useHieloLocale();
  const t = $derived(locale.messages.editing);
  let editing = $state(false);
  let draft = $state('');
  // An application's message as given; the library's fallback worded in the current catalogue.
  let error = $state<string | (() => string)>();
  const shownError = $derived(typeof error === 'function' ? error() : error);
  let submitting = $state(false);
  let form = $state<HTMLFormElement>();
  let field = $state<HTMLInputElement>();
  let sequence = 0;
  let alive = true;
  $effect(() => () => {
    alive = false;
  });

  function start() {
    if (disabled) {
      return;
    }
    draft = initial;
    error = undefined;
    editing = true;
    onClaim();
  }

  function close() {
    editing = false;
    error = undefined;
    onRelease();
  }

  function cancel() {
    if (!submitting) {
      close();
    }
  }

  // Another cell's edit became current: an editor not yet submitted gives way.
  $effect(() => {
    if (!current && editing && !submitting) {
      untrack(() => {
        editing = false;
        error = undefined;
      });
    }
  });

  async function submit() {
    if (submitting) {
      return;
    }
    const invalid = edit.validate?.(draft, record);
    if (invalid !== undefined) {
      error = invalid;
      onAnnounce(invalid, true);
      return;
    }
    const token = ++sequence;
    const value = draft;
    submitting = true;
    error = undefined;
    onBusyChange?.(true);
    try {
      await edit.submit(record, value);
      if (!alive || token !== sequence) {
        return;
      }
      submitting = false;
      close();
      onAnnounce(t.saved({ label }), false);
    } catch (failure) {
      const message =
        failure instanceof Error && failure.message !== '' ? failure.message : () => t.failed;
      onAnnounce(
        t.failedWith({ label, message: typeof message === 'function' ? message() : message }),
        true,
      );
      if (!alive || token !== sequence) {
        return;
      }
      // No longer current: the effect above closes the editor once it is not submitting.
      submitting = false;
      error = message;
      queueMicrotask(() => {
        if (current) {
          field?.focus();
        }
      });
    } finally {
      onBusyChange?.(false);
    }
  }

  // Focus the editor when it opens, and cancel on a click outside it.
  $effect(() => {
    if (!editing || !form) {
      return;
    }
    untrack(() => {
      field?.focus();
      field?.select();
    });
    // Only the user's own clicks: a script's click (the grid starting another edit) is not a
    // click outside, and the table's one current edit closes this editor then anyway.
    const onClick = (event: MouseEvent) => {
      if (event.isTrusted && event.target instanceof Node && !form?.contains(event.target)) {
        cancel();
      }
    };
    const document = form.ownerDocument;
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  });
</script>

{#if editing}
  <!-- Escape anywhere in the editor cancels it. -->
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <form
    bind:this={form}
    class="hielo-edit"
    onsubmit={(event) => {
      event.preventDefault();
      event.stopPropagation();
      void submit();
    }}
    onkeydown={(event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        cancel();
      }
    }}
  >
    <input
      bind:this={field}
      value={draft}
      oninput={(event) => (draft = event.currentTarget.value)}
      class="hielo-edit__input"
      type={edit.input === 'number' ? 'number' : 'text'}
      aria-label={t.edit({ label })}
      aria-invalid={error === undefined ? undefined : 'true'}
      aria-describedby={error === undefined ? undefined : `${id}-error`}
      readonly={submitting}
    />
    {#if submitting}
      <Spinner />
    {/if}
    <Button type="submit" disabled={submitting} ariaLabel={t.saveLabel({ label })}>{t.save}</Button>
    <Button disabled={submitting} ariaLabel={t.cancelLabel({ label })} onclick={cancel}>
      {t.cancel}
    </Button>
    {#if error !== undefined}
      <span class="hielo-edit__error" id="{id}-error">{shownError}</span>
    {/if}
  </form>
{:else}
  <span class="hielo-edit__value">{@render display()}</span>
  <Button
    variant="icon"
    ariaLabel={t.edit({ label })}
    data-grid-edit=""
    {disabled}
    disabledReason={disabledReason ?? t.loading}
    onclick={start}
  >
    {#snippet icon()}<Icon name="edit" />{/snippet}
  </Button>
{/if}

<style>
  .hielo-edit {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hielo-space-2);
  }

  .hielo-edit__input {
    min-width: 6rem;
    flex: 1;
    height: var(--hielo-control-height);
    padding: 0 var(--hielo-space-2);
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-surface);
    color: var(--hielo-color-text);
    font: inherit;
  }

  .hielo-edit__input[aria-invalid='true'] {
    border-color: var(--hielo-color-status-error);
  }

  .hielo-edit__error {
    flex-basis: 100%;
    color: var(--hielo-color-status-error);
    font-size: var(--hielo-font-size-1);
  }

  .hielo-edit__value {
    margin-right: var(--hielo-space-2);
  }
</style>
