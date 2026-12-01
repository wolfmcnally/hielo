<!--
  The keyboard (and pointer) way to move resources under another parent: a modal dialog with
  a tree of the destinations whose ancestry is known, in which refused destinations stay
  visible with their reason. The resources being moved are fixed when the dialog opens. Hielo
  validates the hierarchy (no cycles); the application decides its own rules through
  `canMove` and performs the move in `onMove`.
-->
<script lang="ts" generics="T">
  import type {
    ResourceId,
    ResourceRecord,
    ResourceSource,
    SelectionState,
  } from '@wolfmcnally/hielo-core';

  import {
    destinationIds,
    moveDestinationSource,
    moveEvidence,
    moveRefusal,
  } from '../hierarchy/rearrange.js';
  import { useHieloLocale } from '../locale/context.svelte.js';

  import Button from '../primitives/Button.svelte';
  import Dialog from '../primitives/Dialog.svelte';
  import { createResourceCollection } from '../state/collection.svelte.js';
  import ResourceTree from './TreeBody.svelte';

  let {
    open = $bindable(false),
    label,
    records,
    source,
    ids,
    itemLabel,
    isDestination,
    canMove,
    onMove,
    onDismiss,
    returnFocus,
  }: {
    open?: boolean | undefined;
    /** The dialog's heading; the catalogue's "Move" by default. */
    label?: string | undefined;
    /** The current hierarchy evidence: the collection's loaded records. */
    records: readonly ResourceRecord<T>[];
    /** An optional destination source, loaded one sibling listing at a time while open. */
    source?: ResourceSource<T> | undefined;
    /** The resources to move; read when the dialog opens. */
    ids: readonly ResourceId[];
    itemLabel: (record: ResourceRecord<T>) => string;
    /** Whether a resource can hold children, and so be offered as a destination. */
    isDestination: (record: ResourceRecord<T>) => boolean;
    /** The application's own rules: `true`, or why the destination is refused. */
    canMove?:
      ((ids: readonly ResourceId[], target: ResourceId | null) => true | string) | undefined;
    /** Called with the snapshotted ids and the chosen parent (`null`: the top level). */
    onMove: (ids: readonly ResourceId[], target: ResourceId | null) => void;
    onDismiss?: (() => void) | undefined;
    returnFocus?: (() => HTMLElement | null | undefined) | undefined;
  } = $props();

  const id = $props.id();
  const locale = useHieloLocale();
  const t = $derived(locale.messages.rearranging);
  let moving = $state<readonly ResourceId[]>([]);
  let choice = $state<
    | { readonly kind: 'none' }
    | { readonly kind: 'top' }
    | { readonly kind: 'resource'; readonly id: ResourceId }
  >({ kind: 'none' });
  const selected = $derived<SelectionState>({
    selected: new Set(choice.kind === 'resource' ? [choice.id] : []),
  });
  let wasOpen = false;
  let previousSource: ResourceSource<T> | undefined;
  $effect.pre(() => {
    if (open && !wasOpen) {
      moving = [...ids];
    }
    if (open && (!wasOpen || source !== previousSource)) {
      choice = { kind: 'none' };
    }
    wasOpen = open;
    previousSource = source;
  });

  const selectionOptions = {
    selection: { mode: 'single' as const },
    selected: { value: () => selected },
    onSelectionChange: (next: SelectionState) => {
      const [first] = next.selected;
      choice = first === undefined ? { kind: 'none' } : { kind: 'resource', id: first };
    },
  };
  const localCollection = createResourceCollection<T>({
    ...selectionOptions,
    local: {
      records: () => records.filter((record) => destinationSet.has(record.id)),
      access: { searchable: () => [], property: () => undefined },
      columns: {},
    },
    isDisabled: (id) => refusal(id) !== undefined,
  });
  const remoteCollection = $derived(
    open && source !== undefined
      ? createResourceCollection<T>({
          ...selectionOptions,
          source: moveDestinationSource(source, () => t.unverifiable),
          isDisabled: (id) => refusal(id) !== undefined,
        })
      : undefined,
  );
  const collection = $derived(source === undefined ? localCollection : remoteCollection);
  const loaded = $derived(remoteCollection?.currentRecords() ?? []);
  const evidence = $derived(source === undefined ? records : moveEvidence(records, loaded, moving));
  // The shared rule: the drag path in the tree and the treegrid asks the same questions.
  const destinationSet = $derived.by(() => {
    const known = destinationIds(evidence, isDestination);
    return source === undefined
      ? known
      : new Set(loaded.filter((record) => known.has(record.id)).map((record) => record.id));
  });
  function refusal(target: ResourceId | null): string | undefined {
    return moveRefusal(evidence, moving, target, { isDestination, canMove }, t, destinationSet);
  }
  const topRefusal = $derived(refusal(null));
  const target = $derived(
    choice.kind === 'top' ? null : choice.kind === 'resource' ? choice.id : undefined,
  );
  // One check for the button and for submission: the choice is still an offered destination
  // and nothing refuses it now.
  function choiceRefusal(chosen: ResourceId | null | undefined): string | undefined {
    if (chosen === undefined) {
      return t.chooseDestination;
    }
    if (chosen !== null && !destinationSet.has(chosen)) {
      return t.noLongerDestination;
    }
    return refusal(chosen);
  }
  const valid = $derived(choiceRefusal(target) === undefined);

  function submit() {
    // Revalidate against the hierarchy as it is now.
    if (target === undefined || choiceRefusal(target) !== undefined) {
      return;
    }
    onMove(moving, target);
  }
</script>

<Dialog bind:open header={label ?? t.dialogTitle} {returnFocus} onDismiss={() => onDismiss?.()}>
  <div class="hielo-move">
    <label class="hielo-move__top">
      <input
        type="radio"
        name="{id}-destination"
        checked={choice.kind === 'top'}
        disabled={topRefusal !== undefined}
        aria-describedby={topRefusal === undefined ? undefined : `${id}-top-reason`}
        onchange={() => (choice = { kind: 'top' })}
      />
      {t.topLevelOption}
      {#if topRefusal !== undefined}
        <span class="hielo-move__reason" id="{id}-top-reason">{topRefusal}</span>
      {/if}
    </label>
    {#if collection !== undefined}
      {#key collection}
        <ResourceTree
          label={t.destinations}
          {collection}
          {itemLabel}
          itemDisabledReason={(record) => refusal(record.id)}
        />
      {/key}
    {/if}
  </div>
  {#snippet footer()}
    <Button
      onclick={() => {
        open = false;
        onDismiss?.();
      }}
    >
      {locale.messages.dialogs.cancel}
    </Button>
    <Button
      variant="primary"
      disabled={!valid}
      disabledReason={t.chooseDestination}
      onclick={submit}
    >
      {t.moveButton}
    </Button>
  {/snippet}
</Dialog>

<style>
  .hielo-move {
    display: flex;
    flex-direction: column;
    gap: var(--hielo-space-4);
  }

  .hielo-move__top {
    display: flex;
    align-items: center;
    gap: var(--hielo-space-3);
  }

  .hielo-move__reason {
    color: var(--hielo-color-text-secondary);
  }
</style>
