<!--
  A complete resource table over a collection controller (ADR-007): typed columns,
  sorting, search and structured filters, pagination, selection, row and bulk actions,
  preferences, resizing and opt-in inline editing. Read-only tables are native tables; a table
  with an editable column, or `keyboardNavigation`, is an ARIA grid with the full grid
  keyboard model; a `hierarchical` table is a treegrid with the treegrid keyboard model, its
  rows nested under their parents (ADR-006).
-->
<script lang="ts" module>
  import type {
    CollectionPreferences,
    CollectionQuery,
    ResourceId,
    ResourceRecord,
    ResourceSource,
    SelectionPolicy,
    SelectionState,
    SortRule,
  } from '@wolfmcnally/hielo-core';
  import type { ComponentProps, Snippet } from 'svelte';

  import type { Owned, ResourceCollection } from '../state/collection.svelte.js';
  import type { ActionHandler, ResourceAction } from '../actions/actions.svelte.js';
  import type { ColumnGroup, StickyColumns, TableColumn } from './columns.js';
  import type { Virtualization } from '../virtual/row-window.svelte.js';
  import type { Rearrange } from '../hierarchy/rearrange.js';
  import type { FilterProperty } from './filter-properties.js';
  import type { ResultAnnouncement } from '../views/collection-announcements.svelte.js';

  type BranchScope<T> =
    { kind: 'resource'; parent: ResourceRecord<T> } | { kind: 'group'; key: string };

  interface BranchStatus<T> {
    scope: BranchScope<T>;
    name: string;
    state: 'loading' | 'error' | 'more' | 'empty';
    text: string;
  }

  interface RootStatus {
    state: 'loading' | 'load-error' | 'refresh-error';
    text: string;
  }

  interface RootErrorStatus {
    state: Exclude<RootStatus['state'], 'loading'>;
    text: string;
  }

  interface RootCount {
    kind: 'groups' | 'matches' | 'resources';
    count: number;
    text: string;
  }

  interface CommonProps<T> {
    /** The table's accessible name, also its caption. */
    label: string;
    columns: readonly TableColumn<T>[];
    actions?: readonly ResourceAction<T>[] | undefined;
    onAction?: ActionHandler<T> | undefined;
    filters?: readonly FilterProperty[] | undefined;
    /** Shows the built-in text search when supported. Defaults to true. */
    showTextSearch?: boolean | undefined;
    /** Offers Create filter group, which wraps a span of filter comparisons in a new group. */
    groupCreation?: boolean | undefined;
    preferences?: Owned<CollectionPreferences | undefined> | undefined;
    onPreferencesChange?: ((preferences: CollectionPreferences) => void) | undefined;
    pageSizes?: readonly number[] | undefined;
    /** Offers the Wrap lines choice in the built-in preferences dialog. */
    showWrapLines?: boolean | undefined;
    /** Offers the Striped rows choice in the built-in preferences dialog. */
    showStripedRows?: boolean | undefined;
    /** Offers the Sticky columns choices in the built-in preferences dialog. */
    showStickyColumns?: boolean | undefined;
    /** Numbers confirmed pages of a remote offset listing with an unknown count. */
    paginationOpenEnd?: boolean | undefined;
    /** Enables the footer's page jump for offset listings with a known page count. */
    paginationJumpToPage?: ComponentProps<typeof Pagination<T>>['jumpToPage'];
    /** Enables Shift sorting. Use 'menu' to also show an additive sort control. */
    multiSort?: boolean | 'menu' | undefined;
    keyboardNavigation?: boolean | undefined;
    /** Nested rows under expandable parents: a treegrid. Fixed when the table is created. */
    hierarchical?: boolean | undefined;
    /** Names a row in control labels; defaults to the row-header column's text. */
    rowLabel?: ((record: ResourceRecord<T>) => string) | undefined;
    /** Activates a current row through its ordinary surface or an explicit, named button. */
    rowActivation?:
      | {
          label: (record: ResourceRecord<T>) => string;
          onActivate: (record: ResourceRecord<T>) => void;
        }
      | undefined;
    /**
     * Why a row is disabled: it cannot be selected, activated, edited in place, rearranged or
     * acted on from its own menu. A table that creates its controller disables each row with a
     * reason; a supplied `collection` decides through its own `isDisabled`, and this only
     * explains the rows it disables.
     */
    rowDisabledReason?: ((record: ResourceRecord<T>) => string | undefined) | undefined;
    /** A CSS length; the table scrolls vertically beyond it. Not used with `virtualization`. */
    maxHeight?: string | undefined;
    /**
     * Renders only the rows in and near view, in a scrolling region of the given height. The
     * table is then a grid (or treegrid), so every row stays reachable by keyboard. Fixed when
     * the table is created.
     */
    virtualization?: Virtualization | undefined;
    /**
     * Native vertical spans for read-only data columns in a flat, local, virtualized table.
     * Return the number of rows starting at `record` in the current displayed order. Spans
     * stop at page and classification boundaries. Intersecting spans render as a whole band.
     */
    bodyRowSpan?: ((record: ResourceRecord<T>, column: string) => number | undefined) | undefined;
    /** The column headers stay at the top while the region scrolls (with `maxHeight` or `virtualization`). */
    stickyHeader?: boolean | undefined;
    /** A CSS length from the top of the scroll region to the sticky head. Defaults to zero. */
    stickyHeaderOffset?: string | undefined;
    /** Default leading and trailing sticky columns. Saved preferences can override these. */
    stickyColumns?: StickyColumns | undefined;
    /** Headers over adjacent columns that name them as their `group`. */
    columnGroups?: readonly ColumnGroup[] | undefined;
    /**
     * With `hierarchical`, rearranging: drag rows into a destination (and among their siblings
     * with `reorder`), with a built-in Move… (and Move up and Move down) in each row's actions.
     */
    rearrange?: Rearrange<T> | undefined;
    /** Replaces the root empty-collection view. Filter and page recovery retain their controls. */
    empty?: Snippet | undefined;
    error?: Snippet<[unknown, () => void]> | undefined;
    toolbar?: Snippet | undefined;
    /** Authors noninteractive branch state content. The table supplies the branch controls. */
    branchStatus?: Snippet<[BranchStatus<T>]> | undefined;
    loading?: Snippet<[string]> | undefined;
    rootStatusText?: ((detail: RootStatus) => string) | undefined;
    rootError?: Snippet<[RootErrorStatus]> | undefined;
    rootCount?: Snippet<[RootCount]> | undefined;
    /** Formats the result phrase for an accepted search, filter or page. */
    resultAnnouncement?: ((detail: ResultAnnouncement) => string) | undefined;
    /** One provider-backed group for read-only target preview in a supplied remote collection. */
    remoteGroup?:
      | {
          key: string;
          label: string;
          previewLimit?: number;
          action?: { key: string; label: string };
        }
      | undefined;
  }

  interface ControllerOptions {
    selection?: Partial<SelectionPolicy> | undefined;
    query?: Owned<CollectionQuery> | undefined;
    selected?: Owned<SelectionState> | undefined;
    onQueryChange?: ((query: CollectionQuery) => void) | undefined;
    onSelectionChange?: ((selection: SelectionState) => void) | undefined;
    expanded?: Owned<ReadonlySet<ResourceId>> | undefined;
    onExpansionChange?: ((expanded: ReadonlySet<ResourceId>) => void) | undefined;
  }

  export type ResourceTableProps<T> = CommonProps<T> &
    (
      | ({ collection: ResourceCollection<T>; records?: undefined; source?: undefined } & {
          [K in keyof ControllerOptions]?: undefined;
        })
      | ({
          records: readonly ResourceRecord<T>[];
          collection?: undefined;
          source?: undefined;
        } & ControllerOptions)
      | ({
          source: ResourceSource<T>;
          collection?: undefined;
          records?: undefined;
        } & ControllerOptions)
    );
</script>

