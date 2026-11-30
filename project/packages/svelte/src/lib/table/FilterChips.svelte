<!--
  Structured filter chips expose comparison edits, joins and safe removals at each supported
  group depth. Paths identify occurrences, including duplicate predicates. Other expressions
  appear as a removable Custom filter. Clear filters removes the search text and every filter.
-->
<script lang="ts" generics="T">
  import {
    changeComparisonJoin,
    createComparisonGroup,
    filterEquals,
    filterToChips,
    moveGroupedOperand,
    projectGroupedComparisons,
    removeComparisonGroup,
    removeGroupedComparison,
    replaceGroupedComparison,
    ungroupComparisonGroup,
    type FilterChip,
    type FilterExpression,
    type FilterJoin,
    type GroupedComparison,
    type GroupedComparisonPath,
    type GroupedComparisonProjection,
    type ComparisonSubgroup,
  } from '@wolfmcnally/hielo-core';
  import { tick, untrack } from 'svelte';

  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import Icon from '../primitives/Icon.svelte';
  import Popover from '../primitives/Popover.svelte';
  import type { ResourceCollection } from '../state/collection.svelte.js';
  import { clearFiltersQuery, firstPage } from '../query/query.js';
  import {
    applyChips,
    describeChip,
    type FilterChange,
    type FilterProperty,
  } from './filter-properties.js';
  import FilterToken from './FilterToken.svelte';

  let {
    collection,
    properties,
    join = $bindable('and'),
    groupCreation = false,
    groupPresentation = 'expanded',
    onChange,
  }: {
    collection: ResourceCollection<T>;
    properties: readonly FilterProperty[];
    /** How the tokens combine. With fewer than two tokens it is held for the next one. */
    join?: FilterJoin | undefined;
    /** Offers Create filter group and Ungroup for groups that share their parent join. */
    groupCreation?: boolean | undefined;
    /** How the applied grouped filter is presented. Flat and custom filters use their usual controls. */
    groupPresentation?: 'expanded' | 'collapsed' | 'read-only' | undefined;
    /** Called with a short description and the proposed filter, for announcements. */
    onChange?: FilterChange | undefined;
  } = $props();

  const locale = useHieloLocale();
  const t = $derived(locale.messages.filtering);
  const describe = (chip: FilterChip) =>
    describeChip(chip, properties, locale.messages.propertyFilter, locale.format);
  const tokens = $derived(filterToChips(collection.query.filter));
  const projection = $derived(projectGroupedComparisons(collection.query.filter));
  const grouped = $derived(tokens === undefined ? projection : undefined);
  const groupedReadOnly = $derived(grouped !== undefined && groupPresentation === 'read-only');
  const canCreateGroup = $derived(
    !groupedReadOnly &&
      groupCreation &&
      projection?.entries.some((item) => item.kind === 'comparison') === true,
  );
  let wrapper = $state<HTMLDivElement>();
  let groupedList = $state<HTMLUListElement>();
  let clearButton = $state<HTMLButtonElement>();
  let previousBasis: FilterExpression | undefined;
  const directions = ['previous', 'next'] as const;
  type MoveDirection = (typeof directions)[number];
  type GroupedFocusAction = 'remove' | 'edit' | MoveDirection;
  type JoinPath = readonly number[];
  let editGrouping = $state(false);
  let focusedJoin:
    | {
        readonly element: HTMLSelectElement;
        readonly basis: GroupedComparisonProjection;
        readonly path: JoinPath;
      }
    | undefined;
  $effect(() => {
    if (grouped === undefined || groupedReadOnly) editGrouping = false;
  });
  let pendingGroupedFocus:
    | {
        readonly filter: FilterExpression;
        readonly trigger: HTMLButtonElement;
        readonly focusPath: string | undefined;
        readonly action: GroupedFocusAction;
      }
    | undefined;
  const id = $props.id();

  let creationOpen = $state(false);
  let creationBasis = $state.raw<GroupedComparisonProjection>();
  let firstComparison = $state(0);
  let lastComparison = $state(0);
  let creationJoin = $state<FilterJoin>('and');

  const firstChoices = $derived(
    creationBasis?.entries.filter((item) => item.kind === 'comparison') ?? [],
  );
  const lastChoices = $derived.by(() => {
    const choices: GroupedComparison[] = [];
    for (const item of creationBasis?.entries.slice(firstComparison) ?? []) {
      if (item.kind !== 'comparison') break;
      choices.push(item);
    }
    return choices;
  });

  function setCreationOpen(next: boolean) {
    if (next && !creationOpen) {
      const basis = projection;
      const start = basis?.entries.findIndex((entry) => entry.kind === 'comparison') ?? -1;
      if (!basis || start < 0) return;
      creationBasis = basis;
      firstComparison = start;
      lastComparison = start;
      creationJoin = basis.join;
    } else if (!next) {
      creationBasis = undefined;
    }
    creationOpen = next;
  }

  async function recoverCreatorFocus(focused: Element) {
    const document = focused.ownerDocument;
    await tick();
    if (document.activeElement !== focused && document.activeElement !== document.body) return;
    (
      wrapper?.querySelector<HTMLElement>('.hielo-chips__create button') ??
      clearButton ??
      (groupedReadOnly ? groupedList : undefined) ??
      wrapper
    )?.focus();
  }

  $effect.pre(() => {
    const stale = creationOpen && !filterEquals(projection?.basis, creationBasis?.basis);
    if (!stale && canCreateGroup) return;
    const focused = untrack(() => wrapper?.ownerDocument.activeElement);
    const ownsFocus = focused?.closest('.hielo-chips__create') && wrapper?.contains(focused);
    // A stale draft, or a creator that is no longer offered, closes.
    if (creationOpen) setCreationOpen(false);
    if (focused && ownsFocus) void recoverCreatorFocus(focused);
  });

  function comparisonLabel(item: GroupedComparison): string {
    return t.groupComparisonOption({
      numberText: groupNumber(item.path),
      filter: describe(item.chip),
    });
  }

  function applyGroupCreation(event: SubmitEvent) {
    event.preventDefault();
    const focused = wrapper?.ownerDocument.activeElement;
    const draft = creationBasis;
    const filter = collection.query.filter;
    const result = createComparisonGroup(filter, draft, {
      start: firstComparison,
      count: lastComparison - firstComparison + 1,
      join: creationJoin,
    });
    setCreationOpen(false);
    if (result.status === 'proposed') {
      collection.setQuery(firstPage({ ...collection.query, filter: result.filter }));
      onChange?.(() => t.filterGroupCreated, result.filter);
    }
    if (focused?.closest('.hielo-chips__create')) void recoverCreatorFocus(focused);
  }

  async function recoverGroupedFocus(
    focused: Element,
    path: string | undefined,
    action?: GroupedFocusAction,
  ) {
    const document = focused.ownerDocument;
    await tick();
    if (document.activeElement !== focused && document.activeElement !== document.body) return;
    const surviving =
      path === undefined
        ? undefined
        : [...(wrapper?.querySelectorAll<HTMLElement>('[data-filter-occurrence]') ?? [])].find(
            (item) => item.dataset.filterOccurrence === path,
          );
    // A surviving group's heading can have a disabled remove button. After removal,
    // keep its descendant controls eligible for focus.
    const candidates = [
      ...(surviving?.querySelectorAll<HTMLButtonElement>(
        'button:not([disabled]):not([data-filter-ungroup])',
      ) ?? []),
    ].filter((button) => button.closest('details:not([open])') === null);
    // The outermost closed group owns the visible summary when groups are nested.
    const closedGroup = [...(groupedList?.querySelectorAll('details:not([open])') ?? [])].find(
      (item) => surviving !== undefined && item.contains(surviving),
    );
    const disclosure = closedGroup?.querySelector<HTMLElement>(':scope > summary');
    const buttons =
      action === 'remove'
        ? candidates
        : candidates.filter((button) => button.closest('[data-filter-occurrence]') === surviving);
    const enabled = buttons.filter((button) => button.getAttribute('aria-disabled') !== 'true');
    const moves = enabled.filter((button) => button.dataset.filterMove !== undefined);
    const actionable =
      action === 'remove'
        ? enabled.find((button) => button.hasAttribute('data-filter-remove'))
        : action === 'previous' || action === 'next'
          ? (moves.find((button) => button.dataset.filterMove === action) ?? moves[0])
          : undefined;
    (
      actionable ??
      (action === undefined ? undefined : enabled[0]) ??
      buttons[0] ??
      disclosure ??
      clearButton ??
      (groupedReadOnly ? groupedList : undefined) ??
      wrapper
    )?.focus();
  }

  let previousPresentation = untrack(() => groupPresentation);
  $effect.pre(() => {
    const next = groupPresentation;
    const changed = next !== previousPresentation;
    previousPresentation = next;
    if (!changed || grouped === undefined) return;
    const focused = untrack(() => wrapper?.ownerDocument.activeElement);
    if (!focused || !wrapper?.contains(focused)) return;
    const occurrence = focused.closest<HTMLElement>('[data-filter-occurrence]');
    if (groupedReadOnly || occurrence?.closest('.hielo-chips__group')) {
      void recoverGroupedFocus(focused, occurrence?.dataset.filterOccurrence);
    }
  });

  // Capture focus before an accepted update can tear down an editor or remove its trigger.
  $effect.pre(() => {
    const next = grouped?.basis;
    const previous = previousBasis;
    previousBasis = next;
    if (previous === undefined || filterEquals(previous, next)) return;
    const pending = pendingGroupedFocus;
    pendingGroupedFocus = undefined;
    const list = untrack(() => groupedList);
    const focused = list?.ownerDocument.activeElement;
    if (!focused) return;
    if (
      pending !== undefined &&
      focused === pending.trigger &&
      filterEquals(collection.query.filter, pending.filter)
    ) {
      void recoverGroupedFocus(focused, pending.focusPath, pending.action);
      return;
    }
    if (
      focusedJoin?.element === focused &&
      (grouped === undefined || groupAt(focusedJoin.path, grouped) === undefined)
    ) {
      void recoverGroupedFocus(focused, undefined);
      return;
    }
    const editor = focused.closest('[popover]:popover-open');
    const occurrence = editor?.closest<HTMLElement>('[data-filter-occurrence]');
    if (occurrence && list?.contains(occurrence)) {
      void recoverGroupedFocus(focused, occurrence.dataset.filterOccurrence);
    }
  });
  // With two or more tokens the filter itself says how they combine.
  const effective = $derived<FilterJoin>(
    tokens !== undefined && tokens.chips.length >= 2 ? tokens.join : (join ?? 'and'),
  );
  const active = $derived(
    collection.query.filter !== undefined || (collection.query.text ?? '') !== '',
  );

  // The join follows the filter while it has two or more tokens, from here or elsewhere, and
  // returns to "and" when the filter is emptied; one token keeps the join held for the next.
  $effect(() => {
    const read = tokens;
    untrack(() => {
      if (read === undefined) {
        return;
      }
      if (read.chips.length >= 2 && read.join !== join) {
        join = read.join;
      } else if (read.chips.length === 0 && join !== 'and') {
        join = 'and';
      }
    });
  });

  function setFilter(next: readonly FilterChip[] | undefined, describe: () => string) {
    onChange?.(describe, applyChips(collection, next, effective));
  }

  const same = (a: FilterChip, b: FilterChip) =>
    a.property === b.property && a.operator === b.operator && Object.is(a.value, b.value);

  // Replaces the chip a form opened on, at its place or, if the list moved, wherever it is now;
  // nothing when it is gone.
  function replace(
    chips: readonly FilterChip[],
    at: number,
    original: FilterChip,
    next: FilterChip,
  ) {
    const index =
      chips[at] !== undefined && same(chips[at], original)
        ? at
        : chips.findIndex((item) => same(item, original));
    if (index < 0) {
      return;
    }
    setFilter(
      chips.map((item, position) => (position === index ? next : item)),
      () => t.filterChanged({ filter: describe(next) }),
    );
  }

  function replaceGrouped(
    path: GroupedComparisonPath,
    basis: GroupedComparisonProjection | undefined,
    next: FilterChip,
  ) {
    const result = replaceGroupedComparison(collection.query.filter, basis, path, next);
    if (result.status === 'proposed') {
      collection.setQuery(firstPage({ ...collection.query, filter: result.filter }));
      onChange?.(() => t.filterChanged({ filter: describe(next) }), result.filter);
    }
  }

  function groupNumber(path: readonly number[]): string {
    return path.map((index) => locale.format.number(index + 1)).join('.');
  }

  function siblingPath(path: GroupedComparisonPath, index: number): string {
    return [...path.slice(0, -1), index].join('/');
  }

  function removalFocusPath(path: GroupedComparisonPath, siblings: number): string {
    return siblingPath(path, Math.min(path.at(-1)!, siblings - 2));
  }

  function commitGroupedAction(
    filter: FilterExpression,
    trigger: HTMLButtonElement,
    focusPath: string | undefined,
    describeChange: () => string,
    action: GroupedFocusAction = 'remove',
  ) {
    pendingGroupedFocus =
      trigger.ownerDocument.activeElement === trigger
        ? { filter, trigger, focusPath, action }
        : undefined;
    collection.setQuery(firstPage({ ...collection.query, filter }));
    onChange?.(describeChange, filter);
  }

  function removeGrouped(
    item: GroupedComparison,
    basis: GroupedComparisonProjection,
    siblings: number,
    trigger: HTMLButtonElement,
  ) {
    const result = removeGroupedComparison(collection.query.filter, basis, item.path);
    if (result.status !== 'proposed') return;
    const [root] = item.path;
    let focusPath: string | undefined;
    if (item.path.length === 1) {
      const next = basis.entries.findIndex(
        (entry, index) => index > root && entry.kind === 'comparison',
      );
      const previous = basis.entries.findLastIndex(
        (entry, index) => index < root && entry.kind === 'comparison',
      );
      const at = next < 0 ? previous : next - 1;
      focusPath = at < 0 ? undefined : String(at);
    } else {
      focusPath = removalFocusPath(item.path, siblings);
    }
    commitGroupedAction(result.filter, trigger, focusPath, () =>
      t.filterRemoved({ filter: describe(item.chip) }),
    );
  }

  function removeGroup(
    group: ComparisonSubgroup,
    basis: GroupedComparisonProjection,
    siblings: number,
    trigger: HTMLButtonElement,
  ) {
    const result = removeComparisonGroup(collection.query.filter, basis, group.path);
    if (result.status !== 'proposed') return;
    commitGroupedAction(result.filter, trigger, removalFocusPath(group.path, siblings), () =>
      t.filterGroupRemoved({ numberText: groupNumber(group.path) }),
    );
  }

  function ungroup(
    group: ComparisonSubgroup,
    basis: GroupedComparisonProjection,
    trigger: HTMLButtonElement,
  ) {
    if (!groupCreation) return;
    const result = ungroupComparisonGroup(collection.query.filter, basis, group.path);
    if (result.status !== 'proposed') return;
    commitGroupedAction(
      result.filter,
      trigger,
      group.path.join('/'),
      () => t.filterGroupUngrouped({ numberText: groupNumber(group.path) }),
      'edit',
    );
  }

  function groupAt(
    path: JoinPath,
    basis: GroupedComparisonProjection,
  ): Extract<FilterExpression, { kind: FilterJoin }> | undefined {
    let node: FilterExpression | undefined = basis.basis;
    for (const index of path) {
      if (node?.kind !== 'and' && node?.kind !== 'or') return undefined;
      node = node.operands[index];
    }
    return node?.kind === 'and' || node?.kind === 'or' ? node : undefined;
  }

  function moveAvailable(
    basis: GroupedComparisonProjection,
    path: GroupedComparisonPath,
    direction: MoveDirection,
  ): boolean {
    const siblings = groupAt(path.slice(0, -1), basis)?.operands ?? [];
    const index = path.at(-1)!;
    const neighbor = siblings[index + (direction === 'previous' ? -1 : 1)];
    return neighbor !== undefined && !filterEquals(siblings[index], neighbor);
  }

  function moveGrouped(
    path: GroupedComparisonPath,
    direction: MoveDirection,
    basis: GroupedComparisonProjection,
    trigger: HTMLButtonElement,
    label: string,
  ) {
    const result = moveGroupedOperand(collection.query.filter, basis, path, direction);
    if (result.status !== 'proposed') return;
    const delta = direction === 'previous' ? -1 : 1;
    commitGroupedAction(
      result.filter,
      trigger,
      siblingPath(path, path.at(-1)! + delta),
      () => t.filterMoved({ filter: label }),
      direction,
    );
  }

  async function chooseGroupedJoin(
    path: JoinPath,
    basis: GroupedComparisonProjection,
    select: HTMLSelectElement,
  ) {
    const captured = focusedJoin?.element === select ? focusedJoin.basis : basis;
    const choice = select.value as FilterJoin;
    const result = changeComparisonJoin(collection.query.filter, captured, path, choice);
    if (result.status === 'proposed') {
      collection.setQuery(firstPage({ ...collection.query, filter: result.filter }));
      onChange?.(
        () =>
          path.length === 0
            ? t.joinedWith({ join: t[choice] })
            : t.filterSubgroupJoined({
                numberText: groupNumber(path),
                join: t[choice],
              }),
        result.filter,
      );
    }
    await tick();
    if (grouped === undefined || !select.isConnected) return;
    const accepted = groupAt(path, grouped)?.kind;
    if (accepted !== undefined) select.value = accepted;
    if (select.ownerDocument.activeElement === select) {
      focusedJoin = { element: select, basis: grouped, path };
    }
  }

  // The held join follows the applied filter only: a proposal the owner declines changes
  // neither it nor, once the select shows the applied join again, what is shown.
  async function changeJoin(
    chips: readonly FilterChip[],
    next: FilterJoin,
    select: HTMLSelectElement,
  ) {
    onChange?.(() => t.joinedWith({ join: t[next] }), applyChips(collection, chips, next));
    await tick();
    select.value = effective;
  }

  function clearAll() {
    collection.setQuery(clearFiltersQuery(collection.query));
    onChange?.(() => t.filtersCleared, undefined);
  }
