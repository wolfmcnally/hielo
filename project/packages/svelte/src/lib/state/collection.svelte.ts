import {
  checkQuery,
  classifyPageGroups,
  cloneQuery,
  createGroupedRequestCoordinator,
  createRequestCoordinator,
  currentCursor,
  DEFAULT_SELECTION_POLICY,
  deselect as deselectIn,
  deselectIds,
  EMPTY_SELECTION,
  executeGroupAction,
  filterEquals,
  FIRST_CURSOR_PAGE,
  nextCursorPage,
  planExpansion,
  previousCursorPage,
  previewGroupSelection,
  projectCollection,
  projectLoaded,
  queriesEqual,
  retainOnQueryChange,
  scopesEqual,
  searchTokens,
  select as selectIn,
  selectIds,
  selectAll as selectAllIn,
  selectRange as selectRangeIn,
  summarizeClassifiedPageGroup,
  toggleClassifiedPageGroup,
} from '@wolfmcnally/hielo-core';
import type {
  AbortHandle,
  ClassifiedPageSelection,
  CollectionQuery,
  CoordinatorState,
  CursorPages,
  ExpansionNode,
  FilterAccess,
  GroupedCoordinatorState,
  GroupActionExecutionResult,
  GroupSelectionPreview,
  GroupSelectionPreviewRequest,
  ProjectedRow,
  ResourceGroupKey,
  ResourceId,
  ResourceRecord,
  ResourceSource,
  SelectionContext,
  SelectionPolicy,
  SelectionState,
  SortColumn,
  SourceCapabilities,
  TargetState,
} from '@wolfmcnally/hielo-core';
import { untrack } from 'svelte';

import {
  copyIds,
  indexRecords,
  NO_IDS,
  NO_PROVENANCE,
  provenanceOf,
  withId,
  withoutId,
} from './snapshots.js';
import type { Provenance } from './snapshots.js';

/** A piece of state the controller owns, seeded from `initial`, or the consumer controls. */
export type Owned<V> = { readonly initial: V } | { readonly value: () => V };

/** Local data, projected synchronously; `records` may read reactive state. */
export interface LocalData<T> {
  readonly records: () => readonly ResourceRecord<T>[];
  readonly access: FilterAccess<T>;
  readonly columns: Readonly<Record<string, SortColumn<T>>>;
  /** A stable classification key for a record in flat local data. */
  readonly classify?: (record: ResourceRecord<T>) => string;
}

interface CommonOptions {
  readonly selection?: Partial<SelectionPolicy>;
  /** Which rows are disabled: the one authority for every view of this collection. */
  readonly isDisabled?: (id: ResourceId) => boolean;
  readonly query?: Owned<CollectionQuery>;
  readonly selected?: Owned<SelectionState>;
  readonly groupSelection?: Owned<RemoteGroupSelection | undefined>;
  readonly expanded?: Owned<ReadonlySet<ResourceId>>;
  readonly onQueryChange?: (query: CollectionQuery) => void;
  readonly onSelectionChange?: (selection: SelectionState) => void;
  readonly onGroupSelectionChange?: (selection: RemoteGroupSelection | undefined) => void;
  readonly onExpansionChange?: (expanded: ReadonlySet<ResourceId>) => void;
}

export type ResourceCollectionOptions<T> = CommonOptions &
  (
    | { readonly local: LocalData<T> }
    | {
        readonly source: ResourceSource<T>;
        /** Use the source's provider-authored group pages in place of resource root pages. */
        readonly grouped?: boolean;
        readonly childPageSize?: number;
        readonly createAbortHandle?: () => AbortHandle;
      }
  );

/** An accepted group intent. The provider establishes membership and eligibility. */
export type RemoteGroupSelection = Pick<
  GroupSelectionPreviewRequest,
  'groupKey' | 'scope' | 'excludedIds'
>;

export type RemoteGroupPreview =
  | { readonly status: 'pending' }
  | { readonly status: 'error'; readonly error: unknown }
  | GroupSelectionPreview;

/** Explicit confirmation and the outcome of one provider-owned group action. */
export type RemoteGroupAction =
  | {
      readonly status: 'confirmation' | 'pending';
      readonly actionKey: string;
      readonly groupKey: ResourceGroupKey;
      readonly ids: readonly ResourceId[];
    }
  | {
      readonly status: 'result';
      readonly actionKey: string;
      readonly groupKey: ResourceGroupKey;
      readonly result: GroupActionExecutionResult;
    };

/** A displayed row. `stale` rows came from an earlier query and take no part in selection. */
export interface CollectionRow<T> extends ProjectedRow<T> {
  readonly stale: boolean;
  /** The load state of this row's children, for remote data once requested. */
  readonly children?: TargetState<T>;
}

/** One logical display item. A classification header is never a resource row. */
export type CollectionDisplayRow<T> =
  | { readonly kind: 'group'; readonly key: `#classification:${string}`; readonly groupKey: string }
  | { readonly kind: 'resource'; readonly key: `=${ResourceId}`; readonly row: CollectionRow<T> };

/** Group expansion and child continuation for a provider-authored grouped collection. */
export interface GroupedCollection<T> {
  readonly state: GroupedCoordinatorState<T>;
  toggle(key: ResourceGroupKey): void;
  loadMore(key: ResourceGroupKey): void;
  retry(key: ResourceGroupKey): void;
}

export interface CollectionCounts {
  readonly rootCount?: number;
  readonly pageCount?: number;
  readonly matchingCount?: number;
  /** Provider-reported matching top-level groups. */
  readonly matchingGroupCount?: number;
  readonly totalCount?: number;
}

/** Limits on one "expand all" step. */
export interface ExpandAllOptions {
  /** The most rows the step may add, as known when it runs. Default 2000. */
  readonly maxRows?: number;
  /** The most child listings the step may start. Default 10. */
  readonly maxLoads?: number;
}

/** What one "expand all" step did or proposed. */
export interface ExpandAllResult {
  /** How many branches it opened. */
  readonly added: number;
  /**
   * The rows it added as known when it ran; listings it started can bring more, which the
   * row limit does not cover.
   */
  readonly rows: number;
  /**
   * How many child listings it started. Branches opened before inside a newly listed one
   * start their own listings when they reappear, as after a single expand; those are not counted.
   */
  readonly loads: number;
  /** Why it stopped before opening everything in reach. */
  readonly stopped: 'rows' | 'loads' | undefined;
  /** Set when the controller refused the step: a search or filter applies. */
  readonly refused?: 'searching';
}

/** What the accepted pages of an open-ended offset listing confirm. */
export interface PageFrontier {
  readonly confirmed: number;
  readonly exhausted: boolean;
}

const NO_FRONTIER: PageFrontier = { confirmed: 0, exhausted: false };

