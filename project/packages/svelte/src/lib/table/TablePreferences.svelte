<!--
  The preferences dialog: page size, density, optional line wrapping and row striping, and the
  columns' visibility, order and sticky edges. Confirm proposes the accepted draft to the
  preferences owner with the query's current page size and sort. An accepted change in page size
  goes to the query from its first page. Cancel discards the draft.
-->
<script lang="ts" generics="T">
  import { parsePreferences } from '@wolfmcnally/hielo-core';
  import type { CollectionPreferences, ColumnPreference } from '@wolfmcnally/hielo-core';
  import { tick, type Snippet } from 'svelte';

  import { createAnnouncer } from '../a11y/announcer.svelte.js';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import { createDrag, keyboardDragStep } from '../drag/drag.svelte.js';
  import type { DropTarget, KeyDrag } from '../drag/drag.svelte.js';
  import Button from '../primitives/Button.svelte';
  import Checkbox from '../primitives/Checkbox.svelte';
  import Dialog from '../primitives/Dialog.svelte';
  import Icon from '../primitives/Icon.svelte';
  import LiveRegion from '../primitives/LiveRegion.svelte';
  import type { ResourceCollection } from '../state/collection.svelte.js';
  import {
    arrangeColumns,
    canHide,
    DEFAULT_PAGE_SIZE,
    groupedOrder,
    placeColumn,
    projectColumnTopology,
    stepColumn,
    stickyCounts,
  } from './columns.js';
  import { firstPage } from '../query/query.js';
  import type { ColumnGroup, StickyColumns, TableColumn } from './columns.js';

  let {
    collection,
    columns,
    columnGroups = [],
    preferences,
    pageSizes = [10, 20, 50],
    itemsLabel,
    showWrapLines = false,
    showStripedRows = false,
    stickyColumnChoices,
    customPreference,
    onConfirm,
    onCancel,
    onPreferencesChange,
  }: {
    collection: ResourceCollection<T>;
    columns: readonly TableColumn<T>[];
    columnGroups?: readonly ColumnGroup[] | undefined;
    /** The effective preferences. */
    preferences: CollectionPreferences | undefined;
    pageSizes?: readonly number[] | undefined;
    /** The legend over the visibility and order list; "Columns" by default. */
    itemsLabel?: string | undefined;
    /** Show the wrapping control when the consumer applies `preferences.wrapLines`. */
    showWrapLines?: boolean | undefined;
    /** Show the striping control when the consumer applies `preferences.stripedRows`. */
    showStripedRows?: boolean | undefined;
    /** Offer sticky edges for the table's visible leaves, including its structural columns. */
    stickyColumnChoices?:
      { defaults?: StickyColumns | undefined; selection?: boolean; actions?: boolean } | undefined;
    /** Application-owned controls rendered while the dialog is open. */
    customPreference?: Snippet | undefined;
    /** Select the preferences to propose, or return false to keep editing. Sort stays query-owned. */
    onConfirm?: ((draft: CollectionPreferences) => CollectionPreferences | false) | undefined;
    /** Reports Cancel, Escape, the close button or a backdrop dismissal. */
    onCancel?: (() => void) | undefined;
    onPreferencesChange: (preferences: CollectionPreferences) => void;
  } = $props();

  const id = $props.id();
  const locale = useHieloLocale();
  const t = $derived(locale.messages.preferences);
  const placeOf = (place: number, total: number) => ({
    positionText: locale.format.number(place),
    totalText: locale.format.number(total),
  });
  const announcer = createAnnouncer();
  $effect(() => () => announcer.dispose());
  let open = $state(false);
  let trigger = $state<HTMLButtonElement>();
  let pageSize = $state(DEFAULT_PAGE_SIZE);
  let density = $state<'comfortable' | 'compact'>('comfortable');
  let draftWrapLines = $state(true);
  let draftStripedRows = $state(false);
  let draftSticky = $state<StickyColumns>({});
  let draft = $state<ColumnPreference[]>([]);
  let list = $state<HTMLElement>();
  // The draft could not be saved; worded in the current catalogue when shown.
  let cannotSave = $state(false);

  const paged = $derived(collection.query.page !== undefined);
  // The offered sizes, valid and distinct, with the current size among them.
  const sizes = $derived(
    [
      ...new Set([
        ...pageSizes.filter((size) => Number.isInteger(size) && size > 0),
        ...(collection.query.page === undefined ? [] : [collection.query.page.size]),
      ]),
    ].sort((a, b) => a - b),
  );
  const byId = $derived(new Map(columns.map((column) => [column.id, column])));
  const stickyLeaves = $derived(
    stickyColumnChoices === undefined
      ? []
      : [
          ...(stickyColumnChoices.selection ? [locale.messages.table.selectionHeader] : []),
          ...arrangeColumns(columns, { version: 1, columns: draft }, columnGroups).map(
            ({ column }) => column.header,
          ),
          ...(stickyColumnChoices.actions ? [locale.messages.actions.actions] : []),
        ],
  );
  const sticky = $derived(stickyCounts(stickyLeaves.length, draftSticky));
  const stickySides = ['first', 'last'] as const;

  function begin() {
    pageSize = collection.query.page?.size ?? preferences?.pageSize ?? DEFAULT_PAGE_SIZE;
    density = preferences?.density ?? 'comfortable';
    draftWrapLines = preferences?.wrapLines ?? true;
    draftStripedRows = preferences?.stripedRows ?? false;
    draftSticky = preferences?.stickyColumns ?? stickyColumnChoices?.defaults ?? {};
    cannotSave = false;
    // Every column, in the current order; hidden ones keep their place.
    const shown = new Set(
      arrangeColumns(columns, preferences, columnGroups).map(({ column }) => column.id),
    );
    const listed = (preferences?.columns ?? []).filter((entry) => byId.has(entry.id));
    const rest = columns.filter((c) => !listed.some((entry) => entry.id === c.id));
    draft = ordered([
      ...listed.map((entry) => ({ ...entry, visible: shown.has(entry.id) })),
      ...rest.map((c) => ({
        id: c.id,
        visible: true,
        ...(c.width === undefined ? {} : { width: c.width }),
      })),
    ]);
    open = true;
  }

  const nested = $derived(columnGroups.some((group) => group.parent !== undefined));
  const authoredGroup = (columnId: string) => byId.get(columnId)?.group;
  const paths = $derived(
    nested
      ? new Map(
          projectColumnTopology(columns, columnGroups, authoredGroup).leaves.map((leaf) => [
            leaf.entry.id,
            leaf.ancestors,
          ]),
        )
      : undefined,
  );

  // Every way of reordering preserves contiguous branches in the flat preference list.
  function ordered<E extends { readonly id: string }>(entries: readonly E[]): E[] {
    return nested
      ? [...projectColumnTopology(entries, columnGroups, authoredGroup).ordered]
      : groupedOrder(entries, authoredGroup);
  }

  const header = (columnId: string) => byId.get(columnId)?.header ?? columnId;

  function placementGroups(moving: string) {
    const groups = paths;
    if (groups === undefined) return authoredGroup;
    // A grouped leaf stays among its immediate peers. An ungrouped leaf moves past an entire
    // top-level branch, even when the adjacent leaf is in one of its nested groups.
    return (groups.get(moving)?.length ?? 0) > 0
      ? (columnId: string) => groups.get(columnId)?.at(-1)?.id
      : (columnId: string) => groups.get(columnId)?.[0]?.id;
  }

  const stepped = (columnId: string, step: -1 | 1) =>
    stepColumn(draft, columnId, step, placementGroups(columnId), t);

  const positionOf = (entries: readonly ColumnPreference[], columnId: string) =>
    entries.findIndex((entry) => entry.id === columnId);

  // Focus by position, never by column id, which may hold quotes or spaces.
  async function focusAt(selector: (at: number) => string, at: number) {
    await tick();
    list?.querySelector<HTMLElement>(selector(at))?.focus();
  }

  async function move(at: number, step: -1 | 1) {
    const to = at + step;
    if (to < 0 || to >= draft.length) {
      return;
    }
    const moved = draft[at]!;
    const next = stepped(moved.id, step);
    if (typeof next === 'string') {
      announcer.announce(t.refused({ column: header(moved.id), reason: next }));
      return;
    }
    const now = positionOf(next, moved.id);
    draft = next;
    announcer.announce(t.movedTo({ column: header(moved.id), ...placeOf(now + 1, next.length) }));
    await focusAt((place) => `[data-move="${place}:${step === -1 ? 'up' : 'down'}"]`, now);
  }

  // Pointer and touch dragging from each column's handle.
  const dropResult = (columnId: string, target: DropTarget) =>
    placeColumn(
      draft,
      columnId,
      target.key,
      target.zone === 'after' ? 'after' : 'before',
      placementGroups(columnId),
      t,
    );
  // Beside a whole group when a column outside it is dropped on one of its members.
  function describeDrop(target: DropTarget): string {
    const columnId = drag.dragging;
    const groupOf = columnId === undefined ? undefined : placementGroups(columnId);
    const whole =
      columnId !== undefined &&
      groupOf !== undefined &&
      groupOf(columnId) === undefined &&
      groupOf(target.key) !== undefined;
    const column = header(target.key);
    return target.zone === 'before'
      ? whole
        ? t.moveBeforeGroup({ column })
        : t.moveBefore({ column })
      : whole
        ? t.moveAfterGroup({ column })
        : t.moveAfter({ column });
  }
  const drag = createDrag({
    region: () => list?.closest<HTMLElement>('.hielo-dialog__body') ?? list,
    itemAt: (element) => {
      const row = element.closest<HTMLElement>('[data-column-row]');
      return row === null || !list?.contains(row)
        ? undefined
        : { key: row.dataset['columnRow']!, element: row };
    },
    zones: () => ['before', 'after'],
    refusal: (target) => {
      const columnId = drag.dragging;
      if (columnId === undefined) {
        return undefined;
      }
      const next = dropResult(columnId, target);
      return typeof next === 'string' ? next : undefined;
    },
    describe: (target) => describeDrop(target),
    refused: (target, reason) => t.cantDrop({ action: describeDrop(target), reason }),
    messages: () => locale.messages,
    label: header,
    announce: (text, assertive) => announcer.announce(text, { assertive: assertive === true }),
    onDrop: (columnId, target) => {
      const next = dropResult(columnId, target);
      if (typeof next === 'string') {
        announcer.announce(t.cantMove({ column: header(columnId), reason: next }), {
          assertive: true,
        });
        return;
      }
      draft = next;
      const now = positionOf(draft, columnId);
      announcer.announce(
        t.dropped({ column: header(columnId), ...placeOf(now + 1, draft.length) }),
      );
      void focusAt((place) => `[data-reorder="${place}"]`, now);
    },
  });
  $effect(() => () => drag.dispose());
  $effect(() => {
    if (!open) {
      drag.dispose();
    }
  });

  // Keyboard dragging on the same handle: Space or Enter picks up and drops, Up and Down move,
  // Escape puts the column back.
  let keyDrag = $state<KeyDrag>({ held: false });
  let pickedUp: ColumnPreference[] = [];
  let refocusing = false;
  async function onHandleKey(event: KeyboardEvent, columnId: string) {
    const place = positionOf(draft, columnId);
    const step = keyboardDragStep(keyDrag, event.key, place, draft.length);
    if (step === undefined) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const name = header(columnId);
    switch (step.action) {
      case 'pickup':
        pickedUp = draft;
        keyDrag = step.state;
        announcer.announce(t.pickedUp({ column: name, ...placeOf(place + 1, draft.length) }));
        return;
      case 'drop':
        keyDrag = step.state;
        announcer.announce(t.dropped({ column: name, ...placeOf(place + 1, draft.length) }));
        return;
      case 'cancel':
        keyDrag = step.state;
        draft = pickedUp;
        announcer.announce(
          t.cancelled({
            column: name,
            positionText: locale.format.number(positionOf(draft, columnId) + 1),
          }),
        );
        refocusing = true;
        await focusAt((place) => `[data-reorder="${place}"]`, positionOf(draft, columnId));
        refocusing = false;
        return;
      case 'move': {
        const next = stepped(columnId, event.key === 'ArrowUp' ? -1 : 1);
        if (typeof next === 'string') {
          announcer.announce(
            t.refusedAt({ column: name, reason: next, ...placeOf(place + 1, draft.length) }),
          );
          return;
        }
        const now = positionOf(next, columnId);
        draft = next;
        keyDrag = { held: true, index: now };
        announcer.announce(t.position(placeOf(now + 1, draft.length)));
        refocusing = true;
        await focusAt((place) => `[data-reorder="${place}"]`, now);
        refocusing = false;
      }
    }
  }
  // Leaving the handle keeps the column where it is.
  function onHandleBlur(columnId: string) {
    if (keyDrag.held && !refocusing) {
      keyDrag = { held: false };
      announcer.announce(
        t.droppedAt({
          column: header(columnId),
          positionText: locale.format.number(positionOf(draft, columnId) + 1),
        }),
      );
    }
  }

  function confirm() {
    cannotSave = false;
    const query = collection.query;
    const wrapLines = showWrapLines ? draftWrapLines : preferences?.wrapLines;
    const stripedRows = showStripedRows ? draftStripedRows : preferences?.stripedRows;
    const stickyColumns = stickyColumnChoices === undefined ? preferences?.stickyColumns : sticky;
    const parsed = parsePreferences({
      version: 1,
      ...(query.page === undefined ? {} : { pageSize }),
      density,
      ...(wrapLines === undefined ? {} : { wrapLines }),
      ...(stripedRows === undefined ? {} : { stripedRows }),
      ...(stickyColumns === undefined ? {} : { stickyColumns }),
      columns: draft.filter((entry) => byId.has(entry.id)),
      ...(query.sort === undefined ? {} : { sort: query.sort }),
    });
    if (!parsed.ok) {
      cannotSave = true;
      return;
    }
    let accepted = parsed.value;
    if (onConfirm !== undefined) {
      const decision = onConfirm(accepted);
      if (decision === false) return;
      const checked = parsePreferences(decision);
      if (!checked.ok) {
        cannotSave = true;
        return;
      }
      accepted = checked.value;
    }
    // Report effective query fields. Only an accepted size is proposed to the query below.
    const acceptedSize = accepted.pageSize;
    const snapshot = { ...accepted };
    if (query.page === undefined) delete snapshot.pageSize;
    else snapshot.pageSize = query.page.size;
    if (parsed.value.sort === undefined) delete snapshot.sort;
    else snapshot.sort = parsed.value.sort;
    onPreferencesChange(snapshot);
    if (
      query.page !== undefined &&
      acceptedSize !== undefined &&
      query.page.size !== acceptedSize
    ) {
      collection.setQuery(firstPage(query, acceptedSize));
    }
    open = false;
  }

  function cancel() {
    open = false;
    onCancel?.();
  }
