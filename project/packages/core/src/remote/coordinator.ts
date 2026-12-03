import { filterEquals } from '../filter/evaluate.js';
import type { CollectionQuery, PageRequest, SortRule } from '../model/query.js';
import { cloneQuery } from './clone.js';
import type { ResourceId, ResourceRecord } from '../model/resource.js';
import type {
  AbortSignalLike,
  CollectionPage,
  ResourceSource,
  SourceCapabilities,
} from '../model/source.js';

/** An abort controller as the coordinator needs it; the host's `AbortController` satisfies it. */
export interface AbortHandle {
  readonly signal: AbortSignalLike;
  abort(reason?: unknown): void;
}

export type LoadStatus = 'idle' | 'loading' | 'loaded' | 'error';

/**
 * What is known about one target: the roots, or one parent's children. Items stay available
 * while a newer load runs and after a failure; `itemsQuery` says which query produced them.
 */
export interface TargetState<T> {
  readonly status: LoadStatus;
  readonly items: readonly ResourceRecord<T>[];
  /** The query the items and `nextCursor` came from; absent before the first success. */
  readonly itemsQuery?: CollectionQuery;
  readonly nextCursor?: string;
  /** Present only when the source declares the count and the page reports it. */
  readonly totalCount?: number;
  readonly matchingCount?: number;
  readonly error?: unknown;
  /** True when the error came from loading a further page rather than the first. */
  readonly continuationFailed?: boolean;
  /**
   * True when the target needs a fresh load: the query changed, it was invalidated, or a retry
   * was requested while suspended. A stale error is retried once by the next load request.
   */
  readonly stale: boolean;
  /** True from an invalidation until the next successful load: the items may be outdated. */
  readonly invalidated?: boolean;
  /** Ids the source returned that were dropped as repeated or cyclic. */
  readonly dropped: readonly ResourceId[];
}

export interface CoordinatorState<T> {
  readonly query: CollectionQuery;
  readonly connected: boolean;
  readonly roots: TargetState<T>;
  readonly children: ReadonlyMap<ResourceId, TargetState<T>>;
  /** Incremented once each time a root load succeeds and its page replaces the roots. */
  readonly revision: number;
}

export interface RequestCoordinator<T> {
  readonly state: CoordinatorState<T>;
  subscribe(listener: (state: CoordinatorState<T>) => void): () => void;
  setQuery(query: CollectionQuery): void;
  loadChildren(parentId: ResourceId): void;
  loadMoreChildren(parentId: ResourceId): void;
  reload(): void;
  /** Retries the roots, or one parent's children, after an error. */
  retry(parentId?: ResourceId): void;
  /** Marks everything, or one parent's subtree, stale and reloads what had loaded. */
  invalidate(parentId?: ResourceId): void;
  /**
   * Cancels the loads of one parent's children and of every loaded descendant's children, as
   * when the parent is collapsed: each target returns to its last settled state and a later
   * load starts again. Other loads continue.
   */
  cancelChildren(parentId: ResourceId): void;
  /** Starts loading; until then, and after `suspend`, no request is made. */
  resume(): void;
  /** Cancels every load in flight; their targets return to their last settled state. */
  suspend(): void;
  /** Suspends and drops every listener; later calls do nothing. */
  dispose(): void;
}

export interface RequestCoordinatorOptions<T> {
  readonly source: ResourceSource<T>;
  readonly createAbortHandle: () => AbortHandle;
  readonly query?: CollectionQuery;
  /** Page size for cursor-paged child lists and their continuations; 100 by default. */
  readonly childPageSize?: number;
}

/** A query part the source does not declare. */
export class UnsupportedQueryError extends Error {
  readonly part: 'text' | 'filter' | 'sort' | 'page';
  constructor(part: 'text' | 'filter' | 'sort' | 'page', detail: string) {
    super(`unsupported query ${part}: ${detail}`);
    this.name = 'UnsupportedQueryError';
    this.part = part;
  }
}

/**
 * Throws `UnsupportedQueryError` for any part of the query the capabilities do not declare. Any
 * nonempty text needs text search: remote text semantics are the provider's, so local
 * normalization never decides whether text is present.
 */
