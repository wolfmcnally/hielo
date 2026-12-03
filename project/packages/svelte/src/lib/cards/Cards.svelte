<!--
  A resource collection as a list of item cards, over the application's collection controller,
  with the table's search, filter, selection, preferences and paging parts and its announcements.
  Each card's title is its row-header section; the other sections follow the preferences' order
  and visibility. Cards is a native list in reading order: Tab moves through each card's own
  controls; single-selection radios share one group, moved through with the arrow keys; Space
  toggles a card and Shift extends from the controller's anchor. It never renders a table.
-->
<script lang="ts" module>
  import type { CollectionPreferences, ResourceRecord } from '@wolfmcnally/hielo-core';
  import type { Snippet } from 'svelte';

  import type { HeadingLevel } from '../layout/Header.svelte';
  import type { CollectionRow, Owned, ResourceCollection } from '../state/collection.svelte.js';
  import type { TableColumn } from '../table/columns.js';
  import type { ResultAnnouncement } from '../views/collection-announcements.svelte.js';
  import type { FilterProperty } from '../table/filter-properties.js';

  export interface CardsProps<T> {
    /** The application's controller; the cards show its current page. */
    collection: ResourceCollection<T>;
    /** The list's accessible name, also used to name its search, filter and page controls. */
    label: string;
    /** The cards' parts, defined as a table's columns are: the row-header one titles each card. */
    sections: readonly TableColumn<T>[];
    filters?: readonly FilterProperty[] | undefined;
    /** Shows the stock text search when the source supports it. Defaults to true. */
    showTextSearch?: boolean | undefined;
    /** Shows the stock preferences button and dialog. Defaults to true. */
    showPreferences?: boolean | undefined;
    preferences?: Owned<CollectionPreferences | undefined> | undefined;
    onPreferencesChange?: ((preferences: CollectionPreferences) => void) | undefined;
    pageSizes?: readonly number[] | undefined;
    /** Numbers confirmed pages of a remote offset listing with an unknown count. */
    paginationOpenEnd?: boolean | undefined;
    /** The number of cards per row at each minimum list width in pixels. */
    cardsPerRow?: readonly { readonly minWidth: number; readonly cards: number }[] | undefined;
    /** Keeps the toolbar visible while the collection scrolls. */
    stickyHeader?: boolean | undefined;
    /** A CSS length from the block start of the nearest scroll container. */
    stickyHeaderOffset?: string | undefined;
    /** The level of each card's heading; 3 by default. */
    level?: HeadingLevel | undefined;
    /**
     * Names a card's controls and, when its title section has a `cell` snippet, the card itself;
     * defaults to the title section's text, then the card's id, which is also its visible title.
     */
    cardLabel?: ((record: ResourceRecord<T>) => string) | undefined;
    /** Why a card the controller disables cannot be selected. */
    cardDisabledReason?: ((record: ResourceRecord<T>) => string | undefined) | undefined;
    /** Extend the pointer selection target to the card's non-interactive surface. */
    entireCardClickable?: boolean | undefined;
    /** Controls beside a card's title; a card from an earlier query shows none. */
    cardActions?: Snippet<[CollectionRow<T>]> | undefined;
    /** Formats the result phrase for an accepted search, filter or page. */
    resultAnnouncement?: ((detail: ResultAnnouncement) => string) | undefined;
    toolbar?: Snippet | undefined;
    empty?: Snippet | undefined;
  }
</script>

