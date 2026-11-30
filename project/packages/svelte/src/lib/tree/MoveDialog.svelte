<!--
  The keyboard (and pointer) way to move resources under another parent: a modal dialog with
  a tree of the destinations whose ancestry is known, in which refused destinations stay
  visible with their reason. The resources being moved are fixed when the dialog opens. Hielo
  validates the hierarchy (no cycles); the application decides its own rules through
  `canMove` and performs the move in `onMove`.
-->
<script lang="ts" generics="T">
  import type { ResourceId, ResourceRecord, SelectionState } from '@wolfmcnally/hielo-core';

  import { destinationIds, moveRefusal } from '../hierarchy/rearrange.js';
  import { useHieloLocale } from '../locale/context.svelte.js';

  import Button from '../primitives/Button.svelte';
  import Dialog from '../primitives/Dialog.svelte';
  import ResourceTree from './TreeBody.svelte';

  let {
    open = $bindable(false),
    label,
    records,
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
  let wasOpen = false;
  $effect.pre(() => {
    if (open && !wasOpen) {
      moving = [...ids];
      choice = { kind: 'none' };
    }
    wasOpen = open;
  });

  // The shared rule: the drag path in the tree and the treegrid asks the same questions.
  const destinationSet = $derived(destinationIds(records, isDestination));
  const destinations = $derived(records.filter((record) => destinationSet.has(record.id)));
  function refusal(target: ResourceId | null): string | undefined {
    return moveRefusal(records, moving, target, { isDestination, canMove }, t, destinationSet);
  }
  const reasons = $derived(new Map(destinations.map((record) => [record.id, refusal(record.id)])));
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
  const selected = $derived<SelectionState>({
    selected: new Set(choice.kind === 'resource' ? [choice.id] : []),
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
        onchange={() => (choice = { kind: 'top' })}
      />
      {t.topLevelOption}
      {#if topRefusal !== undefined}
        <span class="hielo-move__reason" id="{id}-top-reason">{topRefusal}</span>
      {/if}
    </label>
    <ResourceTree
      label={t.destinations}
      records={destinations}
      access={{ searchable: () => [], property: () => undefined }}
      {itemLabel}
      selection={{ mode: 'single' }}
      selected={{ value: () => selected }}
      onSelectionChange={(next) => {
        const [first] = next.selected;
        choice = first === undefined ? { kind: 'none' } : { kind: 'resource', id: first };
      }}
      itemDisabledReason={(record) => reasons.get(record.id)}
    />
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