<script lang="ts" generics="T">
  import { filterEquals, toggleSort } from '@wolfmcnally/hielo-core';
  import { tick, untrack } from 'svelte';
  import { on } from 'svelte/events';

  import '../layout/space-between.css';

  import { createAnnouncer } from '../a11y/announcer.svelte.js';
  import { moveFocus } from '../a11y/focus.js';
  import { spaceBetweenClass } from '../layout/classes.js';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import {
    emptyStateOf,
    errorText,
    filtering as isFiltering,
    refreshText,
    retryable,
  } from '../views/state-views.js';
  import { announceCollection } from '../views/collection-announcements.svelte.js';
  import {
    disabledReason as explainDisabled,
    disabledRefusal,
    pageSelection,
    toggleSelection,
  } from '../views/selection.js';
  import CollectionEmptyState from '../views/CollectionEmptyState.svelte';
  import { ownPreferences, reportPreferences } from '../views/preferences.svelte.js';
  import Button from '../primitives/Button.svelte';
  import { afterContextPress } from '../primitives/context-press.js';
  import Dialog from '../primitives/Dialog.svelte';
  import ErrorState from '../primitives/ErrorState.svelte';
  import Icon from '../primitives/Icon.svelte';
  import LiveRegion from '../primitives/LiveRegion.svelte';
  import Skeleton from '../primitives/Skeleton.svelte';
  import Menu from '../primitives/Menu.svelte';
  import StatusIndicator from '../primitives/StatusIndicator.svelte';
  import ExpandToggle from '../hierarchy/ExpandToggle.svelte';
  import { createRearranger } from '../hierarchy/rearranger.svelte.js';
  import MoveDialog from '../tree/MoveDialog.svelte';
  import { createChildNotices, displayEntries, rootPositions } from '../hierarchy/display.js';
  import type { DisplayEntry } from '../hierarchy/display.js';
  import type { HierarchyPosition } from '@wolfmcnally/hielo-core';
  import type { CollectionRow, RemoteGroupAction } from '../state/collection.svelte.js';
  import { createResourceCollection, LOCAL_CAPABILITIES } from '../state/collection.svelte.js';
  import { actionTarget, createActionRunner, eligibility } from '../actions/actions.svelte.js';
  import type { ActionEvent } from '../actions/actions.svelte.js';
  import TableBody from './base/TableBody.svelte';
  import TableBodyCell from './base/TableBodyCell.svelte';
  import TableHead from './base/TableHead.svelte';
  import TableHeaderCell from './base/TableHeaderCell.svelte';
  import TableRoot from './base/TableRoot.svelte';
  import { setRowModel } from './base/contracts.js';
  import type { StickyPlace } from './base/contracts.js';
  import { createRowWindow } from '../virtual/row-window.svelte.js';
  import TableRow from './base/TableRow.svelte';
  import ColumnResizer from './ColumnResizer.svelte';
  import {
    arrangeColumns,
    cellText,
    columnData,
    projectColumnTopology,
    queryFromPreferences,
    rowHeaderColumn,
    stickyCounts,
    stickyOffsets,
  } from './columns.js';
  import { firstPage } from '../query/query.js';
  import EditableCell from './EditableCell.svelte';
  import Pagination from './Pagination.svelte';
  import SelectionControl from './SelectionControl.svelte';
  import TablePreferences from './TablePreferences.svelte';
  import PropertyFilter from './PropertyFilter.svelte';
  import TextFilter from './TextFilter.svelte';
  import '../primitives/visually-hidden.css';

  let props: ResourceTableProps<T> = $props();
  const id = $props.id();
  // Toolbar, alert and footer rows: a centred, gap-spaced row from the layout classes.
  const rowClass = spaceBetweenClass({ direction: 'horizontal', size: 3, align: 'center' });
  const locale = useHieloLocale();
  const t = $derived(locale.messages);
  const count = (value: number) => ({ count: value, countText: locale.format.number(value) });
  const announcer = createAnnouncer();
  $effect(() => () => announcer.dispose());

  // Preferences: owned by the table, or controlled by the consumer.
  const viewPreferences = untrack(() =>
    ownPreferences(props.preferences, () => props.onPreferencesChange),
  );
  const preferences = $derived(viewPreferences.current);
  const proposePreferences = (next: CollectionPreferences) => viewPreferences.propose(next);

  // The controller: the consumer's, or one created from records or a source. It is created
  // once; key the table to change which collection, source or local controller it shows.
  // Local records and columns stay live.
  const records = $derived(props.records ?? []);
  const data = $derived(columnData(props.columns));
  // The table's own reason for a record. A controller the table creates disables a row that
  // has one; a supplied controller decides for itself, and the reason then only explains.
  const ownReason = (rowId: ResourceId): string | undefined => {
    const record = collection.record(rowId);
    return record === undefined ? undefined : props.rowDisabledReason?.(record);
  };
  const disabledReason = (rowId: ResourceId) =>
    explainDisabled(collection, rowId, props.rowDisabledReason);
  // Why a disabled row refuses activation, editing, rearranging and its own actions.
  const refusal = (rowId: ResourceId) =>
    disabledRefusal(collection, rowId, props.rowDisabledReason, t.actions.unavailable);

  const collection: ResourceCollection<T> = untrack(() => {
    if (props.collection !== undefined) {
      return props.collection;
    }
    const capabilities = props.source?.capabilities ?? LOCAL_CAPABILITIES;
    const common = {
      ...(props.selection === undefined ? {} : { selection: props.selection }),
      query: props.query ?? {
        initial: queryFromPreferences(preferences, capabilities, props.columns),
      },
      ...(props.selected === undefined ? {} : { selected: props.selected }),
      ...(props.expanded === undefined ? {} : { expanded: props.expanded }),
      ...(props.onExpansionChange === undefined
        ? {}
        : { onExpansionChange: props.onExpansionChange }),
      ...(props.onQueryChange === undefined ? {} : { onQueryChange: props.onQueryChange }),
      ...(props.onSelectionChange === undefined
        ? {}
        : { onSelectionChange: props.onSelectionChange }),
      ...(props.rowDisabledReason === undefined
        ? {}
        : { isDisabled: (rowId: ResourceId) => ownReason(rowId) !== undefined }),
    };
    if (props.source !== undefined) {
      return createResourceCollection<T>({ ...common, source: props.source });
    }
    return createResourceCollection<T>({
      ...common,
      local: {
        records: () => records,
        get access() {
          return data.access;
        },
        get columns() {
          return data.columns;
        },
      },
    });
  });
  $effect(() => collection.connect());

  const capabilities = $derived(collection.capabilities);
  const mode = $derived(collection.policy.mode);
  const virtualized = untrack(() => props.virtualization !== undefined);
  const grid = $derived(
    virtualized ||
      props.keyboardNavigation === true ||
      props.columns.some((column) => column.edit !== undefined),
  );
  const hierarchical = untrack(
    () => props.hierarchical === true && collection.grouped === undefined,
  );
  // Row positions, stated only where the root is a grid or treegrid: a native table's page
  // is not the whole set, so positions counted within it would mislead.
  const positioned = $derived(grid || hierarchical);
  const rowPosition = (index: number) => (positioned ? index : undefined);

  // Hierarchical rows and the state rows under open parents, with their positions.
  const entries = $derived(
    hierarchical ? displayEntries(collection.rows, collection.kind, rootPositions(collection)) : [],
  );
  const rowById = $derived.by(() => {
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- snapshot index rebuilt from collection.rows
    const byId = new Map<ResourceId, CollectionRow<T>>();
    for (const row of collection.rows) {
      byId.set(row.record.id, row);
    }
    return byId;
  });
  function selectFromRow(rowId: ResourceId, range: boolean) {
    const row = rowById.get(rowId);
    if (!hasSelection || row === undefined || row.stale || collection.isDisabled(rowId)) {
      return;
    }
    toggleRow(rowId, range);
  }

  // Child loads settle once each: announce what arrived, or that it failed.
  const childNotices = createChildNotices();
  $effect(() => {
    if (!hierarchical) {
      return;
    }
    const rows = collection.rows;
    untrack(() => {
      for (const notice of childNotices(rows)) {
        const name = labelOf(notice.row.record as ResourceRecord<T>);
        if (notice.kind === 'loaded') {
          announcer.announce(t.states.loadedIn({ ...count(notice.count), name }));
        } else {
          announcer.announce(t.states.loadFailedIn({ name }), { assertive: true });
        }
      }
    });
  });

  // Columns; drag-transient widths are overlaid only where widths are measured/rendered so
  // resizing does not rebuild topology, sticky observers, or O(cols * rows) body spans.
  let liveWidths = $state.raw<Record<string, number>>({});
  const arranged = $derived(arrangeColumns(props.columns, preferences, props.columnGroups));
  const widthOf = (entry: (typeof arranged)[number]) => liveWidths[entry.column.id] ?? entry.width;
  const headerColumn = $derived(rowHeaderColumn(props.columns));
  const labelOf = (record: ResourceRecord<T>): string =>
    props.rowLabel?.(record) ??
    (headerColumn === undefined ? record.id : cellText(headerColumn, record.value, locale.format));

  const rowActions = $derived((props.actions ?? []).filter((a) => a.placement !== 'bulk'));
  const bulkActions = $derived((props.actions ?? []).filter((a) => a.placement !== 'row'));
  const rearranging = $derived(hierarchical && props.rearrange !== undefined);
  const hasRowMenu = $derived(rowActions.length > 0 || rearranging);
  const hasRowControls = $derived(hasRowMenu || props.rowActivation !== undefined);
  const hasSelection = $derived(mode !== 'none');
  const columnCount = $derived(arranged.length + (hasSelection ? 1 : 0) + (hasRowControls ? 1 : 0));
  const anyWidth = $derived(arranged.some((entry) => widthOf(entry) !== undefined));
  // In fixed layout a column without a width takes only what the others leave, so on a narrow
  // screen it can shrink to a sliver. The table is kept at least as wide as every column's
  // width, or its minimum width when it has none, and its region scrolls sideways instead.
  const fixedMinWidth = $derived.by(() => {
    if (!anyWidth && !virtualized) {
      return undefined;
    }
    const columns = arranged.reduce((sum, entry) => sum + (widthOf(entry) ?? entry.minWidth), 0);
    return `calc(${columns}px${hasSelection ? ' + 2.75rem' : ''}${hasRowControls ? ' + 8rem' : ''})`;
  });

  const topology = $derived.by(() => {
    const visible = arranged.map(({ column }) => column);
    const byId = new Map(visible.map((column) => [column.id, column]));
    return projectColumnTopology(visible, props.columnGroups ?? [], (key) => byId.get(key)?.group);
  });
  const headerRows = $derived(topology.groupRows);
  const hasColumnGroups = $derived(headerRows.length > 0);
  const spanningHeaders = $derived(headerRows.length > 1);
  const headRows = $derived(headerRows.length + 1);
  const groupIds = $derived(
    new Map((props.columnGroups ?? []).map((group, index) => [group.id, `${id}-group-${index}`])),
  );
  const leafHeaderId = (position: number) => `${id}-column-${position}`;
  const rowHeaderId = (index: number) => `${id}-row-${index}`;
  function ancestorHeaders(position: number, depth?: number): string[] {
    return (topology.leaves[position]?.ancestors ?? []).slice(0, depth).flatMap((group) => {
      const header = groupIds.get(group.id);
      return header === undefined ? [] : [header];
    });
  }
  function cellHeaders(position: number, row?: number): string | undefined {
    if (!hasColumnGroups) return undefined;
    return [
      ...ancestorHeaders(position),
      leafHeaderId(position),
      ...(row === undefined ? [] : [rowHeaderId(row)]),
    ].join(' ');
  }

  // Sticky columns: the leaf columns in display order (selection, data, actions), their widths
  // measured from their header cells, and the place of each sticky one. Structural columns and
  // data columns have disjoint keys, so no column id can share a structural column's place.
  let leafWidths = $state.raw<ReadonlyMap<string, number>>(new Map());
  const leafKeys = $derived([
    ...(hasSelection ? ['s:select'] : []),
    ...arranged.map((entry) => `c:${entry.column.id}`),
    ...(hasRowControls ? ['s:actions'] : []),
  ]);
  const sticky = $derived(
    stickyCounts(leafKeys.length, preferences?.stickyColumns ?? props.stickyColumns ?? {}),
  );
  const hasStickyColumns = $derived(sticky.first > 0 || sticky.last > 0);
  const stickyPlaces = $derived.by(() => {
    if (!hasStickyColumns || leafKeys.some((key) => !leafWidths.has(key))) {
      return new Map<string, StickyPlace>();
    }
    const widths = leafKeys.map((key) => leafWidths.get(key)!);
    const places = stickyOffsets(widths, sticky.first, sticky.last);
    return new Map(
      leafKeys.flatMap((key, at) =>
        places[at] === undefined ? [] : [[key, places[at]!] as const],
      ),
    );
  });
  const placeOf = (key: string) => stickyPlaces.get(key);
  // Each leaf header cell is observed, so a resize or reorder that keeps the row's width still
  // updates the offsets.
  $effect(() => {
    const wanted = new Set(leafKeys);
    const head = wrapper?.querySelector(':scope > table > thead') ?? undefined;
    if (!hasStickyColumns || head === undefined) {
      return;
    }
    let cells: ReadonlyMap<string, HTMLElement> | undefined;
    const read = () => {
      leafWidths = new Map(
        [...(cells ?? [])].map(([key, cell]) => [key, cell.getBoundingClientRect().width]),
      );
    };
    const observer = new ResizeObserver(read);
    const rebind = () => {
      const current = new Map(
        [...head.querySelectorAll<HTMLElement>(':scope > tr > th')].flatMap((cell) => {
          const { columnKey, columnKind } = cell.dataset;
          const key = columnKey === undefined ? `s:${columnKind}` : `c:${columnKey}`;
          return wanted.has(key) ? [[key, cell] as const] : [];
        }),
      );
      if (
        current.size === cells?.size &&
        [...current].every(([key, cell]) => cells?.get(key) === cell)
      )
        return;
      observer.disconnect();
      cells = current;
      for (const cell of cells.values()) observer.observe(cell);
      read();
    };
    const structure = new MutationObserver(rebind);
    structure.observe(head, { childList: true, subtree: true });
    rebind();
    return () => {
      structure.disconnect();
      observer.disconnect();
    };
  });

  // The current preferences snapshot, reported when the query's sort or page size changes.
  const snapshot = reportPreferences(
    viewPreferences,
    collection,
    () => props.columns,
    () => props.onPreferencesChange,
  );

  function resize(columnId: string, width: number, commit: boolean) {
    liveWidths = { ...liveWidths, [columnId]: width };
    if (commit) {
      const base = snapshot();
      const listed = base.columns ?? [];
      const columns = (
        listed.some((c) => c.id === columnId)
          ? listed
          : [...listed, { id: columnId, visible: true }]
      ).map((c) => (c.id === columnId ? { ...c, width } : c));
      proposePreferences({ ...base, columns });
      dropPreview(columnId);
    }
  }
  function dropPreview(columnId: string) {
    liveWidths = Object.fromEntries(Object.entries(liveWidths).filter(([key]) => key !== columnId));
  }

  // Sorting.
  const sort = $derived(collection.query.sort ?? []);
  function sortable(column: TableColumn<T>): boolean {
    return capabilities.sorting && column.sortable !== false;
  }
  const sortMenuItems = $derived(
    props.multiSort === 'menu'
      ? arranged.flatMap(({ column }) =>
          sortable(column) ? [{ id: column.id, text: column.header }] : [],
        )
      : [],
  );
  function sortBy(columnId: string, additive: boolean) {
    const next = toggleSort(sort, columnId, { additive: additive && Boolean(props.multiSort) });
    collection.setQuery(firstPage({ ...collection.query, sort: next }));
  }
  const headerOf = (columnId: string): string =>
    props.columns.find((c) => c.id === columnId)?.header ?? columnId;
  const ruleText = (rule: SortRule): string =>
    t.sorting.rule({
      column: headerOf(rule.columnId),
      direction: rule.direction === 'asc' ? t.sorting.ascending : t.sorting.descending,
    });

  const sortSummary = $derived(
    sort.length === 0 ? '' : t.sorting.sortedBy({ rules: sort.map(ruleText).join(t.sorting.then) }),
  );

  // Describe and announce the same ordered keys from the query the collection accepted.
  let previousSort = untrack(() => sort);
  $effect(() => {
    const next = sort;
    untrack(() => {
      const before = previousSort;
      previousSort = next;
      if (JSON.stringify(before) === JSON.stringify(next)) {
        return;
      }
      announcer.announce(sortSummary || t.sorting.notSorted);
    });
  });

  // Selection.
  const selectedCount = $derived(collection.selection.selected.size);
  const pageSelect = $derived(pageSelection(collection));
  const toggleRow = (rowId: ResourceId, shift: boolean) =>
    toggleSelection(collection, rowId, shift);

  const remoteGroup = $derived(collection.canPreviewGroupSelection ? props.remoteGroup : undefined);
  const activeGroup = $derived(
    remoteGroup !== undefined && collection.groupSelection?.groupKey === remoteGroup.key,
  );
  const groupPreview = $derived(activeGroup ? collection.groupPreview : undefined);
  let groupRetiredByFilter = $state(false);
  let formerGroupScope: Pick<CollectionQuery, 'text' | 'filter'> | undefined;
  $effect(() => {
    const scope = activeGroup ? collection.groupSelection?.scope : undefined;
    const query = collection.query;
    if (scope !== undefined || remoteGroup === undefined) {
      groupRetiredByFilter = false;
    } else if (formerGroupScope !== undefined) {
      groupRetiredByFilter =
        (formerGroupScope.text ?? '') !== (query.text ?? '') ||
        !filterEquals(formerGroupScope.filter, query.filter);
    }
    formerGroupScope = scope;
  });
  const previewIds = $derived(
    new Set(groupPreview?.status === 'available' ? groupPreview.ids : []),
  );
  let groupPreviewButton = $state<HTMLButtonElement>();
  const configuredGroupAction = $derived(remoteGroup?.action);
  const groupAction = $derived(collection.groupAction);
  let ownedConfirmation = $state.raw<RemoteGroupAction>();
  const matchesConfiguredAction = $derived(
    groupAction !== undefined &&
      configuredGroupAction !== undefined &&
      groupAction.groupKey === remoteGroup?.key &&
      groupAction.actionKey === configuredGroupAction.key,
  );
  const groupConfirmation = $derived(
    matchesConfiguredAction &&
      groupAction?.status === 'confirmation' &&
      groupAction === ownedConfirmation
      ? groupAction
      : undefined,
  );

  function reviewGroupAction(actionKey: string) {
    const former = collection.groupAction;
    collection.requestGroupAction(actionKey);
    const accepted = collection.groupAction;
    if (accepted?.status === 'confirmation' && accepted !== former) {
      ownedConfirmation = accepted;
    }
  }

  function cancelGroupReview() {
    if (ownedConfirmation !== undefined && collection.groupAction === ownedConfirmation) {
      collection.cancelGroupAction();
    }
    ownedConfirmation = undefined;
  }

  $effect(() => {
    if (ownedConfirmation !== undefined && groupConfirmation === undefined) {
      untrack(cancelGroupReview);
    }
  });
  $effect(() => () => untrack(cancelGroupReview));

  const groupActionText = $derived.by(() => {
    if (!matchesConfiguredAction) return undefined;
    if (groupAction?.status === 'pending') return t.table.groupActionPending;
    if (groupAction?.status !== 'result') return undefined;
    switch (groupAction.result.status) {
      case 'applied':
        return t.table.groupActionApplied;
      case 'outcome-unknown':
        return t.table.groupActionUnknown;
      case 'not-dispatched':
        return t.table.groupActionNotDispatched;
      case 'changed':
        return t.table.groupActionChanged;
      case 'expired':
        return t.table.groupActionExpired;
      case 'forbidden':
        return t.table.groupActionForbidden;
      case 'unavailable':
        return t.table.groupActionUnavailable;
    }
  });
  const pageGroupsByKey = $derived(
    new Map(collection.pageGroups.map((group) => [group.key, group])),
  );

  // Actions.
  const runner = createActionRunner<T>(
    () => props.onAction,
    (message, assertive) => announcer.announce(message, { assertive }),
    () => t.actions,
  );
  function loadedFor(ids: readonly ResourceId[]): ResourceRecord<T>[] {
    const loaded: ResourceRecord<T>[] = [];
    for (const rowId of ids) {
      const record = collection.record(rowId);
      if (record !== undefined) {
        loaded.push(record);
      }
    }
    return loaded;
  }
  function eventFor(
    action: ResourceAction<T>,
    scope: 'row' | 'selection',
    ids: readonly ResourceId[],
    loaded = loadedFor(ids),
  ): ActionEvent<T> {
    return {
      action: action.id,
      scope,
      ids,
      records: loaded,
      complete: loaded.length === ids.length,
      query: collection.query,
      kind: collection.kind,
    };
  }
  function menuItems(scope: 'row' | 'selection', ids: readonly ResourceId[]) {
    const actions = scope === 'row' ? rowActions : bulkActions;
    // A disabled row refuses its own actions with its reason, before any action is asked.
    const refused = scope === 'row' && ids[0] !== undefined ? refusal(ids[0]) : undefined;
    const loaded =
      refused === undefined && props.onAction !== undefined && actions.length > 0
        ? loadedFor(ids)
        : undefined;
    return actions.map((action) => {
      const allowed =
        refused ??
        (props.onAction === undefined
          ? t.actions.unavailable
          : eligibility(action, eventFor(action, scope, ids, loaded), t.actions));
      return {
        id: action.id,
        text: action.label,
        ...(action.description === undefined ? {} : { description: action.description }),
        ...(allowed === true ? {} : { disabled: true, disabledReason: allowed }),
      };
    });
  }
  function runAction(scope: 'row' | 'selection', ids: readonly ResourceId[], actionId: string) {
    const action = (props.actions ?? []).find((a) => a.id === actionId);
    const refused = scope === 'row' && ids[0] !== undefined && collection.isDisabled(ids[0]);
    if (action !== undefined && !refused) {
      const event = eventFor(action, scope, ids);
      if (props.onAction !== undefined && eligibility(action, event, t.actions) === true) {
        runner.run(action, event);
      }
    }
  }
  const selectedIds = $derived([...collection.selection.selected]);
  const bulkStatus = $derived(runner.status(actionTarget({ scope: 'selection', ids: [] })));
  const bulkMenuItems = $derived(menuItems('selection', selectedIds));
  const bulkEligible = $derived(bulkMenuItems.some((item) => !('disabled' in item)));

  // Data states, classified as the tree classifies them.
  const filtering = $derived(isFiltering(collection.query));
  const rootCount = $derived.by((): RootCount | undefined => {
    const { matchingGroupCount, matchingCount, totalCount } = collection.counts;
    if (matchingGroupCount !== undefined) {
      return {
        kind: 'groups',
        count: matchingGroupCount,
        text: t.table.matchingGroups(count(matchingGroupCount)),
      };
    }
    if (matchingCount !== undefined && filtering) {
      return {
        kind: 'matches',
        count: matchingCount,
        text: t.states.matches(count(matchingCount)),
      };
    }
    if (totalCount !== undefined) {
      return { kind: 'resources', count: totalCount, text: t.states.resources(count(totalCount)) };
    }
    return undefined;
  });
  const emptyState = $derived(
    emptyStateOf({
      rowCount: collection.displayRows.length,
      status: collection.status,
      pageIndex: collection.pageIndex,
      query: collection.query,
    }),
  );
  // The body shows the rows, or one row for the loading, error or empty state.
  const bodyRows = $derived(
    emptyState !== undefined ? 1 : hierarchical ? entries.length : collection.displayRows.length,
  );
  // Placeholders on the first load: as many lines as the page shows, up to five.
  const skeletonRows = $derived(Math.min(collection.query.page?.size ?? 5, 5));

  // The body's logical rows, as the keyboard engines identify them (`=<id>` for a resource,
  // `#<kind>` for the table's own rows), rendered or not.
  const showingState = $derived(emptyState !== undefined);
  const logical = $derived(
    showingState
      ? ['#state']
      : hierarchical
        ? entries.map((entry) =>
            entry.kind === 'resource' ? `=${entry.row.record.id}` : `#${entry.key}`,
          )
        : collection.displayRows.map((item) => item.key),
  );
  const logicalIndex = $derived(new Map(logical.map((identity, index) => [identity, index])));
  interface SpanBand {
    readonly start: number;
    readonly end: number;
  }

  const bodySpans = $derived.by(() => {
    /* eslint-disable svelte/prefer-svelte-reactivity -- These indexes are rebuilt from the current rows. */
    // A zero marks a slot owned by an earlier row. Absent slots render ordinary cells.
    const cells = new Map<string, Map<number, number>>();
    const bands = new Map<number, SpanBand>();
    const sectionStarts: number[] = [];
    const span = props.bodyRowSpan;
    if (!virtualized || hierarchical || showingState || collection.kind !== 'local' || !span) {
      return { cells, bands, sectionStarts };
    }

    const rows = collection.displayRows;
    const ends = new Map<number, number>();
    for (const { column } of arranged) {
      if (column === headerColumn || column.edit !== undefined) continue;
      const sizes = new Map<number, number>();
      for (let start = 0; start < rows.length;) {
        // Structural rows split the page into independent runs of resources.
        if (rows[start]?.kind !== 'resource') {
          start += 1;
          continue;
        }
        let end = start + 1;
        while (rows[end]?.kind === 'resource') end += 1;
        for (let index = start; index < end; index += 1) {
          const item = rows[index];
          if (item?.kind !== 'resource') continue;
          const count = span(item.row.record, column.id);
          if (count === undefined || !Number.isSafeInteger(count) || count < 2) continue;
          // HTML clamps a native rowspan at 65,534.
          const limit = Math.min(index + count, end, index + 65_534);
          if (limit === index + 1) continue;
          sizes.set(index, limit - index);
          ends.set(index, Math.max(ends.get(index) ?? 0, limit));
          for (let covered = index + 1; covered < limit; covered += 1) sizes.set(covered, 0);
          index = limit - 1;
        }
        start = end;
      }
      if (sizes.size > 0) cells.set(column.id, sizes);
    }

    if (ends.size > 0) {
      let sectionStart = 0;
      for (let index = 0; index < rows.length; index += 1) {
        let end = ends.get(index);
        if (end === undefined) {
          sectionStarts[index] = sectionStart;
          continue;
        }
        // If a span begins in another span's band, their native rows must stay together.
        for (let covered = index + 1; covered < end; covered += 1) {
          end = Math.max(end, ends.get(covered) ?? 0);
        }
        const band = { start: index, end };
        for (; index < band.end; index += 1) {
          bands.set(index, band);
          sectionStarts[index] = band.start;
        }
        sectionStart = index;
        index -= 1;
      }
    }
    return { cells, bands, sectionStarts };
    /* eslint-enable svelte/prefer-svelte-reactivity */
  });
  function identityOf(row: Element): string | undefined {
    const element = row as HTMLElement;
    const kind = element.dataset['rowKind'];
    const key = element.dataset['rowKey'];
    return kind !== undefined ? `#${kind}` : key !== undefined ? `=${key}` : undefined;
  }

  // Virtualization. Rows that stay rendered wherever they are: the focused row, a row being
  // edited or saved, a row with an action in progress, and a row a key is moving to.
  let focusedRow = $state<string>();
  let revealing = $state<string>();
  // Rows whose editor is still saving, by identity, with a count per row.
  let saving = $state<Record<string, number>>({});
  function pins(): string[] {
    const editRow =
      currentEdit === undefined ? undefined : `=${(JSON.parse(currentEdit) as string[])[0]}`;
    return [
      focusedRow,
      revealing,
      editRow,
      ...Object.keys(saving),
      ...runner.pendingRows().map((rowId) => `=${rowId}`),
      rearranger.drag.dragging === undefined ? undefined : `=${rearranger.drag.dragging}`,
    ].filter((identity): identity is string => identity !== undefined);
  }
  let bodyOrigin = $state(0);
  const rowWindow = createRowWindow({
    count: () => logical.length,
    key: (index) => logical[index]!,
    revision: () => logical,
    indexOf: (identity) => logicalIndex.get(identity),
    element: () => (virtualized ? wrapper : undefined),
    origin: () => bodyOrigin,
    topInset: () =>
      props.stickyHeader === true ? Math.max(bodyOrigin + (wrapper?.clientTop ?? 0), 0) : 0,
    virtualization: () => props.virtualization ?? { height: '0px' },
    pins,
  });
  function renderedRow(identity: string): HTMLElement | undefined {
    const body = wrapper?.querySelectorAll<HTMLElement>('tbody > tr:not([data-hielo-spacer])');
    return [...(body ?? [])].find((row) => identityOf(row) === identity);
  }
  if (virtualized) {
    setRowModel({
      count: () => logical.length,
      identity: (index) => logical[index]!,
      indexOf: (identity) => logicalIndex.get(identity),
      item(index) {
        const entry = hierarchical ? entries[index] : undefined;
        return entry?.kind === 'resource'
          ? {
              depth: entry.row.depth,
              expandable: entry.row.expandable,
              expanded: entry.row.expanded,
            }
          : { depth: entry?.depth ?? 0, expandable: false, expanded: false };
      },
      async reveal(identity, wanted) {
        revealing = identity;
        await tick();
        if (!wanted()) {
          return undefined;
        }
        rowWindow.scrollTo(identity);
        await tick();
        const row = renderedRow(identity);
        if (row !== undefined) {
          rowWindow.keepInView(row, () => wanted() || row.contains(document.activeElement));
        }
        return row;
      },
      release(identity) {
        if (revealing === identity) {
          revealing = undefined;
        }
      },
    });
  }
  // Where each body row goes: every row, or in a virtualized table the window's rows, each
  // after a spacer holding the rows skipped before it.
  const slots = $derived.by(() => {
    if (!virtualized) {
      return logical.map((identity, index) => ({ identity, index, gap: 0 }));
    }
    let end = 0;
    const indexes = rowWindow.indexes;
    const { bands } = bodySpans;
    let rendered = indexes;
    if (bands.size > 0) {
      // eslint-disable-next-line svelte/prefer-svelte-reactivity -- Temporary deduplication for this window.
      const wanted = new Set<number>();
      for (const index of indexes) {
        const band = bands.get(index);
        if (band === undefined) {
          wanted.add(index);
        } else if (!wanted.has(band.start)) {
          for (let row = band.start; row < band.end; row += 1) wanted.add(row);
        }
      }
      rendered = [...wanted].sort((a, b) => a - b);
    }
    return rowWindow.layout(rendered).map((row) => {
      const gap = Math.max(row.start - end, 0);
      end = row.start + row.size;
      return { identity: row.key, index: row.index, gap };
    });
  });
  const trailing = $derived.by(() => {
    if (!virtualized || slots.length === 0) {
      return 0;
    }
    const last = rowWindow.layout([slots[slots.length - 1]!.index])[0]!;
    return Math.max(rowWindow.total - (last.start + last.size), 0);
  });
  const sections = $derived.by(() => {
    const { bands, sectionStarts } = bodySpans;
    const groups: { start: number; spanning: boolean; rows: (typeof slots)[number][] }[] = [];
    for (const slot of slots) {
      const start = sectionStarts[slot.index] ?? 0;
      let group = groups.at(-1);
      if (group === undefined || group.start !== start) {
        group = { start, spanning: bands.has(start), rows: [] };
        groups.push(group);
      }
      group.rows.push(slot);
    }
    return groups;
  });
  // Measure rendered rows.
  $effect(() => {
    void slots;
    if (!virtualized || wrapper === undefined) {
      return;
    }
    const region = wrapper;
    untrack(() => {
      for (const row of region.querySelectorAll<HTMLElement>(
        'tbody > tr:not([data-hielo-spacer])',
      )) {
        const identity = identityOf(row);
        const index = identity === undefined ? undefined : logicalIndex.get(identity);
        if (index !== undefined) {
          row.dataset['index'] = String(index);
          rowWindow.measure(row);
        }
      }
      rowWindow.prune();
    });
  });
  // TableRoot reserves the sticky inset in normal flow with the table's top margin.
  // Both the row window and focus clearance need that space as well as the header's height.
  $effect(() => {
    const region = wrapper;
    const table = virtualized ? region?.querySelector('table') : undefined;
    const head = table?.tHead;
    if (!region || !table || !head) {
      return;
    }
    const hasOffset = props.stickyHeader === true && props.stickyHeaderOffset !== undefined;
    const measureOrigin = () => {
      const offset = hasOffset ? Number.parseFloat(getComputedStyle(table).marginTop) || 0 : 0;
      bodyOrigin = head.offsetHeight + offset;
    };
    measureOrigin();
    const observer = new ResizeObserver(measureOrigin);
    observer.observe(head);
    if (hasOffset) {
      observer.observe(region);
    }
    return () => observer.disconnect();
  });
  $effect(() => {
    if (!virtualized || wrapper === undefined) {
      return;
    }
    const region = wrapper;
    region.addEventListener('focusin', onRegionFocusin);
    return () => region.removeEventListener('focusin', onRegionFocusin);
  });
  function onRegionFocusin(event: FocusEvent) {
    const row = (event.target as Element).closest('tbody > tr');
    const identity = row === null ? undefined : identityOf(row);
    if (identity !== undefined) {
      focusedRow = identity;
      if (revealing === identity) {
        revealing = undefined;
      }
    }
  }
  function rootStatusText(state: RootStatus['state'], text: string): string {
    return props.rootStatusText?.({ state, text }) ?? text;
  }

  const canRetryRoot = $derived(retryable(collection.error));

  function retry() {
    announcer.announce(t.states.loading);
    collection.retry();
  }

  // Announcements of settled results, selection counts, pages and failures.
  const announcements = announceCollection(collection, announcer, locale, (detail) =>
    props.resultAnnouncement?.(detail),
  );

  // Return to the top when the root result set is replaced.
  let wrapper = $state<HTMLElement>();

  const activationControlsClass = spaceBetweenClass({ size: 2, align: 'end' });
  const rowClickExclusions = [
    'table',
    'a',
    'button',
    'form',
    'input',
    'label',
    'select',
    'summary',
    'textarea',
    '[contenteditable]:not([contenteditable="false"])',
    '[tabindex]:not(td, th)',
    '[role="button"], [role="checkbox"], [role="link"], [role="switch"]',
    '[popover]',
    'dialog',
    '.hielo-grip',
  ].join(', ');

  function activateRow(rowId: ResourceId | undefined, event: MouseEvent) {
    const activation = props.rowActivation;
    if (activation === undefined || rowId === undefined || event.defaultPrevented) return;
    const row = rowById.get(rowId);
    if (row !== undefined && !row.stale && !collection.isDisabled(rowId)) {
      activation.onActivate(row.record);
    }
  }

  $effect(() => {
    const region = wrapper;
    if (region === undefined || props.rowActivation === undefined) return;

    // Listen after the authored controls, including handlers delegated by Svelte.
    return on(region, 'click', (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      for (const target of event.composedPath()) {
        if (target instanceof HTMLTableRowElement) {
          if (
            target.parentElement?.matches('tbody') &&
            target.closest('table')?.parentElement === region
          ) {
            activateRow(target.dataset['rowKey'], event);
          }
          return;
        }
        if (target instanceof Element && target.matches(rowClickExclusions)) return;
      }
    });
  });

  // Rearranging a hierarchical table: rows drag from anywhere outside a control (and from the
  // grip on touch), and each row's actions gain Move…, Move up and Move down.
  const rowElement = (rowId: ResourceId) =>
    wrapper?.querySelector<HTMLElement>(`tbody > tr[data-row-key="${CSS.escape(rowId)}"]`) ??
    undefined;
  const rearranger = createRearranger<T>({
    rearrange: () => (hierarchical ? props.rearrange : undefined),
    collection,
    messages: () => locale.messages,
    format: () => locale.format,
    entries: () => entries,
    label: labelOf,
    announce: (text, assertive) => announcer.announce(text, { assertive: assertive === true }),
    region: () => wrapper,
    itemAt: (element) => {
      const row = element.closest<HTMLElement>('tbody > tr[data-row-key]');
      return row === null ? undefined : { id: row.dataset['rowKey']!, element: row };
    },
    unavailable: (rowId) => {
      const row = rowById.get(rowId);
      if (row === undefined) {
        return t.actions.unavailable;
      }
      if (row.stale) {
        return t.states.loading;
      }
      // As the tree orders them: a disabled row says why before an action in progress does.
      return (
        refusal(rowId) ??
        (runner.status(`row:${rowId}`)?.state === 'pending' ? t.actions.inProgress : undefined)
      );
    },
    // After the move has rendered: the moved row if it is shown, else the row now at its former
    // place, revealed first in a virtualized table.
    focus: (rowId, formerIndex) =>
      void (async () => {
        await tick();
        const wanted = logicalIndex.has(`=${rowId}`)
          ? `=${rowId}`
          : logical[Math.min(formerIndex, logical.length - 1)];
        if (wanted === undefined) {
          return;
        }
        let row = renderedRow(wanted);
        if (row === undefined && virtualized) {
          revealing = wanted;
          await tick();
          rowWindow.scrollTo(wanted);
          await tick();
          row = renderedRow(wanted);
          if (revealing === wanted) {
            revealing = undefined;
          }
        }
        if (row !== undefined) {
          moveFocus(row);
        }
      })(),
  });
  // A drag under way ends with the table.
  $effect(() => () => rearranger.drag.dispose());
  $effect(() => {
    const region = wrapper;
    if (region === undefined || !rearranging) {
      return;
    }
    const down = (event: PointerEvent) => {
      const row = (event.target as Element).closest<HTMLElement>('tbody > tr[data-row-key]');
      if (row !== null && region.contains(row) && currentEdit === undefined) {
        rearranger.drag.pointerdown(event, row.dataset['rowKey']!, 'item');
      }
    };
    region.addEventListener('pointerdown', down);
    return () => region.removeEventListener('pointerdown', down);
  });
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- bookkeeping, not state
  const rowMenus = new Map<ResourceId, Menu>();

  // Resolve the row from the event. Selection and row activation have their own gestures.
  $effect(() => {
    const region = wrapper;
    if (region === undefined || !hasRowMenu) {
      return;
    }
    function openRowMenu(event: MouseEvent | KeyboardEvent) {
      const target = event.target;
      if (event.defaultPrevented || !(target instanceof Element)) return;
      const row = target.closest('tr');
      const rowId = row?.dataset['rowKey'];
      const ownContext = target.closest(
        'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [popover], dialog',
      );
      if (
        !row ||
        rowId === undefined ||
        row.parentElement?.tagName !== 'TBODY' ||
        target.closest('table')?.parentElement !== region ||
        row.hasAttribute('data-stale') ||
        runner.status(`row:${rowId}`)?.state === 'pending' ||
        row.contains(ownContext)
      ) {
        return;
      }
      const menu = rowMenus.get(rowId);
      if (menu === undefined) return;

      event.preventDefault();
      const anchor = target.closest<HTMLElement>('td, th') ?? row;
      const focusRoot = row.getRootNode() as Document | ShadowRoot;
      const focus = focusRoot.activeElement;
      const restoreFocus = focus instanceof HTMLElement && row.contains(focus) ? focus : undefined;
      afterContextPress(event, () => {
        if (row.isConnected) menu.openMenu(anchor, restoreFocus);
      });
    }
    const stopPointer = on(region, 'contextmenu', openRowMenu);
    const stopKeyboard = on(region, 'keydown', (event) => {
      if (
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10'))
      ) {
        openRowMenu(event);
      }
    });
    return () => {
      stopPointer();
      stopKeyboard();
    };
  });
  // A row's menu: the consumer's actions under their own namespace, then the built-in ones, so
  // no consumer action id can be taken for a built-in.
  const ACTION = 'action:';
  function rowMenuItems(rowId: ResourceId) {
    return [
      ...menuItems('row', [rowId]).map((item) => ({ ...item, id: `${ACTION}${item.id}` })),
      ...rearranger.menuItems(rowId),
    ];
  }
  let revision = untrack(() => collection.viewRevision);
  $effect(() => {
    const next = collection.viewRevision;
    untrack(() => {
      if (next !== revision && wrapper) {
        revision = next;
        wrapper.scrollTop = 0;
        if (wrapper.getBoundingClientRect().top < 0) {
          wrapper.scrollIntoView({ block: 'start' });
        }
      }
    });
  });

  // Inline editing: one current edit in the table, keyed by row and column.
  let currentEdit = $state<string>();
  /** An editor starts from the raw value, never from formatted display text. */
  function editText(column: TableColumn<T>, value: T): string {
    const raw = column.value(value);
    return raw === null || raw === undefined ? '' : String(raw);
  }

  let root = $state<TableRoot>();
  /** Where focus belongs when the element that had it is gone: the grid's active cell, or the table. */
  export function focusTarget(): HTMLElement | undefined {
    return root?.focusTarget() ?? wrapper;
  }
