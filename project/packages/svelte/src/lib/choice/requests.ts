import { currentCursor, FIRST_CURSOR_PAGE, nextCursorPage } from '@wolfmcnally/hielo-core';
import type { AbortHandle, AbortSignalLike } from '@wolfmcnally/hielo-core';

import { flattenOptions, isChoiceGroup } from './options.js';
import type { ChoiceEntry } from './options.js';

export interface ChoiceRequest {
  readonly text: string;
  readonly cursor?: string;
  /** Maximum number of options, including those in groups, in this response. */
  readonly limit: number;
}

export interface ChoicePage {
  readonly options: readonly ChoiceEntry[];
  readonly nextCursor?: string;
}

export interface ChoiceRequestState extends ChoicePage {
  readonly text: string;
  readonly status: 'idle' | 'loading' | 'ready' | 'loading-more' | 'error' | 'load-more-error';
  readonly error?: unknown;
}

export interface ChoiceRequestController {
  readonly state: ChoiceRequestState;
  subscribe(listener: (state: ChoiceRequestState) => void): () => void;
  setQuery(text: string): void;
  /** Reloads the current query from the first page, retiring any request in flight. */
  refresh(): void;
  /** Requests the next page or explicitly retries the last failed continuation. */
  loadMore(): void;
  dispose(): void;
}

export interface ChoiceRequestOptions {
  readonly load: (request: ChoiceRequest, signal: AbortSignalLike) => Promise<ChoicePage>;
  readonly createAbortHandle: () => AbortHandle;
  readonly limit: number;
  readonly initialText?: string;
  /** Keep the first occurrence of each option value, including across pages. */
  readonly deduplicateValues?: boolean;
}

function copyPage(options: readonly ChoiceEntry[]): ChoiceEntry[] {
  return options.map((entry) =>
    isChoiceGroup(entry)
      ? { ...entry, options: entry.options.map((option) => ({ ...option })) }
      : { ...entry },
  );
}

function distinctPage(
  options: readonly ChoiceEntry[],
  accepted: readonly ChoiceEntry[],
): ChoiceEntry[] {
  const seen = new Set(flattenOptions(accepted).map((option) => option.value));
  const remember = ({ value }: { value: string }) => {
    if (seen.has(value)) return false;
    seen.add(value);
    return true;
  };
  return options.flatMap((entry): ChoiceEntry[] => {
    if (!isChoiceGroup(entry)) return remember(entry) ? [entry] : [];
    const options = entry.options.filter(remember);
    return options.length > 0 ? [{ ...entry, options }] : [];
  });
}

/** Explicit, single-generation requests for a choice popup. Starts idle until asked to load. */
export function createChoiceRequests({
  load,
  createAbortHandle,
  limit,
  initialText = '',
  deduplicateValues = false,
}: ChoiceRequestOptions): ChoiceRequestController {
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new RangeError('Choice request limit must be a positive safe integer.');
  }
  const listeners = new Set<(state: ChoiceRequestState) => void>();
  let state: ChoiceRequestState = { text: initialText, status: 'idle', options: [] };
  let cursors = FIRST_CURSOR_PAGE;
  let active: { readonly handle: AbortHandle } | undefined;
  let disposed = false;

  function publish(next: ChoiceRequestState, retired?: AbortHandle): void {
    state = next;
    retired?.abort();
    for (const listener of [...listeners]) {
      if (disposed || state !== next) break;
      listener(next);
    }
  }

  function start(text: string, continuation: boolean): void {
    const retired = active?.handle;
    const base = continuation ? state.options : [];
    const nextCursor = continuation ? state.nextCursor : undefined;
    const trail = continuation ? nextCursorPage(cursors, nextCursor) : FIRST_CURSOR_PAGE;
    const cursor = currentCursor(trail);
    const request = { handle: createAbortHandle() };
    active = request;
    const isCurrent = () => active === request;

    publish(
      {
        text,
        options: base,
        status: continuation ? 'loading-more' : 'loading',
        ...(nextCursor === undefined ? {} : { nextCursor }),
      },
      retired,
    );

    void Promise.resolve()
      .then(() =>
        isCurrent()
          ? load(
              { text, limit, ...(cursor === undefined ? {} : { cursor }) },
              request.handle.signal,
            )
          : undefined,
      )
      .then((page) => {
        if (!isCurrent()) return;
        if (page === undefined) throw new TypeError('The choice provider did not return a page.');
        const received = copyPage(page.options);
        const count = deduplicateValues
          ? received.reduce(
              (total, entry) => total + (isChoiceGroup(entry) ? entry.options.length : 1),
              0,
            )
          : flattenOptions(received).length;
        if (count > limit) {
          throw new RangeError('The choice provider exceeded the requested limit.');
        }
        if (
          page.nextCursor !== undefined &&
          (typeof page.nextCursor !== 'string' || trail.cursors.includes(page.nextCursor))
        ) {
          throw new TypeError('The choice provider returned an invalid or repeated cursor.');
        }
        const appended = deduplicateValues ? distinctPage(received, base) : received;
        const options = [...base, ...appended];
        // Group headings are labels. Do not merge groups from distinct pages by heading text.
        if (continuation && !deduplicateValues) flattenOptions(options);
        active = undefined;
        cursors = trail;
        publish({
          text,
          options,
          status: 'ready',
          ...(page.nextCursor === undefined ? {} : { nextCursor: page.nextCursor }),
        });
      })
      .catch((error: unknown) => {
        if (isCurrent()) {
          active = undefined;
          publish({
            text,
            options: base,
            status: continuation ? 'load-more-error' : 'error',
            error,
            ...(nextCursor === undefined ? {} : { nextCursor }),
          });
        }
      });
  }

  return {
    get state() {
      return state;
    },
    subscribe(listener) {
      if (disposed) return () => {};
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setQuery(text) {
      if (!disposed && text !== state.text) start(text, false);
    },
    refresh() {
      if (!disposed) start(state.text, false);
    },
    loadMore() {
      if (!disposed && active === undefined && state.nextCursor !== undefined) {
        start(state.text, true);
      }
    },
    dispose() {
      if (!disposed) {
        disposed = true;
        const retired = active?.handle;
        active = undefined;
        listeners.clear();
        retired?.abort();
      }
    },
  };
}
