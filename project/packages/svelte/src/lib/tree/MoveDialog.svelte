<!--
  The keyboard (and pointer) way to move resources under another parent: a modal dialog with
  a tree of the destinations whose ancestry is known, in which refused destinations stay
  visible with their reason. The resources being moved are fixed when the dialog opens. Hielo
  validates the hierarchy (no cycles); the application decides its own rules through
  `canMove` and performs the move in `onMove`.
-->
<script lang="ts" generics="T">
  import { createMoveIndex } from '@wolfmcnally/hielo-core';
  import type {
    ResourceId,
    ResourceRecord,
    ResourceSource,
    SelectionState,
  } from '@wolfmcnally/hielo-core';
  import { untrack } from 'svelte';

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
    initialDestination,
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
    /** The choice on open: top level, a destination id, or a root-to-destination path. */
    initialDestination?: ResourceId | readonly ResourceId[] | null | undefined;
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
  let preset = $state.raw<ResourceId | readonly ResourceId[] | null>();
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- bookkeeping, not state
  const openedForPreset = new Set<ResourceId>();
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- bookkeeping, not state
  const presetCursors = new Set<string>();
  $effect.pre(() => {
    if (open && !wasOpen) {
      moving = [...ids];
      preset =
        typeof initialDestination === 'object' && initialDestination !== null
          ? [...initialDestination]
          : initialDestination;
      openedForPreset.clear();
      presetCursors.clear();
    } else if (!open || source !== previousSource) {
      preset = undefined;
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
      preset = undefined;
      const [first] = next.selected;
      choice = first === undefined ? { kind: 'none' } : { kind: 'resource', id: first };
    },
  };
  const localCollection = $derived(
    open && source === undefined
      ? createResourceCollection<T>({
          ...selectionOptions,
          local: {
            records: () => records.filter((record) => destinationSet.has(record.id)),
            access: { searchable: () => [], property: () => undefined },
            columns: {},
          },
          isDisabled: (id) => refusal(id) !== undefined,
        })
      : undefined,
  );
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
  const evidence = $derived(
    !open ? [] : source === undefined ? records : moveEvidence(records, loaded, moving),
  );
  const moveIndex = $derived(open ? createMoveIndex(evidence) : undefined);
  // The shared rule: the drag path in the tree and the treegrid asks the same questions.
  const destinationSet = $derived.by((): ReadonlySet<ResourceId> => {
    if (!open) {
      return new Set<ResourceId>();
    }
    const known = destinationIds(evidence, isDestination);
    return source === undefined
      ? known
      : new Set(loaded.filter((record) => known.has(record.id)).map((record) => record.id));
  });
  function refusal(target: ResourceId | null): string | undefined {
    return moveRefusal(
      evidence,
      moving,
      target,
      { isDestination, canMove },
      t,
      destinationSet,
      moveIndex,
    );
  }
  const topRefusal = $derived(open ? refusal(null) : undefined);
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

  $effect(() => {
    if (!open || preset === undefined || collection === undefined) {
      return;
    }
    if (preset === null) {
      if (choiceRefusal(null) === undefined) choice = { kind: 'top' };
      preset = undefined;
      return;
    }

    // Resolve a local id through already known records. A lazy source needs a path to a
    // nested target so opening this dialog does not discover destinations by trial and error.
    let path: readonly ResourceId[] = typeof preset === 'string' ? [preset] : preset;
    if (typeof preset === 'string' && collection.kind === 'local') {
      if (!destinationSet.has(preset)) {
        preset = undefined;
        return;
      }
      const ancestry: ResourceId[] = [];
      for (let id: ResourceId | undefined = preset; id !== undefined;) {
        ancestry.push(id);
        id = collection.record(id)?.parentId;
      }
      path = ancestry.reverse();
    }
    if (path.length === 0 || new Set(path).size !== path.length) {
      preset = undefined;
      return;
    }

    const rows = collection.rows;
    for (const [index, id] of path.entries()) {
      const row = rows.find(({ record }) => record.id === id);
      if (row === undefined) {
        const parent = path[index - 1];
        if (parent === undefined) {
          if (collection.status === 'loaded') preset = undefined;
          return;
        }
        const listing = rows.find(({ record }) => record.id === parent)?.children;
        if (listing?.status !== 'loaded' || listing.stale) return;
        const cursor = listing.nextCursor;
        const request = JSON.stringify([parent, cursor]);
        if (cursor === undefined || untrack(() => presetCursors.has(request))) {
          preset = undefined;
        } else {
          presetCursors.add(request);
          collection.loadMore(parent);
        }
        return;
      }
      if (row.stale) return;
      if (row.record.parentId !== path[index - 1] || !destinationSet.has(id)) {
        preset = undefined;
        return;
      }
      if (index === path.length - 1) {
        if (choiceRefusal(id) === undefined) choice = { kind: 'resource', id };
        preset = undefined;
        return;
      }
      // Respect a collapse while the next step is loading. Each cursor is likewise used once.
      if (!row.expandable || (!row.expanded && untrack(() => openedForPreset.has(id)))) {
        preset = undefined;
        return;
      }
      openedForPreset.add(id);
      if (!row.expanded) {
        collection.expand(id);
        return;
      }
    }
  });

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
        onchange={() => {
          preset = undefined;
          choice = { kind: 'top' };
        }}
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