export function checkQuery(query: CollectionQuery, capabilities: SourceCapabilities): void {
  if ((query.text ?? '') !== '' && !capabilities.textSearch) {
    throw new UnsupportedQueryError('text', 'the source does not search text');
  }
  if (query.filter !== undefined && !capabilities.filtering) {
    throw new UnsupportedQueryError('filter', 'the source does not filter');
  }
  if ((query.sort?.length ?? 0) > 0 && !capabilities.sorting) {
    throw new UnsupportedQueryError('sort', 'the source does not sort');
  }
  if (query.page !== undefined && !capabilities.paging.includes(query.page.kind)) {
    throw new UnsupportedQueryError('page', `the source does not page by ${query.page.kind}`);
  }
}

function sortsEqual(a: readonly SortRule[] = [], b: readonly SortRule[] = []): boolean {
  if (a === b) {
    return true;
  }
  return (
    a.length === b.length &&
    a.every((rule, i) => rule.columnId === b[i]!.columnId && rule.direction === b[i]!.direction)
  );
}

function pagesEqual(a: PageRequest | undefined, b: PageRequest | undefined): boolean {
  if (a === undefined || b === undefined) {
    return a === b;
  }
  if (a.kind === 'offset' && b.kind === 'offset') {
    return a.index === b.index && a.size === b.size;
  }
  if (a.kind === 'cursor' && b.kind === 'cursor') {
    return a.cursor === b.cursor && a.size === b.size;
  }
  return false;
}

/** Equal text, filter and sort: the same result set, whatever the page. */
export function scopesEqual(a: CollectionQuery, b: CollectionQuery): boolean {
  return (
    (a.text ?? '') === (b.text ?? '') &&
    filterEquals(a.filter, b.filter) &&
    sortsEqual(a.sort, b.sort)
  );
}

/** Structural equality of two queries, including the page. */
export function queriesEqual(a: CollectionQuery, b: CollectionQuery): boolean {
  return scopesEqual(a, b) && pagesEqual(a.page, b.page);
}

const IDLE: TargetState<never> = { status: 'idle', items: [], stale: false, dropped: [] };
const ROOTS = Symbol('roots');
type Key = ResourceId | typeof ROOTS;

interface Active<T> {
  readonly token: object;
  readonly handle: AbortHandle;
  readonly settled: TargetState<T>;
}

interface Entry<T> {
  state: TargetState<T>;
  active?: Active<T> | undefined;
}

/**
 * Coordinates loads from a remote source. Each target has at most one active request; a newer
 * load, a query change, an invalidation, `suspend` or `dispose` retires it before aborting it,
 * and a settlement applies only while its request is still active. An aborted load is never
 * an error. Results are shown as the source returns them, never re-sorted or counted.
 */
