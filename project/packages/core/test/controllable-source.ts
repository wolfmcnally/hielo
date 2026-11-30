import type {
  AbortHandle,
  AbortSignalLike,
  CollectionPage,
  CollectionQuery,
  ResourceId,
  ResourceSource,
  SourceCapabilities,
} from '../src/index';

export interface Call<T> {
  /** `null` for the roots, otherwise the parent id. */
  readonly target: ResourceId | null;
  readonly query: CollectionQuery;
  readonly signal: AbortSignalLike;
  readonly resolve: (page: CollectionPage<T>) => void;
  readonly reject: (error: unknown) => void;
  settled: boolean;
}

export const ALL_CAPABILITIES: SourceCapabilities = {
  textSearch: true,
  filtering: true,
  sorting: true,
  paging: ['offset', 'cursor'],
  totalCount: true,
  matchingCount: true,
  selectAllMatching: false,
};

/**
 * A deferred source: every call waits until the test settles it through its own `resolve` or
 * `reject`. Cancellation is recorded on the signal but never settles the call, so a test can
 * settle a superseded request late and see whether the coordinator ignores it. With
 * `cooperative`, an abort rejects the call with the signal's reason, as a real fetch would.
 */
export function createControllableSource<T>(
  capabilities: SourceCapabilities = ALL_CAPABILITIES,
  options: { cooperative?: boolean; children?: boolean } = {},
): { source: ResourceSource<T>; calls: Call<T>[]; open: () => Call<T>[] } {
  const calls: Call<T>[] = [];
  function call(target: ResourceId | null, query: CollectionQuery, signal: AbortSignalLike) {
    return new Promise<CollectionPage<T>>((resolve, reject) => {
      const entry: Call<T> = {
        target,
        query,
        signal,
        settled: false,
        resolve: (page) => {
          entry.settled = true;
          resolve(page);
        },
        reject: (error) => {
          entry.settled = true;
          reject(error);
        },
      };
      calls.push(entry);
      if (options.cooperative === true) {
        signal.addEventListener('abort', () => entry.reject(signal.reason));
      }
    });
  }
  const source: ResourceSource<T> = {
    capabilities,
    loadRoots: (query, signal) => call(null, query, signal),
    ...(options.children === false
      ? {}
      : {
          loadChildren: (parentId: ResourceId, query: CollectionQuery, signal: AbortSignalLike) =>
            call(parentId, query, signal),
        }),
  };
  return { source, calls, open: () => calls.filter((c) => !c.settled && !c.signal.aborted) };
}

/** A minimal abort controller for core tests, which have no host types. */
export function createTestAbortHandle(): AbortHandle {
  const listeners = new Set<() => void>();
  const signal = {
    aborted: false,
    reason: undefined as unknown,
    addEventListener: (_type: 'abort', listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: 'abort', listener: () => void) => listeners.delete(listener),
  };
  return {
    signal,
    abort(reason = new Error('aborted')) {
      if (!signal.aborted) {
        signal.aborted = true;
        signal.reason = reason;
        for (const listener of [...listeners]) {
          listener();
        }
      }
    },
  };
}

/** Lets every pending promise callback run. */
export async function drain(): Promise<void> {
  for (let i = 0; i < 5; i += 1) {
    await Promise.resolve();
  }
}
