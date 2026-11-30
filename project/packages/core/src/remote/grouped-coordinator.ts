import type { CollectionQuery } from '../model/query.js';
import type {
  GroupedResourceSource,
  ResourceGroupChildrenResult,
  ResourceGroupKey,
  SourceCapabilities,
} from '../model/source.js';
import { currentCursor, FIRST_CURSOR_PAGE, nextCursorPage } from '../page/cursor.js';
import type { CursorPages } from '../page/cursor.js';
import { cloneQuery } from './clone.js';
import { checkQuery, queriesEqual } from './coordinator.js';
import type { AbortHandle, LoadStatus } from './coordinator.js';
import { projectLoadedGroups } from './grouped.js';
import type { LoadedGroupChildren, LoadedGroupPage, ProjectedGroupRow } from './grouped.js';

export interface GroupedChildState<T> {
  readonly status: LoadStatus;
  readonly listing?: LoadedGroupChildren<T>;
  readonly error?: unknown;
}

export interface GroupedCoordinatorState<T> {
  readonly query: CollectionQuery;
  readonly connected: boolean;
  readonly revision: number;
  readonly root?: LoadedGroupPage;
  readonly rootStatus: LoadStatus | 'expired';
  readonly rootError?: unknown;
  readonly children: ReadonlyMap<ResourceGroupKey, GroupedChildState<T>>;
  readonly expanded: ReadonlySet<ResourceGroupKey>;
  readonly rows: readonly ProjectedGroupRow<T>[];
}

export interface GroupedRequestCoordinator<T> {
  readonly state: GroupedCoordinatorState<T>;
  subscribe(listener: (state: GroupedCoordinatorState<T>) => void): () => void;
  /** Throws `UnsupportedQueryError` for a query part the capabilities do not declare. */
  setQuery(query: CollectionQuery): void;
  /** Supplies accepted expansion; only current, visible groups can load. */
  setExpanded(expanded: ReadonlySet<ResourceGroupKey>): void;
  loadMore(groupKey: ResourceGroupKey): void;
  retryGroup(groupKey: ResourceGroupKey): void;
  reload(): void;
  resume(): void;
  suspend(): void;
  dispose(): void;
}

export interface GroupedRequestCoordinatorOptions<T> {
  readonly source: GroupedResourceSource<T>;
  /**
   * What the owning `ResourceSource` declares. Group paging uses those query capabilities, and
   * a query part they do not declare is refused exactly as the resource coordinator refuses it.
   */
  readonly capabilities: SourceCapabilities;
  readonly createAbortHandle: () => AbortHandle;
  readonly query?: CollectionQuery;
}

interface ChildEntry<T> {
  readonly parentGroupKey: ResourceGroupKey | undefined;
  readonly parent: ChildEntry<T> | undefined;
  readonly root: LoadedGroupPage;
  state: GroupedChildState<T>;
  cursors: CursorPages;
  active?: { readonly handle: AbortHandle; readonly settled: GroupedChildState<T> };
}

type GroupRow<T> = Extract<ProjectedGroupRow<T>, { kind: 'group' }>;