</script>

<div
  class="hielo-table"
  class:hielo-table--rearrange={rearranging}
  data-hielo-density={preferences?.density}
  style:--_hielo-table-min-width={fixedMinWidth}
>
  <div class="hielo-table__toolbar {rowClass}">
    {#if props.showTextSearch !== false && capabilities.textSearch}
      <TextFilter
        {collection}
        label={t.table.search({ label: props.label })}
        placeholder={t.table.searchPlaceholder}
      />
    {/if}
    {#if capabilities.filtering && ((props.filters?.length ?? 0) > 0 || collection.query.filter !== undefined)}
      <PropertyFilter
        {collection}
        properties={props.filters ?? []}
        label={t.table.filter({ label: props.label })}
        groupCreation={props.groupCreation}
        onChange={announcements.filterChanged}
      />
    {/if}
    {#if props.toolbar}{@render props.toolbar()}{/if}
    {#if sortMenuItems.length > 0}
      <Menu
        label={t.sorting.addOrReverse}
        items={sortMenuItems}
        onItemClick={(columnId) => sortBy(columnId, true)}
      />
    {/if}
    {#if remoteGroup}
      {@const group = remoteGroup}
      <Button
        onclick={() => {
          if (activeGroup) collection.clearGroupSelection();
          else collection.selectWholeGroup(group.key);
        }}
      >
        {activeGroup
          ? t.table.clearGroupSelection
          : t.table.selectRemoteGroup({ name: group.label })}
      </Button>
      {#if activeGroup}
        <Button
          bind:element={groupPreviewButton}
          loading={groupPreview?.status === 'pending'}
          onclick={() => void collection.previewSelectedGroup(group.previewLimit ?? 100)}
        >
          {t.table.previewGroupTargets}
        </Button>
        {#if configuredGroupAction && collection.canExecuteGroupAction}
          {@const action = configuredGroupAction}
          <Button
            disabled={!collection.canRequestGroupAction}
            onclick={() => reviewGroupAction(action.key)}
          >
            {action.label}
          </Button>
        {/if}
      {/if}
    {/if}
    <span class="hielo-table__spacer"></span>
    {#if mode !== 'none'}
      <span class="hielo-table__summary">
        {t.states.selected(count(selectedCount))}
        {#if selectedCount > 0}
          <Button onclick={() => collection.clearSelection()}>{t.table.clearSelection}</Button>
        {/if}
      </span>
    {/if}
    {#if bulkActions.length > 0 && mode === 'multiple'}
      {#if bulkStatus?.state === 'pending'}
        <StatusIndicator type="in-progress">
          {t.actions.pending({ label: bulkStatus.label })}
        </StatusIndicator>
      {:else if bulkStatus?.state === 'failed'}
        <StatusIndicator type="error">
          {t.actions.failedWith({
            label: bulkStatus.label,
            message: bulkStatus.message ?? t.actions.failed,
          })}
        </StatusIndicator>
      {/if}
      <Menu
        label={t.actions.actions}
        items={bulkMenuItems}
        disabled={!bulkEligible || bulkStatus?.state === 'pending'}
        disabledReason={bulkStatus?.state === 'pending'
          ? t.actions.inProgress
          : selectedCount === 0
            ? t.actions.selectFirst
            : t.actions.noneApplies}
        onItemClick={(actionId) => runAction('selection', selectedIds, actionId)}
      />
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
    <TablePreferences
      {collection}
      columns={props.columns}
      columnGroups={props.columnGroups}
      {preferences}
      pageSizes={props.pageSizes}
      showWrapLines={props.showWrapLines}
      showStripedRows={props.showStripedRows}
      stickyColumnChoices={props.showStickyColumns
        ? { defaults: props.stickyColumns, selection: hasSelection, actions: hasRowControls }
        : undefined}
      onPreferencesChange={proposePreferences}
    />
  </div>

  {#snippet customRootError(state: RootErrorStatus['state'], text: string, canRetry: boolean)}
    <span class="hielo-visually-hidden">{text}</span>
    <div aria-hidden="true" inert>{@render props.rootError?.({ state, text })}</div>
    {#if canRetry}<Button onclick={retry}>{t.states.retry}</Button>{/if}
  {/snippet}

  {#if collection.status === 'error' && collection.rows.length > 0}
    {@const text = rootStatusText('refresh-error', refreshText(collection.error, t.states))}
    <div class="hielo-table__alert {rowClass}">
      {#if props.rootError}
        {@render customRootError('refresh-error', text, canRetryRoot)}
      {:else}
        <StatusIndicator type="error">{text}</StatusIndicator>
        {#if canRetryRoot}<Button onclick={retry}>{t.states.retry}</Button>{/if}
      {/if}
    </div>
  {/if}

  {#if remoteGroup}
    <div role="region" aria-label={t.table.groupTargetPreview}>
      <div aria-live="polite">
        {#if groupPreview?.status === 'available'}
          {#if !groupPreview.exhaustive}
            <p>{t.table.partialGroupPreview}</p>
          {/if}
          <p>
            {groupPreview.exactCount === undefined
              ? t.table.unknownGroupCount
              : t.table.groupTargetCount(count(groupPreview.exactCount))}
          </p>
        {:else if groupPreview?.status === 'pending'}
          <p>{t.table.groupPreviewPending}</p>
        {:else if groupPreview?.status === 'expired'}
          <p>{t.table.groupPreviewExpired}</p>
        {:else if groupPreview?.status === 'unavailable'}
          <p>{t.table.groupPreviewUnavailable}</p>
        {:else if groupPreview?.status === 'error'}
          <p>{t.table.groupPreviewError}</p>
        {:else if groupRetiredByFilter}
          <p>{t.table.groupRetiredByFilter}</p>
        {/if}
      </div>
      {#if groupPreview?.status === 'available' && groupPreview.ids.length > 0}
        <ul>
          {#each groupPreview.ids as target (target)}
            <li>{target}</li>
          {/each}
        </ul>
      {/if}
    </div>
  {/if}

  {#if groupActionText !== undefined}
    <p role="status">{groupActionText}</p>
  {/if}

  {#if configuredGroupAction && collection.canExecuteGroupAction}
    <Dialog
      open={groupConfirmation !== undefined}
      header={t.table.groupActionConfirmTitle({ action: configuredGroupAction?.label ?? '' })}
      onDismiss={cancelGroupReview}
      returnFocus={() => groupPreviewButton}
    >
      {#if groupConfirmation}
        <p>
          {t.table.groupActionConfirmTargets({
            ...count(groupConfirmation.ids.length),
            name: remoteGroup?.label ?? '',
          })}
        </p>
        <ul>
          {#each groupConfirmation.ids as target (target)}
            <li>{target}</li>
          {/each}
        </ul>
      {/if}
      {#snippet footer()}
        <Button onclick={cancelGroupReview}>{t.dialogs.cancel}</Button>
        <Button
          variant="primary"
          onclick={() => {
            if (groupConfirmation !== undefined) void collection.confirmGroupAction();
          }}
        >
          {t.dialogs.confirm}
        </Button>
      {/snippet}
    </Dialog>
  {/if}

  {#snippet selectionHeader(rowspan?: number)}
    <TableHeaderCell
      kind="select"
      {rowspan}
      class="hielo-table__select"
      sticky={placeOf('s:select')}
    >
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
      {:else}
        <span class="hielo-visually-hidden">{t.table.selectionHeader}</span>
      {/if}
    </TableHeaderCell>
  {/snippet}

  {#snippet leafHeader(position: number, rowspan?: number)}
    {@const entry = arranged[position]!}
    {@const column = entry.column}
    {@const at = sort.findIndex((rule) => rule.columnId === column.id)}
    {@const rule = at >= 0 ? sort[at] : undefined}
    <TableHeaderCell
      column={column.id}
      {rowspan}
      align={column.align}
      sticky={placeOf(`c:${column.id}`)}
      id={hasColumnGroups ? leafHeaderId(position) : undefined}
      headers={ancestorHeaders(position).join(' ') || undefined}
      sort={at === 0 ? (rule?.direction === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      {#if sortable(column)}
        <button
          type="button"
          class="hielo-table__sort"
          aria-describedby={at > 0 ? `${id}-sort-${position}` : undefined}
          onclick={(event) => sortBy(column.id, event.shiftKey)}
        >
          {#if column.headerCell}{@render column.headerCell()}{:else}{column.header}{/if}
          <Icon
            name={rule === undefined
              ? 'sortable'
              : rule.direction === 'asc'
                ? 'sort-ascending'
                : 'sort-descending'}
          />
          {#if at > 0}
            <span class="hielo-table__priority" aria-hidden="true">{at + 1}</span>
            <span class="hielo-visually-hidden" id="{id}-sort-{position}">
              {t.sorting.priority({
                positionText: locale.format.number(at + 1),
                direction: rule?.direction === 'asc' ? t.sorting.ascending : t.sorting.descending,
              })}
            </span>
          {/if}
        </button>
      {:else if column.headerCell}
        {@render column.headerCell()}
      {:else}
        {column.header}
      {/if}
      {#if column.resizable !== false}
        <ColumnResizer
          label={t.table.resize({ column: column.header })}
          minWidth={entry.minWidth}
          maxWidth={entry.maxWidth}
          onResize={(width, commit) => resize(column.id, width, commit)}
          onCancel={() => dropPreview(column.id)}
        />
      {/if}
    </TableHeaderCell>
  {/snippet}

  {#snippet actionsHeader(rowspan?: number)}
    <TableHeaderCell
      kind="actions"
      {rowspan}
      class="hielo-table__actions"
      sticky={placeOf('s:actions')}
    >
      <span class="hielo-visually-hidden">{t.actions.actions}</span>
    </TableHeaderCell>
  {/snippet}

  <TableRoot
    bind:this={root}
    bind:region={wrapper}
    label={props.label}
    {grid}
    treegrid={hierarchical}
    onExpandChange={(key, open) => (open ? collection.expand(key) : collection.collapse(key))}
    onRowSelect={(key, intent) => selectFromRow(key, intent.range)}
    rowCount={rowPosition(bodyRows + headRows)}
    columnCount={positioned ? columnCount : undefined}
    multiselectable={mode === 'multiple'}
    busy={collection.status === 'loading' || emptyState === 'loading'}
    description={sortSummary === '' ? undefined : sortSummary}
    fixedLayout={anyWidth || virtualized}
    stickyHeader={props.stickyHeader}
    stickyHeaderOffset={props.stickyHeaderOffset}
    maxHeight={props.virtualization?.height ?? props.maxHeight}
  >
    {#if hasColumnGroups}
      <!-- One physical column group per run, so a group header spans exactly its columns. -->
      {#if hasSelection}<colgroup><col class="hielo-table__col-select" /></colgroup>{/if}
      {#each headerRows[0] ?? [] as cell (cell.start)}
        <colgroup>
          {#each arranged.slice(cell.start, cell.start + cell.span) as entry (entry.column.id)}
            {@const width = widthOf(entry)}
            <col style:width={width === undefined ? undefined : `${width}px`} />
          {/each}
        </colgroup>
      {/each}
      {#if hasRowControls}<colgroup><col class="hielo-table__col-actions" /></colgroup>{/if}
    {:else}
      <colgroup>
        {#if hasSelection}<col class="hielo-table__col-select" />{/if}
        {#each arranged as entry (entry.column.id)}
          {@const width = widthOf(entry)}
          <col style:width={width === undefined ? undefined : `${width}px`} />
        {/each}
        {#if hasRowControls}<col class="hielo-table__col-actions" />{/if}
      </colgroup>
    {/if}
    <TableHead>
      {#each headerRows as row, level (level)}
        <TableRow
          kind={level === 0 ? 'group-header' : `group-header:${level}`}
          rowIndex={rowPosition(level + 1)}
        >
          {#if hasSelection}
            {#if spanningHeaders && level === 0}
              {@render selectionHeader(headRows)}
            {:else if !spanningHeaders}
              <TableHeaderCell kind="select-group" sticky={placeOf('s:select')}></TableHeaderCell>
            {/if}
          {/if}
          {#each row as cell (cell.start)}
            {@const leaf = arranged[cell.start]!.column.id}
            {#if cell.kind === 'group'}
              <TableHeaderCell
                kind="group:{cell.group.id}"
                group={level === 0}
                id={groupIds.get(cell.group.id)}
                headers={ancestorHeaders(cell.start, level).join(' ') || undefined}
                colspan={cell.span}
                sticky={cell.span === 1 ? placeOf(`c:${leaf}`) : undefined}
              >
                {cell.group.header}
              </TableHeaderCell>
            {:else}
              {#each arranged.slice(cell.start, cell.start + cell.span) as entry, offset (entry.column.id)}
                {@const position = cell.start + offset}
                {#if !spanningHeaders}
                  <TableHeaderCell
                    kind="group-gap:{entry.column.id}"
                    sticky={placeOf(`c:${entry.column.id}`)}
                  ></TableHeaderCell>
                {:else if topology.leaves[position]?.ancestors.length === level}
                  {@render leafHeader(position, headRows - level)}
                {/if}
              {/each}
            {/if}
          {/each}
          {#if hasRowControls}
            {#if spanningHeaders && level === 0}
              {@render actionsHeader(headRows)}
            {:else if !spanningHeaders}
              <TableHeaderCell kind="actions-group" sticky={placeOf('s:actions')}></TableHeaderCell>
            {/if}
          {/if}
        </TableRow>
      {/each}
      <TableRow kind="header" rowIndex={rowPosition(headRows)}>
        {#if hasSelection && !spanningHeaders}
          {@render selectionHeader()}
        {/if}
        {#each arranged as entry, position (entry.column.id)}
          {#if !spanningHeaders || topology.leaves[position]?.ancestors.length === headerRows.length}
            {@render leafHeader(position)}
          {/if}
        {/each}
        {#if hasRowControls && !spanningHeaders}
          {@render actionsHeader()}
        {/if}
      </TableRow>
    </TableHead>
    {#if emptyState !== undefined}
      <TableBody>
        {#if emptyState === 'loading'}
          {@const text = rootStatusText('loading', t.states.loading)}
          <TableRow kind="state" rowIndex={rowPosition(headRows + 1)}>
            <TableBodyCell kind="state" colspan={columnCount}>
              {#if props.loading}
                <span class="hielo-visually-hidden">{text}</span>
                <div aria-hidden="true" inert>{@render props.loading(text)}</div>
              {:else}
                {#if props.rootStatusText}<span aria-hidden="true">{text}</span>{/if}
                <Skeleton
                  variant="cells"
                  rows={skeletonRows}
                  columns={arranged.length}
                  label={text}
                />
              {/if}
            </TableBodyCell>
          </TableRow>
        {:else if emptyState === 'failed'}
          <TableRow kind="state" rowIndex={rowPosition(headRows + 1)}>
            <TableBodyCell kind="state" colspan={columnCount}>
              {#if props.error}
                {@render props.error(collection.error, retry)}
              {:else}
                {@const expired = collection.grouped?.state.rootStatus === 'expired'}
                {@const canRetry = expired || canRetryRoot}
                {@const text = rootStatusText(
                  'load-error',
                  expired ? t.table.groupListingExpired : errorText(collection.error, t.states),
                )}
                {#if props.rootError}
                  {@render customRootError('load-error', text, canRetry)}
                {:else}
                  <ErrorState message={text} onRetry={canRetry ? retry : undefined} />
                {/if}
              {/if}
            </TableBodyCell>
          </TableRow>
        {:else}
          <TableRow kind="state" rowIndex={rowPosition(headRows + 1)}>
            <TableBodyCell kind="state" colspan={columnCount}>
              <CollectionEmptyState {collection} kind={emptyState} empty={props.empty} />
            </TableBodyCell>
          </TableRow>
        {/if}
      </TableBody>
    {:else}
      {#each sections as section, at (section.start)}
        {#if section.spanning}
          {@render spacerBody(section.rows[0]?.gap ?? 0)}
        {/if}
        <TableBody>
          {#each section.rows as slot (slot.identity)}
            {#if !section.spanning}{@render spacer(slot.gap)}{/if}
            {@render bodyRow(slot.index)}
          {/each}
          {#if !section.spanning && at === sections.length - 1}
            {@render spacer(trailing)}
          {/if}
        </TableBody>
      {/each}
      {#if sections.at(-1)?.spanning}
        {@render spacerBody(trailing)}
      {/if}
    {/if}
  </TableRoot>

  {#snippet spacer(gap: number)}
    {#if gap > 0}
      <tr class="hielo-table__spacer" data-hielo-spacer aria-hidden="true">
        <td colspan={columnCount} style:height="{gap}px"></td>
      </tr>
    {/if}
  {/snippet}

  {#snippet spacerBody(gap: number)}
    {#if gap > 0}
      <tbody aria-hidden="true">{@render spacer(gap)}</tbody>
    {/if}
  {/snippet}

  {#snippet bodyRow(index: number)}
    {#if hierarchical}
      {@const entry = entries[index]}
      {#if entry?.kind === 'resource'}
        {@render resourceRow(entry.row, index, entry.position)}
      {:else if entry !== undefined}
        {@render childStateRow(entry, index)}
      {/if}
    {:else}
      {@const item = collection.displayRows[index]}
      {@const grouped = collection.grouped}
      {@const listingRow = grouped?.state.rows[index]}
      {#if item?.kind === 'resource'}
        {@render resourceRow(item.row, index, undefined, listingRow?.depth)}
      {:else if grouped && listingRow?.kind === 'group'}
        {@const key = listingRow.group.key}
        {@const name = listingRow.group.label}
        {@const scope = { kind: 'group' as const, key }}
        {@const child = grouped.state.children.get(key)}
        <TableRow kind={listingRow.key.slice(1)} rowIndex={rowPosition(index + headRows + 1)}>
          <TableHeaderCell kind="classification" colspan={columnCount} ariaLabel={name}>
            <span class="hielo-table__group-label" style:--_hielo-level={listingRow.depth}>
              {#if listingRow.childListing !== 'empty'}
                <Button
                  variant="icon"
                  class="hielo-table__group-toggle"
                  ariaLabel={listingRow.expanded
                    ? t.table.collapseListedGroup({ name })
                    : t.table.expandListedGroup({ name })}
                  aria-expanded={listingRow.expanded}
                  onclick={() => grouped.toggle(key)}
                >
                  {#snippet icon()}<Icon name="chevron-down" />{/snippet}
                </Button>
              {/if}
              {name}
              {#if listingRow.expanded}
                {#if child?.status === 'error'}
                  <StatusIndicator type="error">
                    {@render branchStatusContent(
                      scope,
                      name,
                      'error',
                      t.states.loadFailedIn({ name }),
                    )}
                  </StatusIndicator>
                  <Button
                    ariaLabel={t.states.loadFailedInRetry({ name })}
                    onclick={() => grouped.retry(key)}
                  >
                    {t.states.retry}
                  </Button>
                {:else if listingRow.childListing === 'partial'}
                  {@const loading = child?.status === 'loading'}
                  {@const loadingText = t.states.loadingIn({ name })}
                  <Button
                    {loading}
                    loadingDescription={loading ? loadingText : undefined}
                    onclick={() => grouped.loadMore(key)}
                  >
                    {@render branchStatusContent(
                      scope,
                      name,
                      loading ? 'loading' : 'more',
                      loading ? loadingText : t.states.showMoreIn({ name }),
                    )}
                  </Button>
                {:else if child?.status === 'loading'}
                  <StatusIndicator type="loading">
                    {@render branchStatusContent(
                      scope,
                      name,
                      'loading',
                      t.states.loadingIn({ name }),
                    )}
                  </StatusIndicator>
                {/if}
              {:else if listingRow.childListing === 'empty' && child?.status === 'loaded'}
                <span class="hielo-table__empty-children">
                  {@render branchStatusContent(scope, name, 'empty', t.states.noItemsIn({ name }))}
                </span>
              {/if}
            </span>
          </TableHeaderCell>
        </TableRow>
      {:else if item?.kind === 'group'}
        {@const group = pageGroupsByKey.get(item.groupKey)}
        <TableRow kind={item.key.slice(1)} rowIndex={rowPosition(index + headRows + 1)}>
          <TableHeaderCell kind="classification" colspan={columnCount}>
            {#if mode === 'multiple' && group !== undefined}
              <SelectionControl
                type="checkbox"
                label={t.table.selectPageGroup({ name: item.groupKey })}
                checked={group.checked}
                indeterminate={group.indeterminate}
                disabled={group.disabled}
                onToggle={() => collection.togglePageGroup(item.groupKey)}
              />
            {/if}
            {item.groupKey}
          </TableHeaderCell>
        </TableRow>
      {/if}
    {/if}
  {/snippet}

  {#snippet branchStatusContent(
    scope: BranchScope<T>,
    name: string,
    state: BranchStatus<T>['state'],
    text: string,
  )}
    {#if props.branchStatus}
      {@render props.branchStatus({ scope, name, state, text })}
    {:else}
      {text}
    {/if}
  {/snippet}
  {#snippet childStateRow(entry: Exclude<DisplayEntry<T>, { kind: 'resource' }>, index: number)}
    {@const parent = entry.parent.record}
    {@const name = labelOf(parent)}
    {@const scope = { kind: 'resource' as const, parent }}
    <TableRow
      kind={entry.key}
      rowIndex={rowPosition(index + headRows + 1)}
      level={entry.position.level}
      positionInSet={entry.position.positionInSet}
      setSize={entry.position.setSize}
    >
      <TableBodyCell kind="state" colspan={columnCount}>
        <span class="hielo-table__child-state" style:--_hielo-level={entry.position.level}>
          {#if entry.kind === 'loading'}
            <StatusIndicator type="loading">
              {@render branchStatusContent(scope, name, 'loading', t.states.loadingIn({ name }))}
            </StatusIndicator>
          {:else if entry.kind === 'error'}
            <StatusIndicator type="error">
              {@render branchStatusContent(scope, name, 'error', t.states.loadFailedIn({ name }))}
            </StatusIndicator>
            <Button onclick={() => collection.retry(parent.id)}>
              {t.states.retry}
            </Button>
          {:else if entry.kind === 'more'}
            <Button onclick={() => collection.loadMore(parent.id)}>
              {@render branchStatusContent(scope, name, 'more', t.states.showMoreIn({ name }))}
            </Button>
          {:else}
            <span class="hielo-table__empty-children">
              {@render branchStatusContent(scope, name, 'empty', t.states.noItemsIn({ name }))}
            </span>
          {/if}
        </span>
      </TableBodyCell>
    </TableRow>
  {/snippet}
  {#snippet resourceRow(
    row: CollectionRow<T>,
    index: number,
    position: HierarchyPosition | undefined,
    classificationDepth?: number,
  )}
    {@const record = row.record}
    {@const name = labelOf(record)}
    {@const reason = disabledReason(record.id)}
    {@const disabled = collection.isDisabled(record.id)}
    {@const status = runner.status(`row:${record.id}`)}
    <TableRow
      key={record.id}
      rowIndex={rowPosition(index + headRows + 1)}
      selected={hasSelection ? collection.selection.selected.has(record.id) : undefined}
      stale={row.stale}
      shaded={preferences?.stripedRows === true && index % 2 === 1}
      level={position?.level}
      positionInSet={position?.positionInSet}
      setSize={position?.setSize}
      expanded={row.expandable ? row.expanded : undefined}
    >
      {#if hasSelection}
        <TableBodyCell kind="select" class="hielo-table__select" sticky={placeOf('s:select')}>
          <SelectionControl
            type={mode === 'single' ? 'radio' : 'checkbox'}
            name="{id}-selection"
            label={t.table.selectRow({ name })}
            checked={collection.selection.selected.has(record.id)}
            disabled={disabled || row.stale}
            disabledReason={row.stale ? t.states.loading : reason}
            onToggle={(shift) => toggleRow(record.id, shift)}
          />
        </TableBodyCell>
      {/if}
      {#each arranged as entry, columnPosition (entry.column.id)}
        {@const column = entry.column}
        {@const rowspan = bodySpans.cells.get(column.id)?.get(index)}
        {@const text = rowspan === 0 ? '' : cellText(column, record.value, locale.format)}
        {#if column === headerColumn}
          <TableHeaderCell
            column={column.id}
            align={column.align}
            sticky={placeOf(`c:${column.id}`)}
            id={hasColumnGroups ? rowHeaderId(index) : undefined}
            headers={cellHeaders(columnPosition)}
          >
            {#if position !== undefined}
              <span class="hielo-table__tree-cell" style:--_hielo-level={position.level}>
                {#if rearranging}
                  <span
                    class="hielo-grip"
                    aria-hidden="true"
                    onpointerdown={(event) => {
                      event.stopPropagation();
                      rearranger.drag.pointerdown(event, record.id, 'grip');
                    }}
                  >
                    <Icon name="grip" />
                  </span>
                {/if}
                <ExpandToggle
                  expandable={row.expandable}
                  expanded={row.expanded}
                  onToggle={() => {
                    collection.toggle(record.id);
                    wrapper
                      ?.querySelector<HTMLElement>(
                        `tbody > tr[data-row-key="${CSS.escape(record.id)}"]`,
                      )
                      ?.focus();
                  }}
                />
                <span class="hielo-table__tree-label">{@render content(column, text)}</span>
              </span>
            {:else if classificationDepth !== undefined}
              <span class="hielo-table__group-label" style:--_hielo-level={classificationDepth}>
                {@render content(column, text)}
              </span>
            {:else}
              {@render content(column, text)}
            {/if}
            {#if remoteGroup && !row.stale && previewIds.has(record.id)}
              <Button
                onclick={(event) => {
                  const trigger = event.currentTarget;
                  collection.excludeGroupMember(record.id);
                  void tick().then(() => {
                    if (!trigger.isConnected && document.activeElement === document.body) {
                      groupPreviewButton?.focus();
                    }
                  });
                }}
              >
                {t.table.excludeGroupMember({ row: name, group: remoteGroup.label })}
              </Button>
            {/if}
          </TableHeaderCell>
        {:else if rowspan !== 0}
          <TableBodyCell
            column={column.id}
            align={column.align}
            sticky={placeOf(`c:${column.id}`)}
            {rowspan}
            headers={cellHeaders(columnPosition, index)}
          >
            {@render content(column, text)}
          </TableBodyCell>
        {/if}
        {#snippet content(column: TableColumn<T>, text: string)}
          {#snippet displayCell()}
            {#if column.cell}
              {@render column.cell(row)}
            {:else if preferences?.wrapLines === false}
              <span class="hielo-table__nowrap">{text}</span>
            {:else}
              {text}
            {/if}
          {/snippet}
          {#if column.edit}
            {@const editKey = JSON.stringify([record.id, column.id])}
            <EditableCell
              {record}
              initial={editText(column, record.value)}
              edit={column.edit}
              label={t.table.cell({ column: column.header, name })}
              current={currentEdit === editKey}
              disabled={row.stale || disabled}
              disabledReason={row.stale ? undefined : refusal(record.id)}
              display={displayCell}
              onClaim={() => (currentEdit = editKey)}
              onRelease={() => {
                if (currentEdit === editKey) {
                  currentEdit = undefined;
                }
              }}
              onAnnounce={(message, assertive) => announcer.announce(message, { assertive })}
              onBusyChange={(busy) => {
                const identity = `=${record.id}`;
                const count = (saving[identity] ?? 0) + (busy ? 1 : -1);
                const rest = Object.fromEntries(
                  Object.entries(saving).filter(([key]) => key !== identity),
                );
                saving = count > 0 ? { ...rest, [identity]: count } : rest;
              }}
            />
          {:else}
            {@render displayCell()}
          {/if}
        {/snippet}
      {/each}
      {#if hasRowControls}
        <TableBodyCell kind="actions" class="hielo-table__actions" sticky={placeOf('s:actions')}>
          {#if props.rowActivation}
            <div class={activationControlsClass}>
              <Button
                fullWidth
                disabled={row.stale || disabled}
                disabledReason={row.stale ? t.states.loading : refusal(record.id)}
                onclick={(event) => activateRow(record.id, event)}
              >
                {props.rowActivation.label(record)}
              </Button>
              {#if hasRowMenu}{@render rowMenu()}{/if}
            </div>
          {:else}
            {@render rowMenu()}
          {/if}
        </TableBodyCell>
        {#snippet rowMenu()}
          <span class="hielo-table__row-actions">
            {#if status?.state === 'pending'}
              <StatusIndicator type="in-progress">
                {t.actions.pending({ label: status.label })}
              </StatusIndicator>
            {:else if status?.state === 'failed'}
              <StatusIndicator type="error">
                {t.actions.failedWith({
                  label: status.label,
                  message: status.message ?? t.actions.failed,
                })}
              </StatusIndicator>
            {/if}
            <Menu
              bind:this={
                () => rowMenus.get(record.id),
                (menu: Menu | null | undefined) => {
                  if (menu) rowMenus.set(record.id, menu);
                  else rowMenus.delete(record.id);
                }
              }
              label={t.actions.actions}
              ariaLabel={t.actions.actionsFor({ name })}
              items={rowMenuItems(record.id)}
              disabled={status?.state === 'pending' || row.stale}
              disabledReason={row.stale ? t.states.loading : t.actions.inProgress}
              onItemClick={(menuId) => {
                if (menuId.startsWith(ACTION)) {
                  runAction('row', [record.id], menuId.slice(ACTION.length));
                } else {
                  rearranger.run(menuId, record.id);
                }
              }}
            />
          </span>
        {/snippet}
      {/if}
    </TableRow>
  {/snippet}
  {#if rearranging && props.rearrange !== undefined}
    <MoveDialog
      bind:open={rearranger.dialog.open}
      records={collection.loadedRecords()}
      ids={rearranger.dialog.ids}
      itemLabel={labelOf}
      isDestination={props.rearrange.isDestination}
      canMove={props.rearrange.canMove}
      onMove={(ids, target) => rearranger.move(ids, target)}
      returnFocus={() => (focusedRow === undefined ? undefined : rowElement(focusedRow.slice(1)))}
    />
  {/if}

  <div class="hielo-table__footer {rowClass}">
    {#if rootCount}
      {#if props.rootCount}
        <div class="hielo-table__count">
          <span class="hielo-visually-hidden">{rootCount.text}</span>
          <div aria-hidden="true" inert>{@render props.rootCount(rootCount)}</div>
        </div>
      {:else}
        <span class="hielo-table__count">{rootCount.text}</span>
      {/if}
    {/if}
    <Pagination
      {collection}
      label={t.table.pages({ label: props.label })}
      openEnd={props.paginationOpenEnd}
      jumpToPage={props.paginationJumpToPage}
      announcePageChanges={false}
      onNavigate={(page) => {
        announcements.pageRequested(page);
        if (collection.kind === 'remote') {
          announcer.announce(t.states.loading);
        }
      }}
    />
  </div>
  <LiveRegion {announcer} />
</div>

<style>
  .hielo-table__group-label {
    display: inline-flex;
    align-items: center;
    gap: var(--hielo-space-2);
    padding-inline-start: calc(var(--_hielo-level) * var(--hielo-tree-indent));
  }

  .hielo-table__group-label :global(.hielo-table__group-toggle[aria-expanded='false'] svg) {
    transform: rotate(-90deg);
  }

  .hielo-table__group-label
    :global(.hielo-table__group-toggle[aria-expanded='false']:dir(rtl) svg) {
    transform: rotate(90deg);
  }

  .hielo-table__spacer > td {
    padding: 0;
    border: 0;
    background: none;
  }

  .hielo-table__tree-cell,
  .hielo-table__child-state {
    display: flex;
    align-items: center;
    gap: var(--hielo-space-2);
    padding-inline-start: calc(var(--hielo-tree-indent) * (var(--_hielo-level) - 1));
  }

  .hielo-table__child-state {
    padding-inline-start: calc(var(--hielo-tree-indent) * var(--_hielo-level));
  }

  .hielo-table__tree-label {
    min-width: 0;
    overflow-wrap: break-word;
  }

  .hielo-table__nowrap {
    display: inline-block;
    max-inline-size: 100%;
    min-inline-size: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    vertical-align: middle;
    white-space: nowrap;
  }

  .hielo-table__empty-children {
    color: var(--hielo-color-text-secondary);
  }

  .hielo-table {
    display: grid;
    gap: var(--hielo-space-3);
    color: var(--hielo-color-text);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
  }

  .hielo-table__spacer {
    flex: 1 0 0;
  }

  .hielo-table__summary {
    display: inline-flex;
    align-items: center;
    gap: var(--hielo-space-2);
    color: var(--hielo-color-text-secondary);
  }

  .hielo-table__footer {
    justify-content: space-between;
  }

  .hielo-table__count {
    color: var(--hielo-color-text-secondary);
  }

  .hielo-table :global(.hielo-table__table > :is(thead, tbody) > tr > .hielo-table__select) {
    width: 2.5rem;
  }

  .hielo-table__col-select {
    width: 2.75rem;
  }

  .hielo-table :global(.hielo-table__table--fixed) {
    min-width: var(--_hielo-table-min-width, 0);
  }

  .hielo-table__col-actions {
    width: 8rem;
  }

  .hielo-table :global(.hielo-table__table > :is(thead, tbody) > tr > .hielo-table__actions) {
    text-align: end;
  }

  .hielo-table__row-actions {
    display: inline-flex;
    align-items: center;
    gap: var(--hielo-space-2);
  }

  .hielo-table__sort {
    display: inline-flex;
    align-items: center;
    min-height: var(--hielo-target-min, 0px);
    gap: var(--hielo-space-1);
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }

  .hielo-table__sort:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: calc(-1 * var(--hielo-focus-ring-width));
  }

  .hielo-table__priority {
    font-size: var(--hielo-font-size-1);
  }

  /* Rearranging: the dragged row, drop feedback, and the touch grip on coarse pointers. */
  .hielo-table--rearrange :global(tbody > tr[data-row-key]) {
    user-select: none;
  }

  .hielo-table--rearrange :global(tr[data-dragging]) {
    outline: 1px dashed var(--hielo-color-border-control);
    outline-offset: -1px;
  }

  .hielo-table--rearrange :global(tr[data-drop='inside']) {
    outline: 2px solid var(--hielo-color-focus-ring);
    outline-offset: -2px;
  }

  .hielo-table--rearrange :global(tr[data-drop='before']) {
    box-shadow: inset 0 2px 0 var(--hielo-color-focus-ring);
  }

  .hielo-table--rearrange :global(tr[data-drop='after']) {
    box-shadow: inset 0 -2px 0 var(--hielo-color-focus-ring);
  }

  .hielo-table--rearrange :global(tr[data-drop='refused']) {
    outline: 1px dashed var(--hielo-color-status-error, var(--hielo-color-border));
    outline-offset: -1px;
  }

  .hielo-grip {
    display: none;
    flex: none;
    align-items: center;
    justify-content: center;
    min-width: max(24px, var(--hielo-target-min));
    min-height: max(24px, var(--hielo-target-min));
    color: var(--hielo-color-text-secondary);
    touch-action: none;
    cursor: grab;
  }

  @media (pointer: coarse) {
    .hielo-grip {
      display: inline-flex;
    }
  }
</style>