/** The same offset listing: equal scope, page kind and page size, whatever the page index. */
function sameListing(a: CollectionQuery, b: CollectionQuery): boolean {
  return (
    a.page?.kind === 'offset' &&
    b.page?.kind === 'offset' &&
    a.page.size === b.page.size &&
    scopesEqual(a, b)
  );
}

export interface ResourceCollection<T> {
  /** Local records or a remote source. */
  readonly kind: 'local' | 'remote';
  /** The effective selection policy. */
  readonly policy: SelectionPolicy;
  /** Resource rows in display order, excluding classification headers. */
  readonly rows: readonly CollectionRow<T>[];
  /** Logical display order, including classification headers when the page can be grouped. */
  readonly displayRows: readonly CollectionDisplayRow<T>[];
  readonly grouped?: GroupedCollection<T>;
  readonly query: CollectionQuery;
  readonly selection: SelectionState;
  /** Whether the source and selection policy support a whole-group preview. */
  readonly canPreviewGroupSelection: boolean;
  /** One accepted whole-group intent from a capable remote source. */
  readonly groupSelection: RemoteGroupSelection | undefined;
  /** Read-only targets for the current group intent and exclusions. */
  readonly groupPreview: RemoteGroupPreview | undefined;
  /** Whether this provider can execute a confirmed group-only action atomically. */
  readonly canExecuteGroupAction: boolean;
  /** True when a current, fresh exhaustive preview can open confirmation. */
  readonly canRequestGroupAction: boolean;
  readonly groupAction: RemoteGroupAction | undefined;
  /** Classification summaries for eligible members of the accepted logical page, in page order. */
  readonly pageGroups: readonly (ClassifiedPageSelection & { readonly key: string })[];
  readonly expanded: ReadonlySet<ResourceId>;
  readonly status: 'idle' | 'loading' | 'loaded' | 'error';
  readonly error: unknown;
  /** True while the shown roots came from an earlier query. */
  readonly stale: boolean;
  readonly counts: CollectionCounts;
  /** Changes when the root result set is replaced; views return to the top when it does. */
  readonly viewRevision: number;
  readonly capabilities: SourceCapabilities;
  readonly canNextPage: boolean;
  readonly canPreviousPage: boolean;
  /** The one-based page shown, or `undefined` when the query has no page. */
  readonly pageIndex: number | undefined;
  /**
   * For a remote offset listing with no known page count: pages 1 to `confirmed` are known to
   * exist (offset pages are contiguous, so a loaded page confirms every page before it), and
   * `exhausted` says `confirmed` is the exact last page. `undefined` for local collections,
   * cursor pages, grouped collections and known counts.
   */
  readonly pageFrontier: PageFrontier | undefined;
  setQuery(query: CollectionQuery): void;
  nextPage(): void;
  previousPage(): void;
  /** Goes to an offset page, clamped to the pages known to exist; cursor pages are sequential. */
  goToPage(index: number): void;
  /**
   * Whether a row is disabled. Every selection path refuses a disabled row, and each view of
   * this collection also refuses its activation, editing, rearranging and its own actions.
   */
  isDisabled(id: ResourceId): boolean;
  /**
   * A record the controller holds, by id: any local record, or a remote record loaded for the
   * current state, shown or not. `undefined` when it holds none.
   */
  record(id: ResourceId): ResourceRecord<T> | undefined;
  /** Every record the controller holds: all local records, or every loaded remote record. */
  loadedRecords(): readonly ResourceRecord<T>[];
  /**
   * The records of the current query, shown or not: all local records, or the remote records
   * loaded for the current text, filter and sort (not one kept from an earlier query).
   */
  currentRecords(): readonly ResourceRecord<T>[];
  select(id: ResourceId): void;
  deselect(id: ResourceId): void;
  selectAll(): void;
  selectRange(target: ResourceId): void;
  /** Selects every selectable row of the current page in one change, keeping other ids. */
  selectPage(): void;
  /** Deselects every selectable row of the current page in one change, keeping other ids. */
  deselectPage(): void;
  /** Selects or clears the eligible members of a classification on the accepted page. */
  togglePageGroup(key: string): void;
  clearSelection(): void;
  /** Proposes a group under the current filter, when selection and source permit it. */
  selectWholeGroup(groupKey: string): void;
  /** Excludes an ID from the group intent while preserving concrete selections. */
  excludeGroupMember(id: ResourceId): void;
  clearGroupSelection(): void;
  /** Requests a bounded provider preview while connected. Observe the result via groupPreview. */
  previewSelectedGroup(limit: number): Promise<void>;
  /** Opens confirmation for a fresh, exhaustive preview of the accepted group. */
  requestGroupAction(actionKey: string): void;
  /** Cancels the proposed confirmation before dispatch. */
  cancelGroupAction(): void;
  confirmGroupAction(): Promise<void>;
  expand(id: ResourceId): void;
  collapse(id: ResourceId): void;
  toggle(id: ResourceId): void;
  /**
   * Opens the current page's displayed branches breadth first, within the limits. Refused
   * while a search or filter applies. With controlled expansion the result is proposed, not
   * applied, and its counts are planned work, not issued requests.
   */
  expandAll(options?: ExpandAllOptions): ExpandAllResult;
  /** Opens the displayed siblings of an item (and the item), one level, within the limits. */
  expandSiblings(id: ResourceId, options?: ExpandAllOptions): ExpandAllResult;
  /** Closes every branch, cancelling their child loads. Refused while a search applies. */
  collapseAll(): void;
  reload(): void;
  invalidate(id?: ResourceId): void;
  retry(id?: ResourceId): void;
  loadMore(id: ResourceId): void;
  /**
   * Starts loading and keeps the controller in sync; returns the matching disconnect. Call it
   * from `$effect` in a component: effects never run during server rendering, so nothing loads
   * there. Connections are counted, and the last disconnect cancels every request in flight.
   */
  connect(): () => void;
}

/** What local data supports; the table also builds its first query from it. */
export const LOCAL_CAPABILITIES: SourceCapabilities = {
  textSearch: true,
  filtering: true,
  sorting: true,
  paging: ['offset'],
  totalCount: true,
  matchingCount: true,
  selectAllMatching: false,
};

const GROUP_SNAPSHOT_EXPIRED = new Error('The group listing expired. Reload to continue.');

function hostAbortHandle(): AbortHandle {
  const controller = new AbortController();
  return { signal: controller.signal, abort: (reason) => controller.abort(reason) };
}

function holder<V>(owned: Owned<V> | undefined, fallback: V) {
  if (owned !== undefined && 'value' in owned) {
    // A controlled value is never written; changes are only proposed through callbacks.
    const ignore: (value: V) => void = () => {};
    return { controlled: true, get: owned.value, set: ignore };
  }
  let current = $state.raw(owned === undefined ? fallback : owned.initial);
  return {
    controlled: false,
    get: () => current,
    set(value: V) {
      current = value;
    },
  };
}