<script lang="ts" generics="T">
  import { tick, untrack } from 'svelte';

  import { createAnnouncer } from '../a11y/announcer.svelte.js';
  import { createAvailableWidth } from '../layout/available-width.svelte.js';
  import { spaceBetweenClass } from '../layout/classes.js';
  import { declarationValue } from '../layout/css-value.js';
  import '../layout/space-between.css';
  import '../layout/grid.css';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import ErrorState from '../primitives/ErrorState.svelte';
  import Icon from '../primitives/Icon.svelte';
  import LiveRegion from '../primitives/LiveRegion.svelte';
  import Skeleton from '../primitives/Skeleton.svelte';
  import StatusIndicator from '../primitives/StatusIndicator.svelte';
  import { arrangeColumns, cellText, rowHeaderColumn } from '../table/columns.js';
  import Pagination from '../table/Pagination.svelte';
  import PropertyFilter from '../table/PropertyFilter.svelte';
  import SelectionControl from '../table/SelectionControl.svelte';
  import TablePreferences from '../table/TablePreferences.svelte';
  import TextFilter from '../table/TextFilter.svelte';
  import { announceCollection } from '../views/collection-announcements.svelte.js';
  import CollectionEmptyState from '../views/CollectionEmptyState.svelte';
  import { ownPreferences, reportPreferences } from '../views/preferences.svelte.js';
  import { disabledReason, pageSelection, toggleSelection } from '../views/selection.js';
  import {
    emptyStateOf,
    errorText,
    filtering as isFiltering,
    refreshText,
    retryable,
  } from '../views/state-views.js';
  import ItemCard from './ItemCard.svelte';

  let props: CardsProps<T> = $props();
  const id = $props.id();
  const available = createAvailableWidth();
  const layouts = $derived(
    props.cardsPerRow
      ?.filter(
        ({ minWidth, cards }) =>
          Number.isFinite(minWidth) && minWidth >= 0 && Number.isInteger(cards) && cards > 0,
      )
      .toSorted((a, b) => b.minWidth - a.minWidth),
  );
  const columns = $derived(
    layouts?.length
      ? (layouts.find(({ minWidth }) => minWidth <= (available.width ?? 0))?.cards ?? 1)
      : undefined,
  );
  const rowClass = spaceBetweenClass({ direction: 'horizontal', size: 3, align: 'center' });
  const locale = useHieloLocale();
  const t = $derived(locale.messages);
  const count = (value: number) => ({ count: value, countText: locale.format.number(value) });
  const announcer = createAnnouncer();
  $effect(() => () => announcer.dispose());

  // The controller is the application's, adopted once: key the cards to show another.
  const collection = untrack(() => props.collection);
  // A grouped collection's rows are the members of its open groups, and only the table renders
  // and opens groups: cards over one would stay empty without saying why.
  if (collection.grouped !== undefined) {
    throw new TypeError('Cards cannot show a grouped collection; use ResourceTable.');
  }
  $effect(() => collection.connect());
  const announcements = announceCollection(collection, announcer, locale, (detail) =>
    props.resultAnnouncement?.(detail),
  );
  const viewPreferences = untrack(() =>
    ownPreferences(props.preferences, () => props.onPreferencesChange),
  );
  const preferences = $derived(viewPreferences.current);
  reportPreferences(
    viewPreferences,
    collection,
    () => props.sections,
    () => props.onPreferencesChange,
  );

  const mode = $derived(collection.policy.mode);
  const capabilities = $derived(collection.capabilities);
  const titleSection = $derived(rowHeaderColumn(props.sections));
  const shown = $derived(
    arrangeColumns(props.sections, preferences)
      .map((entry) => entry.column)
      .filter((column) => column !== titleSection),
  );
  const emptyState = $derived(
    emptyStateOf({
      rowCount: collection.rows.length,
      status: collection.status,
      pageIndex: collection.pageIndex,
      query: collection.query,
    }),
  );
  const pageSelect = $derived(pageSelection(collection));
  const selectedCount = $derived(collection.selection.selected.size);
  const showFilter = $derived(
    capabilities.filtering &&
      ((props.filters?.length ?? 0) > 0 || collection.query.filter !== undefined),
  );

  // A card's visible title: its title section's text, or its id when that is empty.
  function titleOf(record: ResourceRecord<T>): string {
    const text =
      titleSection === undefined ? '' : cellText(titleSection, record.value, locale.format);
    return text || String(record.id);
  }

  const cardClickExclusions = [
    'a',
    'button',
    'input',
    'label',
    'select',
    'summary',
    'textarea',
    'audio[controls]',
    'video[controls]',
    '[contenteditable]:not([contenteditable="false"])',
    '[tabindex]',
    '[role="button"], [role="checkbox"], [role="link"], [role="switch"]',
    '[popover]',
    'dialog',
  ].join(', ');

  function clickedCardSurface(event: MouseEvent): boolean {
    const card = event.currentTarget;
    if (
      !(card instanceof HTMLElement) ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.detail === 0
    ) {
      return false;
    }
    const selection = card.ownerDocument.getSelection();
    if (
      !event.shiftKey &&
      selection &&
      !selection.isCollapsed &&
      card.contains(selection.anchorNode)
    ) {
      return false;
    }
    for (const target of event.composedPath()) {
      if (target === card) return true;
      if (target instanceof Element && target.matches(cardClickExclusions)) return false;
    }
    return false;
  }

  // After a page control's request settles, the user continues at the new page's start: it
  // scrolls into view, and takes focus if focus is still on the page controls.
  let toolbarElement = $state<HTMLElement>();
  let toolbarHeight = $state(0);
  let list = $state<HTMLElement>();
  let footer = $state<HTMLElement>();
  let revision = untrack(() => collection.viewRevision);
  $effect(() => {
    const next = collection.viewRevision;
    untrack(() => {
      if (next !== revision && list) {
        revision = next;
        if (list.getBoundingClientRect().top < 0) {
          list.scrollIntoView({ block: 'start' });
        }
      }
    });
  });

  let pageRequested: number | undefined;
  $effect(() => {
    const settled = collection.status === 'loaded' && !collection.stale;
    const index = collection.pageIndex;
    untrack(() => {
      if (!settled || pageRequested === undefined || index !== pageRequested) {
        return;
      }
      pageRequested = undefined;
      if (list === undefined) {
        return;
      }
      if (footer?.contains(document.activeElement)) {
        list.focus({ preventScroll: true });
      }
      if (list.getBoundingClientRect().top < 0) {
        list.scrollIntoView({ block: 'start' });
      }
    });
  });

  async function revealFocusedCard(event: FocusEvent) {
    const target = event.target;
    // Let the browser finish its own focus scroll before compensating for the sticky overlap.
    await tick();
    if (
      !(target instanceof HTMLElement) ||
      !target.matches(':focus-visible') ||
      !toolbarElement ||
      !props.stickyHeader
    ) {
      return;
    }
    if (target.getBoundingClientRect().top < toolbarElement.getBoundingClientRect().bottom) {
      target.scrollIntoView({ block: 'start', inline: 'nearest' });
    }
  }

  function retry() {
    announcer.announce(t.states.loading);
    collection.retry();
  }