</script>

<Button bind:element={trigger} variant="icon" ariaLabel={t.preferences} onclick={begin}>
  {#snippet icon()}<Icon name="settings" />{/snippet}
</Button>
<Dialog bind:open header={t.preferences} returnFocus={() => trigger} onDismiss={cancel}>
  <LiveRegion {announcer} />
  {#if paged}
    <fieldset class="hielo-prefs__group">
      <legend>{t.pageSize}</legend>
      {#each sizes as size (size)}
        <label class="hielo-prefs__option">
          <input type="radio" name="{id}-size" value={size} bind:group={pageSize} />
          {locale.messages.states.resources({
            count: size,
            countText: locale.format.number(size),
          })}
        </label>
      {/each}
    </fieldset>
  {/if}
  <fieldset class="hielo-prefs__group">
    <legend>{t.density}</legend>
    <label class="hielo-prefs__option">
      <input type="radio" name="{id}-density" value="comfortable" bind:group={density} />
      {t.comfortable}
    </label>
    <label class="hielo-prefs__option">
      <input type="radio" name="{id}-density" value="compact" bind:group={density} />
      {t.compact}
    </label>
  </fieldset>
  {#if showWrapLines}
    <div class="hielo-prefs__group">
      <Checkbox
        label={t.wrapLines}
        checked={draftWrapLines}
        onchange={(checked) => (draftWrapLines = checked)}
      />
    </div>
  {/if}
  {#if showStripedRows}
    <div class="hielo-prefs__group">
      <Checkbox
        label={t.stripedRows}
        checked={draftStripedRows}
        onchange={(checked) => (draftStripedRows = checked)}
      />
    </div>
  {/if}
  <fieldset class="hielo-prefs__group">
    <legend>{itemsLabel ?? t.columns}</legend>
    <p class="hielo-prefs__help" id="{id}-reorder-help" hidden>{t.reorderHelp}</p>
    <ul class="hielo-prefs__columns" bind:this={list}>
      {#each draft as entry, at (entry.id)}
        {@const column = byId.get(entry.id)}
        {@const fixed = column === undefined || !canHide(column, columns)}
        {@const label = header(entry.id)}
        <li
          class="hielo-prefs__column"
          data-column-row={entry.id}
          data-dragging={drag.dragging === entry.id || (keyDrag.held && keyDrag.index === at)
            ? ''
            : undefined}
        >
          <Button
            variant="icon"
            class="hielo-prefs__handle"
            ariaLabel={t.reorder({ column: label })}
            aria-pressed={keyDrag.held && keyDrag.index === at ? 'true' : 'false'}
            aria-describedby="{id}-reorder-help"
            data-reorder={at}
            onpointerdown={(event: PointerEvent) => drag.pointerdown(event, entry.id, 'grip')}
            onkeydown={(event: KeyboardEvent) => onHandleKey(event, entry.id)}
            onblur={() => onHandleBlur(entry.id)}
          >
            {#snippet icon()}<Icon name="grip" />{/snippet}
          </Button>
          <Checkbox
            {label}
            checked={column !== undefined && (entry.visible || fixed)}
            disabled={fixed}
            description={column === undefined ? t.unavailable : fixed ? t.alwaysShown : undefined}
            onchange={(checked) => {
              draft = draft.map((item) =>
                item.id === entry.id ? { ...item, visible: checked } : item,
              );
            }}
          />
          <span class="hielo-prefs__moves">
            <Button
              variant="icon"
              ariaLabel={t.moveUp({ column: label })}
              data-move="{at}:up"
              disabled={at === 0}
              disabledReason={t.alreadyFirst}
              onclick={() => move(at, -1)}
            >
              {#snippet icon()}<Icon name="sort-ascending" />{/snippet}
            </Button>
            <Button
              variant="icon"
              ariaLabel={t.moveDown({ column: label })}
              data-move="{at}:down"
              disabled={at === draft.length - 1}
              disabledReason={t.alreadyLast}
              onclick={() => move(at, 1)}
            >
              {#snippet icon()}<Icon name="sort-descending" />{/snippet}
            </Button>
          </span>
        </li>
      {/each}
    </ul>
  </fieldset>
  {#if stickyColumnChoices !== undefined}
    <fieldset class="hielo-prefs__group">
      <legend>{t.stickyColumns}</legend>
      {#each stickySides as side (side)}
        {@const reserved = side === 'last' ? sticky.first : 0}
        {@const available = Math.max(0, stickyLeaves.length - 1 - reserved)}
        {@const leaves = side === 'first' ? stickyLeaves : [...stickyLeaves].reverse()}
        <label class="hielo-prefs__option">
          {side === 'first' ? t.stickyFirst : t.stickyLast}
          <select
            value={String(sticky[side])}
            disabled={available === 0}
            onchange={(event) => {
              draftSticky = stickyCounts(stickyLeaves.length, {
                ...sticky,
                [side]: Number(event.currentTarget.value),
              });
            }}
          >
            <option value="0">{t.stickyNone}</option>
            {#each leaves.slice(0, available) as label, at (at)}
              <option value={String(at + 1)}>
                {t.stickyThrough({ column: label, countText: locale.format.number(at + 1) })}
              </option>
            {/each}
          </select>
        </label>
      {/each}
    </fieldset>
  {/if}
  {#if open}
    {@render customPreference?.()}
  {/if}
  {#if cannotSave}
    <p class="hielo-prefs__problem" role="alert">{t.cannotSave}</p>
  {/if}
  {#snippet footer()}
    <Button onclick={cancel}>{locale.messages.dialogs.cancel}</Button>
    <Button variant="primary" onclick={confirm}>{locale.messages.dialogs.confirm}</Button>
  {/snippet}
</Dialog>

<style>
  .hielo-prefs__group {
    margin: 0 0 var(--hielo-space-4);
    padding: var(--hielo-space-3);
    border: 1px solid var(--hielo-color-border);
    border-radius: var(--hielo-radius-1);
  }

  .hielo-prefs__option {
    display: flex;
    align-items: center;
    gap: var(--hielo-space-2);
    min-height: var(--hielo-control-height);
  }

  .hielo-prefs__columns {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .hielo-prefs__column {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--hielo-space-3);
  }

  .hielo-prefs__problem {
    color: var(--hielo-color-status-error);
  }

  .hielo-prefs__moves {
    display: flex;
    gap: var(--hielo-space-1);
    margin-inline-start: auto;
  }

  .hielo-prefs__column :global(.hielo-prefs__handle) {
    cursor: grab;
    touch-action: none;
  }

  .hielo-prefs__column[data-dragging] {
    background: var(--hielo-color-surface-hover);
  }

  .hielo-prefs__columns :global(.hielo-prefs__column[data-drop='before']) {
    box-shadow: inset 0 2px 0 var(--hielo-color-focus-ring);
  }

  .hielo-prefs__columns :global(.hielo-prefs__column[data-drop='after']) {
    box-shadow: inset 0 -2px 0 var(--hielo-color-focus-ring);
  }

  .hielo-prefs__columns :global(.hielo-prefs__column[data-drop='refused']) {
    outline: 1px dashed var(--hielo-color-border);
  }
</style>