function notify<V>(callback: ((value: V) => void) | undefined, value: V): void {
  untrack(() => callback?.(value));
}

function errorOf(query: CollectionQuery, capabilities: SourceCapabilities): unknown {
  try {
    checkQuery(query, capabilities);
    return undefined;
  } catch (error) {
    return error;
  }
}

function cursorStart(query: CollectionQuery): CursorPages {
  return query.page?.kind === 'cursor'
    ? { cursors: [query.page.cursor], index: 0 }
    : FIRST_CURSOR_PAGE;
}

/**
 * A Svelte 5 controller over local records or a remote source (ADR-007). Query, selection and
 * expansion are each owned by the controller or controlled by the consumer; a controlled value
 * wins, and a change is only proposed through its callback until the consumer passes it back.
 * The effective query and expansion are read as structural snapshots, so a consumer may update
 * them in place.
 */
export function createResourceCollection<T>(
  options: ResourceCollectionOptions<T>,
): ResourceCollection<T> {
  const query = holder<CollectionQuery>(options.query, {});
  const selected = holder(options.selected, EMPTY_SELECTION);
  const group = holder(options.groupSelection, undefined);
  const expanded = holder(options.expanded, NO_IDS);
  const policy: SelectionPolicy = { ...DEFAULT_SELECTION_POLICY, ...options.selection };
  const local = 'local' in options ? options.local : undefined;
  const source = 'source' in options ? options.source : undefined;
  const capabilities = source?.capabilities ?? LOCAL_CAPABILITIES;
  const groupEnabled =
    source?.previewGroupSelection !== undefined &&
    policy.mode === 'multiple' &&
    options.isDisabled === undefined;
  const groupExecutionEnabled = groupEnabled && source?.executeGroupAction !== undefined;
  const createAbortHandle =
    'createAbortHandle' in options && options.createAbortHandle !== undefined
      ? options.createAbortHandle
      : hostAbortHandle;

  const effective = $derived(cloneQuery(query.get()));
  const expandedIds = $derived(copyIds(expanded.get()));
  const queryError = $derived(errorOf(effective, capabilities));

  let localRevision = $state(0);
  let history = $state.raw<CursorPages>(cursorStart(untrack(() => effective)));
  let pending: { readonly query: CollectionQuery; readonly pages: CursorPages } | undefined;
  let applied: CollectionQuery | undefined;
  let blocked = false;
  let connections = 0;

  // A controlled owner can decline a filter retirement proposal. Never revive that intent.
  const retiredGroups = new WeakSet<RemoteGroupSelection>();
  const acceptedGroup = $derived.by(() => {
    const intent = group.get();
    return groupEnabled &&
      queryError === undefined &&
      intent !== undefined &&
      !retiredGroups.has(intent) &&
      sameGroupScope(intent.scope, effective)
      ? intent
      : undefined;
  });
  let previewIntent = $state.raw<RemoteGroupSelection | undefined>(undefined);
  let remotePreview = $state.raw<RemoteGroupPreview | undefined>(undefined);
  let groupSnapshot: string | undefined;
  let previewRequest: AbortHandle | undefined;
  let previewProof = $state.raw<{
    readonly intent: RemoteGroupSelection;
    readonly request: GroupSelectionPreviewRequest;
    readonly preview: Extract<GroupSelectionPreview, { status: 'available' }>;
  }>();
  let action = $state.raw<RemoteGroupAction | undefined>(undefined);
  let actionIntent: RemoteGroupSelection | undefined;
  let actionHandle: AbortHandle | undefined;
  const canRequestGroupAction = $derived(
    groupExecutionEnabled &&
      previewProof !== undefined &&
      previewProof.intent === acceptedGroup &&
      (action === undefined ||
        (action.status === 'result' && action.result.status !== 'outcome-unknown')),
  );

  const initial = untrack(() => effective);
  const useGrouping = 'grouped' in options && options.grouped === true;
  if (useGrouping && source?.grouped === undefined) {
    throw new TypeError('Grouped collection requires a grouped resource source.');
  }
  const groupedCoordinator =
    useGrouping && source?.grouped !== undefined
      ? createGroupedRequestCoordinator({
          source: source.grouped,
          capabilities,
          createAbortHandle,
          ...(errorOf(initial, capabilities) === undefined ? { query: initial } : {}),
        })
      : undefined;
  const initialGroupedState = groupedCoordinator?.state;
  let groupedSnapshot = $state.raw(initialGroupedState);
  const groupedView = $derived.by((): GroupedCoordinatorState<T> | undefined => {
    const state = groupedSnapshot;
    if (
      state === undefined ||
      initialGroupedState === undefined ||
      (queryError === undefined && queriesEqual(state.query, effective))
    ) {
      return state;
    }
    return {
      query: effective,
      connected: state.connected,
      revision: state.revision,
      rootStatus: queryError === undefined ? 'idle' : 'error',
      ...(queryError === undefined ? {} : { rootError: queryError }),
      children: initialGroupedState.children,
      expanded: state.expanded,
      rows: [],
    };
  });
  const coordinator =
    source === undefined || useGrouping
      ? undefined
      : createRequestCoordinator<T>({
          source,
          createAbortHandle,
          ...('childPageSize' in options && options.childPageSize !== undefined
            ? { childPageSize: options.childPageSize }
            : {}),
          ...(errorOf(initial, capabilities) === undefined ? { query: initial } : {}),
        });
  let snapshot = $state.raw<CoordinatorState<T> | undefined>(coordinator?.state);
  const controller = groupedCoordinator ?? coordinator;
  // The open-ended offset frontier of the accepted listing, and the root revision it last read.
  let frontier = $state.raw<(PageFrontier & { readonly listing: CollectionQuery }) | undefined>();
  let frontierRevision = controller?.state.revision ?? 0;

  const projection = $derived(
    local === undefined
      ? undefined
      : projectCollection({
          records: local.records(),
          query: queryError === undefined ? effective : {},
          expanded: expandedIds,
          access: local.access,
          columns: local.columns,
        }),
  );

  // Remote records that belong to the effective query, by scope and by page.
  const provenance = $derived(
    snapshot === undefined || queryError !== undefined
      ? (NO_PROVENANCE as Provenance<T>)
      : provenanceOf(snapshot, effective),
  );

  const groupedDisplay = $derived.by(() =>
    groupedView?.rows.map((item): CollectionDisplayRow<T> =>
      item.kind === 'group'
        ? { kind: 'group', key: item.key, groupKey: item.group.key }
        : {
            kind: 'resource',
            key: item.key,
            row: {
              record: item.record,
              depth: item.depth,
              context: false,
              expandable: false,
              expanded: false,
              stale: false,
            },
          },
    ),
  );
  const projectedRows = $derived.by((): CollectionRow<T>[] => {
    if (groupedDisplay !== undefined) {
      return groupedDisplay.flatMap((item) => (item.kind === 'resource' ? [item.row] : []));
    }
    if (projection !== undefined) {
      return projection.rows.map((row) => ({ ...row, stale: queryError !== undefined }));
    }
    if (snapshot === undefined) {
      return [];
    }
    const state = snapshot;
    // A row is stale when it, or any row it is displayed under, is not from the current page.
    const staleAt: boolean[] = [];
    return projectLoaded(state, expandedIds, {
      childrenLoadable: source?.loadChildren !== undefined,
    }).map((row) => {
      const stale =
        !provenance.page.has(row.record.id) || (row.depth > 0 && staleAt[row.depth - 1] === true);
      staleAt[row.depth] = stale;
      const children = state.children.get(row.record.id);
      return { ...row, stale, ...(children === undefined ? {} : { children }) };
    });
  });

  const groupedRecords = $derived.by(() => {
    if (groupedView === undefined) {
      return undefined;
    }
    const cached = [...groupedView.children.values()].flatMap((child) =>
      (child.listing?.items ?? []).flatMap((item) =>
        item.kind === 'resource' ? [item.record] : [],
      ),
    );
    // Resolve any repeated provider ID to its first visible occurrence, then the cached order.
    const seen: Record<ResourceId, true | undefined> = Object.create(null);
    return [...projectedRows.map((row) => row.record), ...cached].filter((record) => {
      if (seen[record.id]) {
        return false;
      }
      seen[record.id] = true;
      return true;
    });
  });

  function loadedRecords(): ResourceRecord<T>[] {
    if (groupedRecords !== undefined) {
      return groupedRecords;
    }
    if (snapshot === undefined) {
      return [];
    }
    return [...snapshot.roots.items, ...[...snapshot.children.values()].flatMap((t) => t.items)];
  }

  // Records selection may act on: every local record, or remote records of the current scope.
  const eligibleRecords = $derived.by((): readonly ResourceRecord<T>[] => {
    if (queryError !== undefined) {
      return [];
    }
    if (local !== undefined) {
      return local.records();
    }
    return groupedRecords ?? provenance.records;
  });
  const eligibleIds = $derived.by((): ReadonlySet<ResourceId> => {
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- snapshot set rebuilt from eligibleRecords
    const ids = new Set<ResourceId>();
    for (const record of eligibleRecords) {
      ids.add(record.id);
    }
    return ids;
  });
  const recordIndex = $derived(
    indexRecords(local === undefined ? loadedRecords() : local.records()),
  );
  function context(): SelectionContext<T> {
    return {
      policy,
      records: eligibleRecords,
      ...(options.isDisabled === undefined ? {} : { isDisabled: options.isDisabled }),
    };
  }

  // Local parents: the records some other record names as its parent. Complete local data
  // shows children it has, so a record without any is a leaf whatever its `hasChildren`.
  const localParents = $derived.by((): ReadonlySet<ResourceId> => {
    if (local === undefined) {
      return NO_IDS;
    }
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- snapshot set rebuilt from local records
    const parents = new Set<ResourceId>();
    for (const record of local.records()) {
      if (record.parentId !== undefined) {
        parents.add(record.parentId);
      }
    }
    return parents;
  });
  // Classifications use flat local records after the accepted filter, sort and resource page.
  // They do not inherit the hierarchy semantics of the records or depend on rendered rows.
  const classifiedPage = $derived.by(() => {
    const classify = local?.classify;
    if (classify === undefined || localParents.size > 0 || queryError !== undefined) {
      return [];
    }
    return classifyPageGroups(
      projectedRows.map((row) => row.record),
      classify,
      () => true,
    );
  });
  const displayRows = $derived.by((): readonly CollectionDisplayRow<T>[] => {
    if (groupedDisplay !== undefined) {
      return groupedDisplay;
    }
    if (classifiedPage.length === 0) {
      return projectedRows.map((row) => ({ kind: 'resource', key: `=${row.record.id}`, row }));
    }
    const byId = Object.fromEntries(projectedRows.map((row) => [row.record.id, row]));
    const display: CollectionDisplayRow<T>[] = [];
    for (const group of classifiedPage) {
      display.push({ kind: 'group', key: `#classification:${group.key}`, groupKey: group.key });
      for (const id of group.memberIds) {
        const row = byId[id]!;
        display.push({ kind: 'resource', key: `=${id}`, row });
      }
    }
    return display;
  });
  const rows = $derived(
    classifiedPage.length === 0
      ? projectedRows
      : displayRows.flatMap((item) => (item.kind === 'resource' ? [item.row] : [])),
  );
  // A Shift range can cross adjacent classifications. Only resource IDs enter its scope.
  const pageRowIds = $derived(rows.filter((row) => !row.stale).map((row) => row.record.id));
  const staleRowIds = $derived(
    copyIds(rows.filter((row) => row.stale).map((row) => row.record.id)),
  );

  const pageGroups = $derived.by(() => {
    if (classifiedPage.length === 0) {
      return [];
    }
    const state = selected.get();
    const scope = context();
    return classifiedPage.map((group) => ({
      key: group.key,
      ...summarizeClassifiedPageGroup(state, group, scope),
    }));
  });

  // While a local search applies, every branch leading to a match is shown open (ADR-002).
  const searching = $derived(
    local !== undefined &&
      queryError === undefined &&
      (searchTokens(effective.text ?? '').length > 0 || effective.filter !== undefined),
  );

  function expandable(id: ResourceId): boolean {
    if (local !== undefined) {
      return localParents.has(id);
    }
    if (groupedCoordinator !== undefined || source?.loadChildren === undefined) {
      return false;
    }
    const record = recordIndex.get(id);
    return record !== undefined && record.hasChildren !== false;
  }

  // The cursor history that holds once `next` is applied after `previous`.
  function reconciled(previous: CollectionQuery | undefined, next: CollectionQuery): CursorPages {
    const page = next.page;
    if (page?.kind !== 'cursor') {
      return FIRST_CURSOR_PAGE;
    }
    if (pending !== undefined && queriesEqual(pending.query, next)) {
      return pending.pages;
    }
    if (
      previous === undefined ||
      !scopesEqual(previous, next) ||
      previous.page?.kind !== 'cursor' ||
      previous.page.size !== page.size
    ) {
      return cursorStart(next);
    }
    const known = history.cursors.indexOf(page.cursor);
    return known >= 0 ? { cursors: history.cursors, index: known } : cursorStart(next);
  }

  function sameGroupScope(a: RemoteGroupSelection['scope'], b: CollectionQuery): boolean {
    return (a.text ?? '') === (b.text ?? '') && filterEquals(a.filter, b.filter);
  }

  function retireAction(): void {
    const handle = actionHandle;
    actionHandle = undefined;
    actionIntent = undefined;
    if (action?.status === 'confirmation') {
      action = undefined;
    } else if (action?.status === 'pending') {
      action = {
        status: 'result',
        actionKey: action.actionKey,
        groupKey: action.groupKey,
        result: { status: 'outcome-unknown', reason: 'retired' },
      };
    }
    handle?.abort();
  }

  function retirePreview(): void {
    const request = previewRequest;
    previewRequest = undefined;
    remotePreview = undefined;
    previewProof = undefined;
    retireAction();
    request?.abort();
  }

  function syncGroup(intent: RemoteGroupSelection | undefined): void {
    if (intent === previewIntent) {
      return;
    }
    if (
      intent === undefined ||
      previewIntent === undefined ||
      intent.groupKey !== previewIntent.groupKey ||
      !sameGroupScope(intent.scope, previewIntent.scope)
    ) {
      groupSnapshot = undefined;
    }
    previewIntent = intent;
    retirePreview();
  }

  function proposeGroup(intent: RemoteGroupSelection | undefined): void {
    group.set(intent);
    syncGroup(acceptedGroup);
    notify(options.onGroupSelectionChange, intent);
    syncGroup(acceptedGroup);
  }

  function publishGroupClear(intent: RemoteGroupSelection, scope: CollectionQuery): void {
    const current = group.get();
    if ((current === undefined || current === intent) && sameGroupScope(scope, effective)) {
      notify(options.onGroupSelectionChange, undefined);
      syncGroup(acceptedGroup);
    }
  }

  async function previewSelectedGroup(limit: number): Promise<void> {
    const intent = acceptedGroup;
    if (
      source === undefined ||
      intent === undefined ||
      connections === 0 ||
      actionHandle !== undefined
    ) {
      return;
    }
    syncGroup(intent);
    retirePreview();
    const request = createAbortHandle();
    previewRequest = request;
    remotePreview = { status: 'pending' };

    const asked: GroupSelectionPreviewRequest = {
      groupKey: intent.groupKey,
      scope: cloneQuery(intent.scope),
      excludedIds: [...intent.excludedIds],
      limit,
      ...(groupSnapshot === undefined ? {} : { snapshot: groupSnapshot }),
    };
    try {
      const result = await previewGroupSelection(source, asked, request.signal);
      if (previewRequest === request && intent === acceptedGroup) {
        if (result.status === 'available') {
          groupSnapshot = result.snapshot;
          if (result.exhaustive && result.ids.length > 0) {
            previewProof = { intent, request: asked, preview: { ...result, ids: [...result.ids] } };
          }
        }
        remotePreview = result;
      }
    } catch (error) {
      if (previewRequest === request && intent === acceptedGroup) {
        remotePreview = { status: 'error', error };
      }
    } finally {
      if (previewRequest === request) {
        previewRequest = undefined;
      }
    }
  }

  function requestGroupAction(actionKey: string): void {
    untrack(() => {
      const proof = previewProof;
      if (
        !canRequestGroupAction ||
        connections === 0 ||
        actionKey.trim() === '' ||
        proof === undefined
      ) {
        return;
      }
      actionIntent = proof.intent;
      action = {
        status: 'confirmation',
        actionKey,
        groupKey: proof.intent.groupKey,
        ids: [...proof.preview.ids],
      };
    });
  }

  function cancelGroupAction(): void {
    untrack(() => {
      if (action?.status === 'confirmation') {
        retireAction();
      }
    });
  }

  async function confirmGroupAction(): Promise<void> {
    await untrack(async () => {
      const plan = action;
      const proof = previewProof;
      if (
        source === undefined ||
        plan?.status !== 'confirmation' ||
        proof === undefined ||
        actionIntent !== proof.intent ||
        proof.intent !== acceptedGroup ||
        connections === 0
      ) {
        return;
      }
      const handle = createAbortHandle();
      actionHandle = handle;
      action = { ...plan, status: 'pending' };
      const result = await executeGroupAction(
        source,
        {
          actionKey: plan.actionKey,
          accepted: { ...proof.intent, snapshot: proof.preview.snapshot },
          confirmation: {
            actionKey: plan.actionKey,
            request: proof.request,
            preview: proof.preview,
          },
          isCurrent: () => actionHandle === handle && proof.intent === acceptedGroup,
        },
        handle.signal,
      );
      if (actionHandle === handle) {
        actionHandle = undefined;
        actionIntent = undefined;
        previewProof = undefined;
        remotePreview = undefined;
        action = { status: 'result', actionKey: plan.actionKey, groupKey: plan.groupKey, result };
      }
    });
  }

  // An invalid controlled query cancels visible work and does not apply retention.
  function apply(next: CollectionQuery): void {
    if (errorOf(next, capabilities) !== undefined) {
      blocked = true;
      controller?.suspend();
      groupedSnapshot = groupedCoordinator?.state;
      retirePreview();
      return;
    }
    const intent = group.get();
    const retireGroup =
      groupEnabled &&
      intent !== undefined &&
      !retiredGroups.has(intent) &&
      !sameGroupScope(intent.scope, next);
    if (retireGroup) {
      if (group.controlled) {
        retiredGroups.add(intent);
      }
      group.set(undefined);
    }
    syncGroup(acceptedGroup);
    const previous = applied;
    if (previous === undefined || !queriesEqual(previous, next)) {
      const current = selected.get();
      const kept =
        previous === undefined ? current : retainOnQueryChange(current, previous, next, context());
      // Finish the transition before any callback can start another one.
      applied = next;
      if (frontier !== undefined && !sameListing(frontier.listing, next)) {
        frontier = undefined;
      }
      history = reconciled(previous, next);
      pending = undefined;
      controller?.setQuery(next);
      groupedSnapshot = groupedCoordinator?.state;
      if (previous !== undefined) {
        localRevision += 1;
      }
      if (kept !== current) {
        setSelection(kept);
      }
    }
    if (blocked) {
      blocked = false;
      if (connections > 0) {
        controller?.resume();
        groupedSnapshot = groupedCoordinator?.state;
      }
    }
    if (retireGroup) {
      publishGroupClear(intent, next);
    }
  }
  untrack(() => apply(initial));

  function setQuery(next: CollectionQuery): void {
    checkQuery(next, capabilities);
    const value = cloneQuery(next);
    untrack(() => {
      if (queriesEqual(value, effective)) {
        return;
      }
      if (!query.controlled) {
        query.set(value);
        apply(value);
        // A callback run during `apply` may already have moved the query on.
        if (!queriesEqual(value, effective)) {
          return;
        }
      }
      notify(options.onQueryChange, value);
    });
  }

  function setSelection(next: SelectionState): void {
    untrack(() => {
      if (next === selected.get()) {
        return;
      }
      selected.set(next);
      notify(options.onSelectionChange, next);
    });
  }

  function setExpanded(next: ReadonlySet<ResourceId>): void {
    untrack(() => {
      expanded.set(next);
      notify(options.onExpansionChange, next);
    });
  }

  const roots = $derived(snapshot?.roots);
  const rootsOnPage = $derived(
    roots?.itemsQuery !== undefined &&
      queryError === undefined &&
      queriesEqual(roots.itemsQuery, effective),
  );

  const canNextPage = $derived.by(() => {
    const page = effective.page;
    if (page === undefined || queryError !== undefined) {
      return false;
    }
    if (projection !== undefined) {
      return projection.pageIndex < projection.pageCount;
    }
    if (groupedView !== undefined) {
      const root = groupedView.root;
      if (root === undefined) {
        return false;
      }
      if (page.kind === 'cursor') {
        const accepted = reconciled(applied, effective);
        return (
          root.nextCursor !== undefined &&
          !accepted.cursors.slice(0, accepted.index + 1).includes(root.nextCursor)
        );
      }
      return (
        root.groups.length >= page.size &&
        (root.matchingGroupCount === undefined || page.index * page.size < root.matchingGroupCount)
      );
    }
    if (!rootsOnPage || roots?.status !== 'loaded') {
      return false;
    }
    if (page.kind === 'cursor') {
      return roots.nextCursor !== undefined;
    }
    // A short page is the last. Otherwise a matching count, or a total count when nothing
    // filters, can rule out a next page; without either, a full page may have a successor.
    if (roots.items.length < page.size) {
      return false;
    }
    const known =
      roots.matchingCount ??
      ((effective.text ?? '') === '' && effective.filter === undefined
        ? roots.totalCount
        : undefined);
    return known === undefined || page.index * page.size < known;
  });

  const canPreviousPage = $derived.by(() => {
    const page = effective.page;
    if (page === undefined || queryError !== undefined) {
      return false;
    }
    if (projection !== undefined) {
      return projection.pageIndex > 1;
    }
    return page.kind === 'cursor' ? reconciled(applied, effective).index > 0 : page.index > 1;
  });

  // Remote offset pages count from the matching count, or from the total when nothing filters;
  // cursor pages and unknown counts have no page count.
  function remotePageCount(): number | undefined {
    const page = effective.page;
    if (groupedView !== undefined) {
      const count = groupedView.root?.matchingGroupCount;
      return page?.kind === 'offset' && count !== undefined
        ? Math.max(1, Math.ceil(count / page.size))
        : undefined;
    }
    if (
      page?.kind !== 'offset' ||
      roots?.itemsQuery === undefined ||
      !scopesEqual(roots.itemsQuery, effective)
    ) {
      return undefined;
    }
    const unfiltered = (effective.text ?? '') === '' && effective.filter === undefined;
    const known = roots.matchingCount ?? (unfiltered ? roots.totalCount : undefined);
    return known === undefined ? undefined : Math.max(1, Math.ceil(known / page.size));
  }

  const pageIndex = $derived.by((): number | undefined => {
    const page = effective.page;
    if (page === undefined) {
      return undefined;
    }
    if (projection !== undefined) {
      return projection.pageIndex;
    }
    return page.kind === 'offset' ? page.index : reconciled(applied, effective).index + 1;
  });

  // Records a successful root load as it settles: each new root revision is one accepted
  // reply, applied once and only while it answers the effective query.
  function noteFrontier(
    revision: number,
    acceptedQuery: CollectionQuery | undefined,
    itemCount: number,
  ): void {
    if (revision === frontierRevision) {
      return;
    }
    frontierRevision = revision;
    const query = effective;
    const page = query.page;
    if (
      page?.kind !== 'offset' ||
      queryError !== undefined ||
      acceptedQuery === undefined ||
      !queriesEqual(acceptedQuery, query)
    ) {
      return;
    }
    if (remotePageCount() !== undefined) {
      // A known count replaces every guess; a later count-less reply starts afresh.
      frontier = undefined;
      return;
    }
    const at = page.index;
    let { confirmed, exhausted } =
      frontier !== undefined && sameListing(frontier.listing, query) ? frontier : NO_FRONTIER;
    if (itemCount >= page.size) {
      // A full page beyond a known end reopens it.
      exhausted &&= at <= confirmed;
      confirmed = Math.max(confirmed, at);
    } else if (itemCount > 0 || at === 1) {
      // A short page, or an empty first page, is the exact last page.
      confirmed = at;
      exhausted = true;
    } else if (at === confirmed + 1) {
      exhausted = true;
    } else if (at <= confirmed) {
      // The listing shrank: keep the pages still supported, without inventing an end.
      confirmed = at - 1;
      exhausted = false;
    }
    frontier = { listing: query, confirmed, exhausted };
  }

  const pageFrontier = $derived.by((): PageFrontier | undefined => {
    if (
      controller === undefined ||
      effective.page?.kind !== 'offset' ||
      queryError !== undefined ||
      remotePageCount() !== undefined
    ) {
      return undefined;
    }
    return frontier !== undefined && sameListing(frontier.listing, effective)
      ? { confirmed: frontier.confirmed, exhausted: frontier.exhausted }
      : NO_FRONTIER;
  });

  function goToIndex(index: number): void {
    untrack(() => {
      apply(effective);
      const current = effective;
      const page = current.page;
      if (page?.kind !== 'offset' || queryError !== undefined || !Number.isInteger(index)) {
        return;
      }
      const last = projection !== undefined ? projection.pageCount : remotePageCount();
      const target = Math.max(1, last === undefined ? index : Math.min(index, last));
      if (target !== pageIndex) {
        setQuery({ ...current, page: { ...page, index: target } });
      }
    });
  }

  function goToPage(step: 1 | -1): void {
    untrack(() => {
      apply(effective);
      const current = effective;
      const page = current.page;
      if (page === undefined || !(step === 1 ? canNextPage : canPreviousPage)) {
        return;
      }
      if (page.kind === 'offset') {
        const from = projection !== undefined ? projection.pageIndex : page.index;
        setQuery({ ...current, page: { ...page, index: from + step } });
        return;
      }
      const pages =
        step === 1
          ? nextCursorPage(history, groupedView?.root?.nextCursor ?? roots?.nextCursor)
          : previousCursorPage(history);
      const cursor = currentCursor(pages);
      const next: CollectionQuery = {
        ...current,
        page: { kind: 'cursor', size: page.size, ...(cursor === undefined ? {} : { cursor }) },
      };
      pending = { query: next, pages };
      setQuery(next);
    });
  }

  // Brings the coordinator up to the effective query, then dispatches only if that query is
  // valid: an imperative call never runs against a previous or refused query.
  function synced(dispatch: () => void): void {
    untrack(() => {
      apply(effective);
      if (queryError === undefined) {
        dispatch();
        groupedSnapshot = groupedCoordinator?.state;
      }
    });
  }

  function expand(id: ResourceId): void {
    untrack(() => {
      if (!expandedIds.has(id) && expandable(id)) {
        setExpanded(withId(expandedIds, id));
      }
    });
  }

  function collapse(id: ResourceId): void {
    untrack(() => {
      // A revealed branch stays open while the search applies; the user's expansion is kept.
      if (searching) {
        return;
      }
      if (expandedIds.has(id)) {
        setExpanded(withoutId(expandedIds, id));
      }
    });
  }

  // The tree as the expansion planner sees it: every local record with its children, or
  // every remote record the controller holds with its children's load state.
  function expansionNodes(): ExpansionNode[] {
    if (local !== undefined) {
      const children: Record<ResourceId, ResourceId[] | undefined> = Object.create(null);
      for (const record of local.records()) {
        if (record.parentId !== undefined) {
          (children[record.parentId] ??= []).push(record.id);
        }
      }
      return local.records().map((record) => {
        const own = children[record.id];
        return { id: record.id, children: own, needsLoad: false, expandable: own !== undefined };
      });
    }
    const state = snapshot;
    if (state === undefined || source?.loadChildren === undefined) {
      return [];
    }
    return loadedRecords().map((record) => {
      const target = state.children.get(record.id);
      // A listing starts when there is none yet, or the last one is out of date and not
      // already running; one in flight shows its loading row without starting another.
      const needsLoad =
        target === undefined ||
        target.status === 'idle' ||
        (target.stale === true && target.status !== 'loading');
      // The state row the display shows under the open node (hierarchy/display.ts): loading,
      // failed, a further page, or empty.
      const stateRows =
        needsLoad ||
        target.status === 'loading' ||
        target.status === 'error' ||
        target.nextCursor !== undefined ||
        target.items.length === 0
          ? 1
          : 0;
      return {
        id: record.id,
        children: target?.items.map((item) => item.id),
        needsLoad: needsLoad && record.hasChildren !== false,
        expandable: record.hasChildren !== false,
        stateRows,
      };
    });
  }

  const REFUSED: ExpandAllResult = {
    added: 0,
    rows: 0,
    loads: 0,
    stopped: undefined,
    refused: 'searching',
  };

  function expandStep(
    scope: 'all' | { readonly siblingsOf: ResourceId },
    limits: ExpandAllOptions | undefined,
  ): ExpandAllResult {
    return untrack(() => {
      if (searching) {
        return REFUSED;
      }
      const roots = rows.filter((row) => row.depth === 0 && !row.stale).map((row) => row.record.id);
      const plan = planExpansion(expansionNodes(), expandedIds, {
        roots,
        scope,
        maxRows: limits?.maxRows ?? 2000,
        maxLoads: limits?.maxLoads ?? 10,
      });
      if (plan.added > 0) {
        setExpanded(plan.expanded);
      }
      return { added: plan.added, rows: plan.rows, loads: plan.loads, stopped: plan.stopped };
    });
  }

  function collapseAll(): void {
    untrack(() => {
      if (!searching && expandedIds.size > 0) {
        setExpanded(NO_IDS);
      }
    });
  }

  let stopEffects: (() => void) | undefined;
  let unsubscribe: (() => void) | undefined;

  function connect(): () => void {
    let open = true;
    untrack(() => {
      connections += 1;
      if (connections !== 1) {
        return;
      }
      if (groupedCoordinator !== undefined) {
        unsubscribe = groupedCoordinator.subscribe((state) => {
          groupedSnapshot = state;
          if (state.root !== undefined) {
            noteFrontier(state.revision, state.root.query, state.root.groups.length);
          }
        });
      } else if (coordinator !== undefined) {
        unsubscribe = coordinator.subscribe((state) => {
          snapshot = state;
          noteFrontier(state.revision, state.roots.itemsQuery, state.roots.items.length);
        });
      }
      stopEffects = $effect.root(() => {
        $effect(() => {
          const next = effective;
          untrack(() => apply(next));
        });
        $effect(() => {
          const intent = acceptedGroup;
          if (queryError === undefined) {
            untrack(() => syncGroup(intent));
          }
        });
        if (coordinator !== undefined) {
          // The expanded ids shown at the last run: an expanded parent loads only while every
          // ancestor is open too, and one that stops being shown (collapsed, or behind a
          // collapsed ancestor) has its loads cancelled. Its place in the expansion is kept.
          let previous: ReadonlySet<ResourceId> = NO_IDS;
          $effect(() => {
            const shown = copyIds(rows.map((row) => row.record.id));
            const wanted = [...expandedIds].filter((id) => shown.has(id));
            const state = snapshot;
            const valid = queryError === undefined;
            untrack(() => {
              const now = copyIds(wanted);
              for (const id of previous) {
                if (!now.has(id)) {
                  coordinator.cancelChildren(id);
                }
              }
              previous = now;
              if (!valid) {
                return;
              }
              for (const id of wanted) {
                const target = state?.children.get(id);
                if (
                  expandable(id) &&
                  (target === undefined || target.status === 'idle' || target.stale)
                ) {
                  coordinator.loadChildren(id);
                }
              }
            });
          });
        }
      });
      apply(effective);
      if (!blocked) {
        controller?.resume();
      }
      snapshot = coordinator?.state;
      groupedSnapshot = groupedCoordinator?.state;
    });
    return () => {
      untrack(() => {
        if (!open) {
          return;
        }
        open = false;
        connections -= 1;
        if (connections === 0) {
          stopEffects?.();
          stopEffects = undefined;
          unsubscribe?.();
          unsubscribe = undefined;
          controller?.suspend();
          retirePreview();
          snapshot = coordinator?.state;
          groupedSnapshot = groupedCoordinator?.state;
        }
      });
    };
  }

  const grouped: GroupedCollection<T> | undefined =
    groupedCoordinator === undefined
      ? undefined
      : {
          get state() {
            return groupedView!;
          },
          toggle(key) {
            synced(() => {
              const state = groupedCoordinator.state;
              const row = state.rows.find(
                (item) => item.kind === 'group' && item.group.key === key,
              );
              if (row?.kind === 'group' && row.childListing !== 'empty') {
                groupedCoordinator.setExpanded(
                  row.expanded ? withoutId(state.expanded, key) : withId(state.expanded, key),
                );
              }
            });
          },
          loadMore: (key) => synced(() => groupedCoordinator.loadMore(key)),
          retry: (key) => synced(() => groupedCoordinator.retryGroup(key)),
        };

  const counts = $derived.by((): CollectionCounts => {
    if (groupedView !== undefined) {
      const count = groupedView.root?.matchingGroupCount;
      const pageCount = remotePageCount();
      return {
        ...(count === undefined ? {} : { matchingGroupCount: count }),
        ...(pageCount === undefined ? {} : { pageCount }),
      };
    }
    if (projection !== undefined && local !== undefined) {
      return {
        rootCount: projection.rootCount,
        pageCount: projection.pageCount,
        matchingCount: projection.matchingCount,
        totalCount: local.records().length,
      };
    }
    if (
      roots?.itemsQuery === undefined ||
      queryError !== undefined ||
      !scopesEqual(roots.itemsQuery, effective)
    ) {
      return {};
    }
    const pageCount = remotePageCount();
    return {
      ...(roots.totalCount === undefined ? {} : { totalCount: roots.totalCount }),
      ...(roots.matchingCount === undefined ? {} : { matchingCount: roots.matchingCount }),
      ...(pageCount === undefined ? {} : { pageCount }),
    };
  });

  return {
    kind: local === undefined ? 'remote' : 'local',
    policy,
    get pageIndex() {
      return pageIndex;
    },
    get pageFrontier() {
      return pageFrontier;
    },
    get rows() {
      return rows;
    },
    get displayRows() {
      return displayRows;
    },
    ...(grouped === undefined ? {} : { grouped }),
    get query() {
      return effective;
    },
    get selection() {
      return selected.get();
    },
    canPreviewGroupSelection: groupEnabled,
    get groupSelection() {
      return acceptedGroup;
    },
    get groupPreview() {
      return acceptedGroup === previewIntent ? remotePreview : undefined;
    },
    canExecuteGroupAction: groupExecutionEnabled,
    get canRequestGroupAction() {
      return canRequestGroupAction;
    },
    get groupAction() {
      if (action?.status === 'confirmation' && actionIntent !== acceptedGroup) {
        return undefined;
      }
      return action;
    },
    requestGroupAction,
    cancelGroupAction,
    confirmGroupAction,
    get pageGroups() {
      return pageGroups;
    },
    get expanded() {
      return expandedIds;
    },
    get status() {
      const status = groupedView?.rootStatus ?? snapshot?.roots.status ?? 'loaded';
      return queryError !== undefined || status === 'expired' ? 'error' : status;
    },
    get error() {
      return (
        queryError ??
        (groupedView?.rootStatus === 'expired'
          ? GROUP_SNAPSHOT_EXPIRED
          : (groupedView?.rootError ?? snapshot?.roots.error))
      );
    },
    get stale() {
      return roots?.itemsQuery !== undefined && !rootsOnPage;
    },
    get counts(): CollectionCounts {
      return counts;
    },
    get viewRevision() {
      return groupedView?.revision ?? snapshot?.revision ?? localRevision;
    },
    capabilities,
    get canNextPage() {
      return canNextPage;
    },
    get canPreviousPage() {
      return canPreviousPage;
    },
    setQuery,
    nextPage: () => goToPage(1),
    previousPage: () => goToPage(-1),
    goToPage: goToIndex,
    isDisabled: (id) => options.isDisabled?.(id) === true,
    record: (id) => recordIndex.get(id),
    loadedRecords: () => (local === undefined ? loadedRecords() : local.records()),
    currentRecords: () => eligibleRecords,
    select(id) {
      untrack(() => {
        if (eligibleIds.has(id) && !staleRowIds.has(id)) {
          setSelection(selectIn(selected.get(), id, context()));
        }
      });
    },
    deselect(id) {
      untrack(() => setSelection(deselectIn(selected.get(), id, context())));
    },
    selectAll() {
      untrack(() => {
        const loaded =
          projection !== undefined && queryError === undefined
            ? projection.matchingIds
            : eligibleRecords.map((record) => record.id);
        setSelection(selectAllIn(selected.get(), { page: pageRowIds, loaded }, context()));
      });
    },
    selectRange(target) {
      untrack(() => setSelection(selectRangeIn(selected.get(), target, pageRowIds, context())));
    },
    selectPage() {
      untrack(() => {
        const ids = pageRowIds.filter((id) => eligibleIds.has(id));
        setSelection(selectIds(selected.get(), ids, context()));
      });
    },
    deselectPage() {
      untrack(() => {
        const ids = pageRowIds.filter((id) => options.isDisabled?.(id) !== true);
        setSelection(deselectIds(selected.get(), ids, context()));
      });
    },
    togglePageGroup(key) {
      untrack(() => {
        const group = classifiedPage.find((entry) => entry.key === key);
        if (group !== undefined) {
          setSelection(toggleClassifiedPageGroup(selected.get(), group, context()));
        }
      });
    },
    clearSelection() {
      untrack(() => {
        if (policy.mode !== 'none') {
          const intent = acceptedGroup;
          const scope = effective;
          if (intent !== undefined) {
            group.set(undefined);
            syncGroup(acceptedGroup);
          }
          setSelection(EMPTY_SELECTION);
          if (intent !== undefined) {
            publishGroupClear(intent, scope);
          }
        }
      });
    },
    selectWholeGroup(groupKey) {
      untrack(() => {
        if (!groupEnabled || queryError !== undefined || acceptedGroup?.groupKey === groupKey) {
          return;
        }
        const { text, filter } = effective;
        proposeGroup({
          groupKey,
          scope: {
            ...(text === undefined ? {} : { text }),
            ...(filter === undefined ? {} : { filter }),
          },
          excludedIds: [],
        });
      });
    },
    excludeGroupMember(id) {
      untrack(() => {
        const intent = acceptedGroup;
        if (intent !== undefined && !intent.excludedIds.includes(id)) {
          proposeGroup({ ...intent, excludedIds: [...intent.excludedIds, id] });
        }
      });
    },
    clearGroupSelection() {
      untrack(() => {
        if (acceptedGroup !== undefined) {
          proposeGroup(undefined);
        }
      });
    },
    previewSelectedGroup,
    expand,
    collapse,
    expandAll: (limits) => expandStep('all', limits),
    expandSiblings: (id, limits) => expandStep({ siblingsOf: id }, limits),
    collapseAll,
    toggle(id) {
      // By the displayed state: a revealed branch shows open though it is not in the expansion.
      const isExpanded = untrack(() =>
        searching
          ? (rows.find((row) => row.record.id === id)?.expanded ?? expandedIds.has(id))
          : expandedIds.has(id),
      );
      if (isExpanded) {
        collapse(id);
      } else {
        expand(id);
      }
    },
    reload() {
      synced(() => {
        frontier = undefined;
        controller?.reload();
      });
    },
    invalidate(id) {
      synced(() => {
        if (id === undefined) {
          frontier = undefined;
        }
        if (groupedCoordinator !== undefined && id === undefined) {
          groupedCoordinator.reload();
        } else {
          coordinator?.invalidate(id);
        }
      });
    },
    retry(id) {
      synced(() => {
        if (groupedCoordinator !== undefined && id === undefined) {
          if (groupedView?.rootStatus === 'error' || groupedView?.rootStatus === 'expired') {
            groupedCoordinator.reload();
          }
        } else {
          coordinator?.retry(id);
        }
      });
    },
    loadMore(id) {
      synced(() => coordinator?.loadMoreChildren(id));
    },
    connect,
  };
}