</script>

<div
  class="hielo-cards"
  class:hielo-cards--sticky={props.stickyHeader}
  data-hielo-density={preferences?.density}
  style:--_hielo-sticky-offset={props.stickyHeader
    ? declarationValue(props.stickyHeaderOffset)
    : undefined}
  style:--_hielo-toolbar-height={props.stickyHeader ? `${toolbarHeight}px` : undefined}
>
  <div
    class="hielo-cards__toolbar {rowClass}"
    bind:this={toolbarElement}
    bind:offsetHeight={toolbarHeight}
  >
    {#if props.showTextSearch !== false && capabilities.textSearch}
      <TextFilter
        {collection}
        label={t.table.search({ label: props.label })}
        placeholder={t.table.searchPlaceholder}
      />
    {/if}
    {#if showFilter}
      <PropertyFilter
        {collection}
        properties={props.filters ?? []}
        label={t.table.filter({ label: props.label })}
        onChange={announcements.filterChanged}
      />
    {/if}
    {#if props.toolbar}{@render props.toolbar()}{/if}
    <span class="hielo-cards__spacer"></span>
    {#if mode === 'multiple'}
      <SelectionControl
        type="checkbox"
        label={t.table.selectAllOnPage}
        checked={pageSelect.checked}
        indeterminate={pageSelect.indeterminate}
        disabled={pageSelect.selectable === 0}
        disabledReason={t.table.noSelectableOnPage}
        onToggle={() => pageSelect.toggle()}
      />
    {/if}
    {#if mode !== 'none'}
      <span class="hielo-cards__summary">
        {t.states.selected(count(selectedCount))}
        {#if selectedCount > 0}
          <Button onclick={() => collection.clearSelection()}>{t.table.clearSelection}</Button>
        {/if}
      </span>
    {/if}
    {#if collection.kind === 'remote'}
      <Button
        variant="icon"
        ariaLabel={t.table.refresh}
        onclick={() => {
          announcer.announce(t.states.loading);
          collection.reload();
        }}
      >
        {#snippet icon()}<Icon name="refresh" />{/snippet}
      </Button>
    {/if}
    {#if props.showPreferences !== false}
      <TablePreferences
        {collection}
        columns={props.sections}
        {preferences}
        pageSizes={props.pageSizes}
        itemsLabel={t.cards.sections}
        onPreferencesChange={(next) => viewPreferences.propose(next)}
      />
    {/if}
  </div>

  {#if collection.status === 'error' && collection.rows.length > 0}
    <div class="hielo-cards__alert {rowClass}">
      <StatusIndicator type="error">{refreshText(collection.error, t.states)}</StatusIndicator>
      {#if retryable(collection.error)}<Button onclick={retry}>{t.states.retry}</Button>{/if}
    </div>
  {/if}

  {#if emptyState === 'loading'}
    <Skeleton
      variant="items"
      rows={Math.min(collection.query.page?.size ?? 5, 5)}
      label={t.states.loading}
    />
  {:else if emptyState === 'failed'}
    <ErrorState
      message={errorText(collection.error, t.states)}
      onRetry={retryable(collection.error) ? retry : undefined}
    />
  {:else if emptyState !== undefined}
    <CollectionEmptyState {collection} kind={emptyState} empty={props.empty} />
  {:else}
    <ul
      bind:this={list}
      {@attach layouts?.length ? available.attach : undefined}
      class="hielo-grid hielo-cards__list"
      style:grid-template-columns={columns === undefined
        ? undefined
        : `repeat(${columns}, minmax(0, 1fr))`}
      role="list"
      tabindex="-1"
      onfocusin={props.stickyHeader ? revealFocusedCard : undefined}
      aria-label={props.label}
      aria-busy={collection.status === 'loading' ? 'true' : undefined}
    >
      {#each collection.rows as row (row.record.id)}
        {@const record = row.record}
        {@const text = titleOf(record)}
        {@const name = props.cardLabel?.(record) || text}
        {@const disabled = row.stale || collection.isDisabled(record.id)}
        {@const clickable = props.entireCardClickable && mode !== 'none' && !disabled}
        <!-- A card from an earlier query is read-only text until the next arrives: no custom
             cells or actions, whose controls would act on a result no longer asked for. -->
        {@const live = !row.stale}
        {@const custom = live && titleSection?.cell !== undefined}
        {#snippet title()}
          {#if custom}{@render titleSection!.cell!(row)}{:else}{text}{/if}
        {/snippet}
        {#snippet actions()}{@render props.cardActions?.(row)}{/snippet}
        {#snippet section(part: { id: string })}
          {@const column = shown.find((candidate) => candidate.id === part.id)}
          {#if column?.cell}{@render column.cell(row)}{/if}
        {/snippet}
        <li class="hielo-cards__item">
          <ItemCard
            class={clickable ? 'hielo-item-card--click-select' : undefined}
            onclick={clickable
              ? (event) => {
                  if (clickedCardSurface(event)) {
                    toggleSelection(collection, record.id, event.shiftKey);
                  }
                }
              : undefined}
            level={props.level}
            {title}
            label={custom ? name : undefined}
            {section}
            actions={live && props.cardActions ? actions : undefined}
            sections={shown.map((column) => ({
              id: column.id,
              header: column.header,
              content:
                live && column.cell ? undefined : cellText(column, record.value, locale.format),
            }))}
            selection={mode === 'none'
              ? undefined
              : {
                  type: mode === 'single' ? 'radio' : 'checkbox',
                  name: `${id}-selection`,
                  checked: collection.selection.selected.has(record.id),
                  label: t.table.selectRow({ name }),
                  disabled,
                  disabledReason: row.stale
                    ? t.states.loading
                    : disabledReason(collection, record.id, props.cardDisabledReason),
                  onToggle: (shift: boolean) => toggleSelection(collection, record.id, shift),
                }}
          />
        </li>
      {/each}
    </ul>
  {/if}

  <div class="hielo-cards__footer {rowClass}" bind:this={footer}>
    {#if collection.counts.matchingCount !== undefined && isFiltering(collection.query)}
      <span>{t.states.matches(count(collection.counts.matchingCount))}</span>
    {:else if collection.counts.totalCount !== undefined}
      <span>{t.states.resources(count(collection.counts.totalCount))}</span>
    {/if}
    <span class="hielo-cards__spacer"></span>
    <Pagination
      {collection}
      label={t.table.pages({ label: props.label })}
      openEnd={props.paginationOpenEnd}
      announcePageChanges={false}
      onNavigate={(page) => {
        announcements.pageRequested(page);
        pageRequested = page;
        if (collection.kind === 'remote') {
          announcer.announce(t.states.loading);
        }
      }}
    />
  </div>
  <LiveRegion {announcer} />
</div>

<style>
  .hielo-cards {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--hielo-space-4);
    min-inline-size: 0;
  }

  .hielo-cards__toolbar,
  .hielo-cards__footer,
  .hielo-cards__alert {
    flex-wrap: wrap;
  }

  .hielo-cards--sticky .hielo-cards__toolbar {
    position: sticky;
    inset-block-start: var(--_hielo-sticky-offset, 0);
    z-index: 2;
    background: var(--hielo-color-background);
  }

  .hielo-cards--sticky .hielo-cards__list,
  .hielo-cards--sticky .hielo-cards__list :global(:focus-visible) {
    scroll-margin-block-start: calc(
      var(--_hielo-toolbar-height) + var(--_hielo-sticky-offset, 0px) + var(--hielo-space-1)
    );
  }

  .hielo-cards__spacer {
    flex: 1;
  }

  .hielo-cards__list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .hielo-cards__list:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }

  .hielo-cards__item {
    display: grid;
  }
</style>