export function createGroupedRequestCoordinator<T>({
  source,
  capabilities,
  createAbortHandle,
  query: initial = {},
}: GroupedRequestCoordinatorOptions<T>): GroupedRequestCoordinator<T> {
  let query = cloneQuery(initial);
  checkQuery(query, capabilities);
  let expanded: ReadonlySet<ResourceGroupKey> = new Set();
  let root: LoadedGroupPage | undefined;
  let rootStatus: GroupedCoordinatorState<T>['rootStatus'] = 'idle';
  let rootError: unknown;
  let activeRoot: AbortHandle | undefined;
  let connected = false;
  let disposed = false;
  let revision = 0;
  const entries = new Map<ResourceGroupKey, ChildEntry<T>>();
  const listeners = new Set<(state: GroupedCoordinatorState<T>) => void>();
  let snapshot = build([]);

  function build(rows: readonly ProjectedGroupRow<T>[]): GroupedCoordinatorState<T> {
    return {
      query,
      connected,
      revision,
      ...(root === undefined ? {} : { root }),
      rootStatus,
      ...(rootError === undefined ? {} : { rootError }),
      children: new Map([...entries].map(([key, entry]) => [key, entry.state])),
      expanded,
      rows,
    };
  }

  function project(): ProjectedGroupRow<T>[] {
    if (root === undefined) {
      return [];
    }
    const children = new Map<ResourceGroupKey, LoadedGroupChildren<T>>();
    for (const [key, entry] of entries) {
      if (entry.state.listing !== undefined) {
        children.set(key, entry.state.listing);
      }
    }
    return projectLoadedGroups({ query, root, children, expanded });
  }

  function publish(rows: readonly ProjectedGroupRow<T>[], retired: AbortHandle[] = []): void {
    const current = build(rows);
    snapshot = current;
    for (const handle of retired) {
      handle.abort();
    }
    for (const listener of [...listeners]) {
      if (snapshot !== current || disposed) {
        break;
      }
      listener(current);
    }
  }

  function retireChild(entry: ChildEntry<T>, retired: AbortHandle[]): void {
    if (entry.active !== undefined) {
      const active = entry.active;
      delete entry.active;
      entry.state = active.settled;
      retired.push(active.handle);
    }
  }

  function retireView(): AbortHandle[] {
    const retired: AbortHandle[] = [];
    if (activeRoot !== undefined) {
      retired.push(activeRoot);
      activeRoot = undefined;
    }
    for (const entry of entries.values()) {
      retireChild(entry, retired);
    }
    entries.clear();
    root = undefined;
    return retired;
  }

  // Build from the accepted projection so a hidden descendant cannot load or append.
  function reconcile(): void {
    const rows = project();
    const shown = new Map<ResourceGroupKey, GroupRow<T>>();
    for (const row of rows) {
      if (row.kind === 'group') {
        shown.set(row.group.key, row);
      }
    }
    const retired: AbortHandle[] = [];
    // Parents enter the map before their descendants. Removing a replaced parent therefore
    // also retires its descendant listings in this pass.
    for (const [key, entry] of entries) {
      const row = shown.get(key);
      const replacedParent =
        entry.parentGroupKey !== undefined && entries.get(entry.parentGroupKey) !== entry.parent;
      if (replacedParent || (row !== undefined && row.parentGroupKey !== entry.parentGroupKey)) {
        retireChild(entry, retired);
        entries.delete(key);
      } else if (row?.expanded !== true || !connected) {
        retireChild(entry, retired);
      }
    }
    if (connected && root !== undefined) {
      for (const row of shown.values()) {
        const state = entries.get(row.group.key)?.state;
        if (row.expanded && (state === undefined || state.status === 'idle')) {
          startChild(row, root, false);
        }
      }
    }
    publish(rows, retired);
  }

  function startChild(row: GroupRow<T>, acceptedRoot: LoadedGroupPage, more: boolean): void {
    const key = row.group.key;
    const entry = entries.get(key) ?? {
      parentGroupKey: row.parentGroupKey,
      parent: row.parentGroupKey === undefined ? undefined : entries.get(row.parentGroupKey),
      root: acceptedRoot,
      state: { status: 'idle' },
      cursors: FIRST_CURSOR_PAGE,
    };
    const listing = entry.state.listing;
    const trail = more ? nextCursorPage(entry.cursors, listing?.nextCursor) : FIRST_CURSOR_PAGE;
    const cursor = currentCursor(trail);
    const handle = createAbortHandle();
    const active = { handle, settled: entry.state };
    entry.active = active;
    entry.state = { status: 'loading', ...(listing === undefined ? {} : { listing }) };
    entries.set(key, entry);

    const current = () =>
      entries.get(key) === entry && entry.active === active && root === entry.root;
    const fail = (error: unknown) => {
      if (current()) {
        delete entry.active;
        entry.state = { status: 'error', ...(listing === undefined ? {} : { listing }), error };
        publish(project());
      }
    };
    void Promise.resolve()
      .then(() =>
        current()
          ? source.loadGroupChildren(
              {
                groupKey: key,
                snapshot: acceptedRoot.snapshot,
                ...(cursor === undefined ? {} : { cursor }),
              },
              handle.signal,
            )
          : undefined,
      )
      .then((result: ResourceGroupChildrenResult<T> | undefined) => {
        if (result === undefined || !current()) {
          return;
        }
        if (result.status === 'expired') {
          const retired = retireView();
          rootStatus = 'expired';
          publish([], retired);
          return;
        }
        if (result.nextCursor !== undefined && trail.cursors.includes(result.nextCursor)) {
          fail(new Error('The source repeated a group child cursor.'));
          return;
        }
        delete entry.active;
        entry.cursors = trail;
        entry.state = {
          status: 'loaded',
          listing: {
            groupKey: key,
            ...(row.parentGroupKey === undefined ? {} : { parentGroupKey: row.parentGroupKey }),
            query: acceptedRoot.query,
            snapshot: acceptedRoot.snapshot,
            items: [...(listing?.items ?? []), ...result.items],
            ...(result.nextCursor === undefined ? {} : { nextCursor: result.nextCursor }),
          },
        };
        reconcile();
      }, fail);
  }

  function reloadRoot(): void {
    const retired = retireView();
    rootError = undefined;
    rootStatus = connected ? 'loading' : 'idle';
    if (!connected) {
      publish([], retired);
      return;
    }
    const handle = createAbortHandle();
    const asked = query;
    activeRoot = handle;
    publish([], retired);
    void Promise.resolve()
      .then(() =>
        activeRoot === handle ? source.loadGroupPage(cloneQuery(asked), handle.signal) : undefined,
      )
      .then(
        (result) => {
          if (activeRoot === handle && result !== undefined) {
            activeRoot = undefined;
            root = { ...result, groups: [...result.groups], query: asked };
            rootStatus = 'loaded';
            revision += 1;
            reconcile();
          }
        },
        (error: unknown) => {
          if (activeRoot === handle) {
            activeRoot = undefined;
            rootStatus = 'error';
            rootError = error;
            publish([]);
          }
        },
      );
  }

  function requestChild(key: ResourceGroupKey, retry: boolean): void {
    if (!connected || root === undefined) {
      return;
    }
    const row = snapshot.rows.find(
      (item): item is GroupRow<T> =>
        item.kind === 'group' && item.group.key === key && item.expanded,
    );
    const entry = entries.get(key);
    if (row === undefined || entry?.state.status !== (retry ? 'error' : 'loaded')) {
      return;
    }
    const more = entry.state.listing?.nextCursor !== undefined;
    if (more || retry) {
      startChild(row, root, more);
      publish(snapshot.rows);
    }
  }

  return {
    get state() {
      return snapshot;
    },
    subscribe(listener) {
      if (disposed) {
        return () => {};
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setQuery(next) {
      if (disposed) {
        return;
      }
      checkQuery(next, capabilities);
      if (!queriesEqual(next, query)) {
        query = cloneQuery(next);
        reloadRoot();
      }
    },
    setExpanded(next) {
      if (
        !disposed &&
        (next.size !== expanded.size || [...next].some((key) => !expanded.has(key)))
      ) {
        expanded = new Set(next);
        reconcile();
      }
    },
    loadMore(key) {
      requestChild(key, false);
    },
    retryGroup(key) {
      requestChild(key, true);
    },
    reload() {
      if (!disposed) {
        reloadRoot();
      }
    },
    resume() {
      if (!disposed && !connected) {
        connected = true;
        if (rootStatus === 'idle') {
          reloadRoot();
        } else {
          reconcile();
        }
      }
    },
    suspend() {
      if (!disposed && connected) {
        connected = false;
        if (activeRoot !== undefined) {
          reloadRoot();
        } else {
          reconcile();
        }
      }
    },
    dispose() {
      if (!disposed) {
        disposed = true;
        connected = false;
        listeners.clear();
        rootStatus = 'idle';
        rootError = undefined;
        publish([], retireView());
      }
    },
  };
}