</script>

{#snippet moveControls(
  path: GroupedComparisonPath,
  basis: GroupedComparisonProjection,
  label: string,
)}
  {#if editGrouping}
    {#each directions as direction (direction)}
      <Button
        ariaLabel={direction === 'previous'
          ? t.moveFilterEarlier({ filter: label })
          : t.moveFilterLater({ filter: label })}
        disabled={!moveAvailable(basis, path, direction)}
        data-filter-move={direction}
        onclick={(event) => moveGrouped(path, direction, basis, event.currentTarget, label)}
      >
        {direction === 'previous' ? t.earlier : t.later}
      </Button>
    {/each}
  {/if}
{/snippet}

{#snippet groupedJoin(path: JoinPath, basis: GroupedComparisonProjection, label: string)}
  <label class="hielo-chips__item">
    {label}
    <select
      class="hielo-chips__join"
      value={groupAt(path, basis)?.kind}
      onfocus={(event) => (focusedJoin = { element: event.currentTarget, basis, path })}
      onblur={(event) => {
        if (focusedJoin?.element === event.currentTarget) focusedJoin = undefined;
      }}
      onchange={(event) => void chooseGroupedJoin(path, basis, event.currentTarget)}
    >
      <option value="and">{t.and}</option>
      <option value="or">{t.or}</option>
    </select>
  </label>
{/snippet}

{#snippet groupedToken(
  item: GroupedComparison,
  basis: GroupedComparisonProjection,
  siblings: number,
)}
  <span class="hielo-chips__chip" data-filter-occurrence={item.path.join('/')}>
    <FilterToken
      chip={item.chip}
      {properties}
      groupedBasis={basis}
      onApply={(next, _original, captured) => replaceGrouped(item.path, captured, next)}
    />
    <Button
      variant="icon"
      ariaLabel={t.removeFilter({ filter: describe(item.chip) })}
      disabled={siblings < 2}
      disabledReason={t.keepLastComparison}
      data-filter-remove
      onclick={(event) => removeGrouped(item, basis, siblings, event.currentTarget)}
    >
      {#snippet icon()}<Icon name="close" />{/snippet}
    </Button>
    {@render moveControls(item.path, basis, describe(item.chip))}
  </span>
{/snippet}

{#snippet groupedEntries(
  parent: GroupedComparisonProjection | ComparisonSubgroup,
  basis: GroupedComparisonProjection,
)}
  {#each parent.entries as entry, index (index)}
    <li class="hielo-chips__item">
      {#if index > 0}<span>{t[parent.join]}</span>{/if}
      {#if entry.kind === 'comparison'}
        {#if groupedReadOnly}
          <span>{describe(entry.chip)}</span>
        {:else}
          {@render groupedToken(entry, basis, parent.entries.length)}
        {/if}
      {:else}
        {@const occurrence = entry.path.join('/')}
        {@const heading = `${id}-group-${entry.path.join('-')}`}
        {@const numberText = groupNumber(entry.path)}
        {@const groupName = t.filterGroup({ numberText, join: t[entry.join] })}
        {@const collapsed = groupPresentation === 'collapsed'}
        <svelte:element
          this={collapsed ? 'details' : 'div'}
          class="hielo-chips__group"
          data-filter-occurrence={occurrence}
        >
          {#if collapsed}
            <summary id={heading}>{groupName}</summary>
          {/if}
          <div class="hielo-chips__group-heading">
            {#if !collapsed}<span id={heading}>{groupName}</span>{/if}
            {#if !groupedReadOnly}
              <Button
                variant="icon"
                ariaLabel={t.removeFilterGroup({ numberText })}
                disabled={parent.entries.length === 1}
                disabledReason={parent === basis ? t.keepLastGroup : t.keepLastComparison}
                data-filter-remove
                onclick={(event) =>
                  removeGroup(entry, basis, parent.entries.length, event.currentTarget)}
              >
                {#snippet icon()}<Icon name="close" />{/snippet}
              </Button>
              {#if groupCreation && entry.join === parent.join}
                <Button
                  ariaLabel={t.ungroupFilterGroup({ numberText })}
                  data-filter-ungroup
                  onclick={(event) => ungroup(entry, basis, event.currentTarget)}
                >
                  {t.ungroup}
                </Button>
              {/if}
              {@render moveControls(entry.path, basis, groupName)}
            {/if}
          </div>
          {#if !groupedReadOnly && editGrouping}
            {@render groupedJoin(entry.path, basis, t.filterGroupJoin({ numberText }))}
          {/if}
          <ul class="hielo-chips__list" aria-labelledby={heading}>
            {@render groupedEntries(entry, basis)}
          </ul>
        </svelte:element>
      {/if}
    </li>
  {/each}
{/snippet}

<div
  class="hielo-chips"
  bind:this={wrapper}
  tabindex="-1"
  onfocusout={(event) => {
    if (event.target === pendingGroupedFocus?.trigger) pendingGroupedFocus = undefined;
  }}
>
  {#if grouped !== undefined}
    {#if !groupedReadOnly}
      <Button aria-pressed={editGrouping} onclick={() => (editGrouping = !editGrouping)}>
        {t.editGroupOrder}
      </Button>
      {#if editGrouping}{@render groupedJoin([], grouped, t.rootJoin)}{/if}
    {/if}
    <ul class="hielo-chips__list" aria-label={t.filters} tabindex="-1" bind:this={groupedList}>
      {@render groupedEntries(grouped, grouped)}
    </ul>
  {:else if tokens === undefined}
    <ul class="hielo-chips__list" aria-label={t.filters}>
      <li class="hielo-chips__chip">
        <span>{t.customFilter}</span>
        <Button
          variant="icon"
          ariaLabel={t.removeFilter({ filter: t.customFilter })}
          onclick={() => setFilter(undefined, () => t.customFilterRemoved)}
        >
          {#snippet icon()}<Icon name="close" />{/snippet}
        </Button>
      </li>
    </ul>
  {:else if tokens.chips.length > 0}
    {@const chips = tokens.chips}
    <ul class="hielo-chips__list" aria-label={t.filters}>
      {#each chips as chip, at (at)}
        <li class="hielo-chips__item">
          {#if at > 0}
            <select
              class="hielo-chips__join"
              aria-label={t.joinBefore({ filter: describe(chip) })}
              value={effective}
              onchange={(event) => {
                const select = event.currentTarget as HTMLSelectElement;
                void changeJoin(chips, select.value as FilterJoin, select);
              }}
            >
              <option value="and">{t.and}</option>
              <option value="or">{t.or}</option>
            </select>
          {/if}
          <span class="hielo-chips__chip" data-filter-occurrence={String(at)}>
            <FilterToken
              {chip}
              {properties}
              onApply={(next, original) => replace(chips, at, original, next)}
            />
            <Button
              variant="icon"
              ariaLabel={t.removeFilter({ filter: describe(chip) })}
              data-filter-remove
              onclick={() =>
                setFilter(
                  chips.filter((_, index) => index !== at),
                  () => t.filterRemoved({ filter: describe(chip) }),
                )}
            >
              {#snippet icon()}<Icon name="close" />{/snippet}
            </Button>
          </span>
        </li>
      {/each}
    </ul>
  {/if}
  {#if canCreateGroup}
    <Popover
      class="hielo-chips__create"
      header={t.createFilterGroup}
      triggerText={t.createFilterGroup}
      bind:open={() => creationOpen, setCreationOpen}
    >
      <form class="hielo-chips__create-form" onsubmit={applyGroupCreation}>
        <label>
          {t.firstGroupComparison}
          <select
            class="hielo-chips__join"
            value={firstComparison}
            onchange={(event) => {
              firstComparison = Number(event.currentTarget.value);
              lastComparison = firstComparison;
            }}
          >
            {#each firstChoices as item (item.path[0])}
              <option value={item.path[0]}>{comparisonLabel(item)}</option>
            {/each}
          </select>
        </label>
        <label>
          {t.lastGroupComparison}
          <select class="hielo-chips__join" bind:value={lastComparison}>
            {#each lastChoices as item (item.path[0])}
              <option value={item.path[0]}>{comparisonLabel(item)}</option>
            {/each}
          </select>
        </label>
        <label>
          {t.groupJoin}
          <select class="hielo-chips__join" bind:value={creationJoin}>
            <option value="and">{t.and}</option>
            <option value="or">{t.or}</option>
          </select>
        </label>
        <Button type="submit" variant="primary" disabled={creationBasis === undefined}>
          {t.createFilterGroup}
        </Button>
      </form>
    </Popover>
  {/if}
  {#if active && !groupedReadOnly}
    <Button bind:element={clearButton} onclick={clearAll}>{t.clearFilters}</Button>
  {/if}
</div>

<style>
  .hielo-chips {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hielo-space-2);
  }

  .hielo-chips__list {
    display: flex;
    flex-wrap: wrap;
    gap: var(--hielo-space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .hielo-chips__item {
    display: inline-flex;
    align-items: center;
    gap: var(--hielo-space-2);
  }

  .hielo-chips__chip {
    display: inline-flex;
    align-items: center;
    gap: var(--hielo-space-1);
    padding-left: var(--hielo-space-1);
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-2);
    background: var(--hielo-color-surface-raised);
  }

  li.hielo-chips__chip {
    padding-left: var(--hielo-space-3);
  }

  .hielo-chips__group {
    display: grid;
    gap: var(--hielo-space-1);
    padding: var(--hielo-space-1);
    border: 1px solid var(--hielo-color-border);
    border-radius: var(--hielo-radius-2);
  }

  .hielo-chips__group > summary {
    cursor: pointer;
  }

  .hielo-chips__group:global([open]) > summary {
    margin-bottom: var(--hielo-space-1);
  }

  .hielo-chips__group-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--hielo-space-2);
  }

  .hielo-chips__create-form,
  .hielo-chips__create-form label {
    display: grid;
    gap: var(--hielo-space-2);
  }

  .hielo-chips__join {
    height: var(--hielo-control-height);
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-surface);
    color: var(--hielo-color-text);
    font: inherit;
  }
</style>