export function createRequestCoordinator<T>(
  options: RequestCoordinatorOptions<T>,
): RequestCoordinator<T> {
  const { source, createAbortHandle } = options;
  const childPageSize = options.childPageSize ?? 100;
  const cursorPaging = source.capabilities.paging.includes('cursor');
  let query: CollectionQuery = cloneQuery(options.query ?? {});
  checkQuery(query, source.capabilities);
  const entries = new Map<Key, Entry<T>>([[ROOTS, { state: IDLE }]]);
  const listeners = new Set<(state: CoordinatorState<T>) => void>();
  let connected = false;
  let disposed = false;
  let revision = 0;
  let snapshot = build();
  let batching = 0;
  let changed = false;
  // Continuations asked for while suspended, started on resume if still eligible.
  const deferredMore = new Set<ResourceId>();
  // Lazily-built placement index across current targets for the active query; invalidated on
  // query changes and invalidations so steady-state settlements avoid O(N) full scans.
  let cachedPlacements: Map<ResourceId, Key> | undefined;
  let hasHistorical = false;

  function build(): CoordinatorState<T> {
    const children = new Map<ResourceId, TargetState<T>>();
    for (const [key, entry] of entries) {
      if (key !== ROOTS) {
        children.set(key, entry.state);
      }
    }
    return { query, connected, roots: entries.get(ROOTS)!.state, children, revision };
  }

  function batch(work: () => void): void {
    batching += 1;
    try {
      work();
    } finally {
      batching -= 1;
      if (batching === 0 && changed) {
        changed = false;
        snapshot = build();
        for (const listener of [...listeners]) {
          if (disposed) {
            break;
          }
          listener(snapshot);
        }
      }
    }
  }

  function entry(key: Key): Entry<T> {
    let found = entries.get(key);
    if (found === undefined) {
      found = { state: IDLE };
      entries.set(key, found);
    }
    return found;
  }

  function set(target: Entry<T>, state: TargetState<T>): void {
    target.state = state;
    changed = true;
  }

  // Retires the active request, restoring the last settled state. `stale` marks the target for
  // reload; `forget` also drops a failed continuation, so the next load starts at page one.
  // An invalidation additionally marks the items as possibly outdated (see `invalidate`).
  function retire(target: Entry<T>, stale: boolean, forget = false): void {
    const active = target.active;
    const base = active?.settled ?? target.state;
    target.active = undefined;
    const next: TargetState<T> = {
      ...base,
      stale: base.stale || stale,
      ...(forget && base.continuationFailed === true ? { continuationFailed: false } : {}),
    };
    if (
      active !== undefined ||
      next.stale !== base.stale ||
      next.continuationFailed !== base.continuationFailed
    ) {
      set(target, next);
    }
    active?.handle.abort();
  }

  // Whether a target's items came from the current result set (its scope, for children; the
  // whole query, for the roots) and have not been invalidated since.
  function current(key: Key, state: TargetState<T>): boolean {
    return (
      state.invalidated !== true &&
      state.itemsQuery !== undefined &&
      (key === ROOTS ? queriesEqual(state.itemsQuery, query) : scopesEqual(state.itemsQuery, query))
    );
  }

  // A failed continuation resumes at its cursor only while its items still match the scope.
  function resumable(state: TargetState<T>): boolean {
    return (
      cursorPaging &&
      state.status === 'error' &&
      state.continuationFailed === true &&
      state.nextCursor !== undefined &&
      state.itemsQuery !== undefined &&
      scopesEqual(state.itemsQuery, query)
    );
  }

  // Where each id sits in the current tree (its owning target key), across all current targets.
  // Historical placements from an earlier query or an invalidated list do not count.
  function currentPlacements(): Map<ResourceId, Key> {
    if (cachedPlacements !== undefined) {
      return cachedPlacements;
    }
    const owners = new Map<ResourceId, Key>();
    for (const [key, target] of entries) {
      if (current(key, target.state)) {
        for (const record of target.state.items) {
          owners.set(record.id, key);
        }
      }
    }
    cachedPlacements = owners;
    return owners;
  }

  // Keeps the first occurrence of each id and drops any id that a current target already holds,
  // that is the parent itself or one of its ancestors. A historical placement from an earlier
  // query or an invalidated target never outranks a fresh page.
  function ingest(
    key: Key,
    incoming: readonly ResourceRecord<T>[],
    kept: readonly ResourceRecord<T>[],
  ): { items: ResourceRecord<T>[]; dropped: ResourceId[] } {
    const owners = currentPlacements();
    const ancestors = new Set<ResourceId>();
    for (let id = key === ROOTS ? undefined : key; id !== undefined;) {
      if (ancestors.has(id)) {
        break;
      }
      ancestors.add(id);
      const owner = owners.get(id);
      id = owner === undefined || owner === ROOTS || owner === key ? undefined : owner;
    }
    const seen = new Set(kept.map((record) => record.id));
    const items = [...kept];
    const dropped: ResourceId[] = [];
    for (const record of incoming) {
      const owner = owners.get(record.id);
      if (
        seen.has(record.id) ||
        (owner !== undefined && owner !== key) ||
        ancestors.has(record.id)
      ) {
        dropped.push(record.id);
      } else {
        seen.add(record.id);
        items.push(record);
      }
    }
    return { items, dropped };
  }

  // Retires and forgets a failed continuation, and marks loaded items as possibly outdated until
  // the next successful load, even if a refresh fails.
  function invalidateTarget(target: Entry<T>): void {
    retire(target, true, true);
    if (target.state.itemsQuery !== undefined && target.state.invalidated !== true) {
      set(target, { ...target.state, invalidated: true });
      cachedPlacements = undefined;
      if (target.state.items.length > 0) {
        hasHistorical = true;
      }
    }
  }

  // A fresh page owns its ids: remove them from historical lists, so an outdated copy of a
  // moved resource is neither shown nor selectable under its old parent.
  function prune(key: Key, items: readonly ResourceRecord<T>[]): void {
    if (!hasHistorical || items.length === 0) {
      return;
    }
    const fresh = new Set(items.map((record) => record.id));
    let remainingHistorical = false;
    for (const [other, target] of entries) {
      if (other !== key && !current(other, target.state)) {
        const kept = target.state.items.filter((record) => !fresh.has(record.id));
        if (kept.length !== target.state.items.length) {
          set(target, { ...target.state, items: kept });
          if (target.active !== undefined) {
            target.active = {
              ...target.active,
              settled: {
                ...target.active.settled,
                items: target.active.settled.items.filter((record) => !fresh.has(record.id)),
              },
            };
          }
        }
        if (kept.length > 0) {
          remainingHistorical = true;
        }
      }
    }
    hasHistorical = remainingHistorical;
  }

  function scope(): CollectionQuery {
    return {
      ...(query.text === undefined ? {} : { text: query.text }),
      ...(query.filter === undefined ? {} : { filter: query.filter }),
      ...(query.sort === undefined ? {} : { sort: query.sort }),
    };
  }

  function counted(page: CollectionPage<T>) {
    return {
      ...(source.capabilities.totalCount && page.totalCount !== undefined
        ? { totalCount: page.totalCount }
        : {}),
      ...(source.capabilities.matchingCount && page.matchingCount !== undefined
        ? { matchingCount: page.matchingCount }
        : {}),
    };
  }

  function start(key: Key, continuation: boolean): void {
    if (!connected || disposed) {
      return;
    }
    const target = entry(key);
    retire(target, false);
    const settled = target.state;
    const handle = createAbortHandle();
    const token = {};
    target.active = { token, handle, settled };
    set(target, { ...settled, status: 'loading' });
    const asked: CollectionQuery =
      key === ROOTS
        ? query
        : {
            ...scope(),
            ...(cursorPaging
              ? {
                  page: {
                    kind: 'cursor' as const,
                    size: childPageSize,
                    ...(continuation && settled.nextCursor !== undefined
                      ? { cursor: settled.nextCursor }
                      : {}),
                  },
                }
              : {}),
          };
    let request: Promise<CollectionPage<T>>;
    try {
      request =
        key === ROOTS
          ? source.loadRoots(asked, handle.signal)
          : source.loadChildren!(key, asked, handle.signal);
    } catch (error) {
      request = Promise.reject(error);
    }
    const itemsQuery = key === ROOTS ? query : scope();
    request.then(
      (page) => {
        if (target.active?.token !== token || disposed) {
          return;
        }
        // The settled state may have been pruned since the request started.
        const settled = target.active.settled;
        target.active = undefined;
        if (handle.signal.aborted) {
          batch(() => set(target, settled));
          return;
        }
        batch(() => {
          const { items, dropped } = ingest(key, page.items, continuation ? settled.items : []);
          set(target, {
            status: 'loaded',
            items,
            itemsQuery,
            ...(page.nextCursor === undefined || !cursorPaging
              ? {}
              : { nextCursor: page.nextCursor }),
            ...counted(page),
            stale: false,
            dropped: continuation ? [...settled.dropped, ...dropped] : dropped,
          });
          if (cachedPlacements !== undefined) {
            if (!continuation) {
              for (const old of settled.items) {
                if (cachedPlacements.get(old.id) === key) {
                  cachedPlacements.delete(old.id);
                }
              }
            }
            for (const record of items) {
              cachedPlacements.set(record.id, key);
            }
          }
          prune(key, items);
          if (key === ROOTS) {
            revision += 1;
          }
        });
      },
      (error: unknown) => {
        if (target.active?.token !== token || disposed) {
          return;
        }
        // The settled state may have been pruned since the request started.
        const settled = target.active.settled;
        target.active = undefined;
        if (handle.signal.aborted) {
          batch(() => set(target, settled));
          return;
        }
        batch(() =>
          set(target, {
            ...settled,
            status: 'error',
            error,
            continuationFailed: continuation,
            stale: false,
          }),
        );
      },
    );
  }

  function descendants(parentId: ResourceId): ResourceId[] {
    const found: ResourceId[] = [];
    const seen = new Set<ResourceId>();
    const pending = [parentId];
    while (pending.length > 0) {
      const id = pending.pop()!;
      if (!seen.has(id)) {
        seen.add(id);
        found.push(id);
        for (const record of entries.get(id)?.state.items ?? []) {
          pending.push(record.id);
        }
      }
    }
    return found;
  }

  function canLoad(state: TargetState<T>, hasActive: boolean): boolean {
    if (hasActive) {
      return false;
    }
    return state.status === 'idle' || state.stale;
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
      checkQuery(next, source.capabilities);
      if (queriesEqual(next, query)) {
        return;
      }
      const pageOnly = scopesEqual(next, query);
      batch(() => {
        query = cloneQuery(next);
        cachedPlacements = undefined;
        hasHistorical = true;
        changed = true;
        for (const [key, target] of entries) {
          if (key === ROOTS || !pageOnly) {
            retire(target, true, !pageOnly);
          }
        }
        if (!pageOnly) {
          deferredMore.clear();
        }
        start(ROOTS, false);
      });
    },
    loadChildren(parentId) {
      if (disposed || source.loadChildren === undefined) {
        return;
      }
      const target = entry(parentId);
      batch(() => {
        if (canLoad(target.state, target.active !== undefined)) {
          start(parentId, resumable(target.state));
        }
      });
    },
    loadMoreChildren(parentId) {
      const target = entries.get(parentId);
      if (
        disposed ||
        !cursorPaging ||
        target === undefined ||
        target.active !== undefined ||
        target.state.status !== 'loaded' ||
        target.state.stale ||
        target.state.nextCursor === undefined ||
        target.state.itemsQuery === undefined ||
        !scopesEqual(target.state.itemsQuery, query)
      ) {
        return;
      }
      if (!connected) {
        deferredMore.add(parentId);
        return;
      }
      batch(() => start(parentId, true));
    },
    reload() {
      if (disposed) {
        return;
      }
      batch(() => {
        const roots = entry(ROOTS);
        retire(roots, true);
        start(ROOTS, false);
      });
    },
    retry(parentId) {
      const target = entries.get(parentId ?? ROOTS);
      if (disposed || target === undefined || target.state.status !== 'error') {
        return;
      }
      batch(() => {
        if (connected) {
          start(parentId ?? ROOTS, resumable(target.state));
        } else {
          // Deferred: the next load request after resuming retries it, at the failed cursor
          // while the scope is unchanged.
          set(target, { ...target.state, stale: true });
        }
      });
    },
    invalidate(parentId) {
      if (disposed) {
        return;
      }
      batch(() => {
        if (parentId === undefined) {
          for (const target of entries.values()) {
            invalidateTarget(target);
          }
          deferredMore.clear();
          start(ROOTS, false);
          return;
        }
        const target = entries.get(parentId);
        const wasLoaded = target !== undefined && target.state.itemsQuery !== undefined;
        const wasLoading = target?.active !== undefined;
        for (const id of descendants(parentId)) {
          const found = entries.get(id);
          if (found !== undefined) {
            invalidateTarget(found);
          }
          deferredMore.delete(id);
        }
        if (wasLoaded || wasLoading) {
          start(parentId, false);
        }
      });
    },
    cancelChildren(parentId) {
      if (disposed) {
        return;
      }
      batch(() => {
        for (const id of descendants(parentId)) {
          const found = entries.get(id);
          if (found?.active !== undefined) {
            retire(found, false);
          }
          deferredMore.delete(id);
        }
      });
    },
    resume() {
      if (disposed || connected) {
        return;
      }
      batch(() => {
        connected = true;
        changed = true;
        const roots = entry(ROOTS);
        if (canLoad(roots.state, roots.active !== undefined)) {
          start(ROOTS, false);
        }
        for (const parentId of deferredMore) {
          const target = entries.get(parentId);
          if (
            target !== undefined &&
            target.active === undefined &&
            target.state.status === 'loaded' &&
            !target.state.stale &&
            target.state.nextCursor !== undefined &&
            target.state.itemsQuery !== undefined &&
            scopesEqual(target.state.itemsQuery, query)
          ) {
            start(parentId, true);
          }
        }
        deferredMore.clear();
      });
    },
    suspend() {
      if (disposed || !connected) {
        return;
      }
      batch(() => {
        connected = false;
        changed = true;
        for (const target of entries.values()) {
          retire(target, false);
        }
      });
    },
    dispose() {
      if (disposed) {
        return;
      }
      // Terminal first, so abort callbacks that re-enter find every call inert.
      disposed = true;
      connected = false;
      const aborting: AbortHandle[] = [];
      for (const target of entries.values()) {
        const active = target.active;
        if (active !== undefined) {
          target.active = undefined;
          target.state = active.settled;
          aborting.push(active.handle);
        }
      }
      snapshot = build();
      listeners.clear();
      deferredMore.clear();
      cachedPlacements = undefined;
      for (const handle of aborting) {
        handle.abort();
      }
    },
  };
}
