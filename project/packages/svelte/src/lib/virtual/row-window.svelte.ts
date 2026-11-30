// Row windowing for virtualized views (ADR-008 amendment): which of a view's logical rows
// are rendered, and where each one sits. The only module that imports the virtualizer, so a
// replacement touches nothing else. Rows outside the window are absent; the view holds their
// space with hidden spacers computed from the offsets given here, so every rendered row sits
// at its true position in normal flow, and focusing a rendered row scrolls it into view.
import {
  defaultRangeExtractor,
  elementScroll,
  observeElementOffset,
  observeElementRect,
  Virtualizer,
} from '@tanstack/virtual-core';
import { untrack } from 'svelte';

/** Turns on row virtualization for a table or tree. */
export interface Virtualization {
  /** The scrolling region's block size, a CSS length such as `32rem` or `480px`. */
  readonly height: string;
  /** Rows rendered beyond each end of the visible ones. Default 8. */
  readonly overscan?: number;
  /**
   * The row size assumed before a row is measured, in pixels; server and client render the
   * same first rows from it. Default 32.
   */
  readonly estimatedRowSize?: number;
}

export interface RowWindowOptions {
  readonly count: () => number;
  /** A row's stable identity; measurements follow it, not its position. */
  readonly key: (index: number) => string;
  /**
   * Changes (by identity) whenever the ordered rows change, such as the view's row array;
   * the virtualizer re-reads keys only then, not on every scroll.
   */
  readonly revision: () => unknown;
  readonly indexOf: (key: string) => number | undefined;
  /** The scrolling element, once mounted. */
  readonly element: () => HTMLElement | undefined;
  /** Where the first row starts inside the scrolling element (a table's header above it). */
  readonly origin: () => number;
  readonly virtualization: () => Virtualization;
  /** Keys that must stay rendered wherever they are: the focused row, an open editor. */
  readonly pins: () => readonly string[];
  /** How much of the region's top a sticky header covers, in pixels. */
  readonly topInset?: (() => number) | undefined;
}

/** One rendered row: its position, identity, and offset from the first row. */
export interface WindowRow {
  readonly index: number;
  readonly key: string;
  readonly start: number;
  readonly size: number;
}

export interface RowWindow {
  /** The rendered rows' indexes, ascending: the visible range, overscan and pins. */
  readonly indexes: readonly number[];
  /** Where rows sit, for any indexes the view renders (the window's, and extra ones). */
  layout(indexes: readonly number[]): WindowRow[];
  /** The height of every row together. */
  readonly total: number;
  /** Scrolls a row into view. */
  scrollTo(key: string): void;
  /**
   * Keeps a row just focused in view for the next few frames, while rows near it are measured
   * and move it, as long as `wanted` holds.
   */
  keepInView(element: HTMLElement, wanted: () => boolean): void;
  /** Attach to each rendered row element (with `data-index`) to measure it. */
  readonly measure: (element: HTMLElement) => () => void;
  /** Forgets measured elements that are no longer in the document; sizes stay by key. */
  prune(): void;
}

const DEFAULT_OVERSCAN = 8;
const DEFAULT_ROW = 32;

/** How many rows fill `height` before anything is measured: the same on server and client. */
export function initialRows(virtualization: Virtualization): number {
  const estimate = virtualization.estimatedRowSize ?? DEFAULT_ROW;
  const match = /^(\d+(?:\.\d+)?)(px|rem)$/.exec(virtualization.height.trim());
  const pixels = match === null ? undefined : Number(match[1]) * (match[2] === 'rem' ? 16 : 1);
  const visible = pixels === undefined ? 20 : Math.ceil(pixels / estimate);
  return visible + (virtualization.overscan ?? DEFAULT_OVERSCAN);
}

function union(range: readonly number[], pins: readonly number[], count: number): number[] {
  const all = [...range, ...pins.filter((pin) => pin >= 0 && pin < count)].sort((a, b) => a - b);
  return all.filter((index, at) => at === 0 || all[at - 1] !== index);
}

export function createRowWindow(options: RowWindowOptions): RowWindow {
  // Bumped whenever the virtualizer's range or measurements change.
  let version = $state(0);
  let mounted = $state(false);
  const pinIndexes = () =>
    options
      .pins()
      .map((key) => options.indexOf(key))
      .filter((index): index is number => index !== undefined);
  const estimate = () => options.virtualization().estimatedRowSize ?? DEFAULT_ROW;

  const virtualizer = new Virtualizer<HTMLElement, HTMLElement>({
    count: 0,
    getScrollElement: () => options.element() ?? null,
    estimateSize: () => estimate(),
    scrollToFn: elementScroll,
    observeElementRect,
    observeElementOffset,
    onChange: () => {
      version += 1;
    },
  });

  // One key function per row revision: the virtualizer rebuilds its measurements whenever
  // this function changes, so a new one on every range change would rescan every row.
  let keyedRevision: unknown = {};
  let getItemKey = (index: number): string => options.key(index);
  function configure(): void {
    const count = options.count();
    const pins = pinIndexes();
    const revision = options.revision();
    if (revision !== keyedRevision) {
      keyedRevision = revision;
      getItemKey = (index: number): string => options.key(index);
    }
    virtualizer.setOptions({
      ...virtualizer.options,
      count,
      overscan: options.virtualization().overscan ?? DEFAULT_OVERSCAN,
      getItemKey,
      scrollMargin: options.origin(),
      rangeExtractor: (range) => union(defaultRangeExtractor(range), pins, count),
    });
  }

  // Rows attached before mounting, which the virtualizer cannot measure yet; they stay
  // rendered across mounting, so they are measured once it happens.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- bookkeeping, not state
  const early = new Set<HTMLElement>();

  $effect(() => {
    const element = options.element();
    if (element === undefined) {
      return;
    }
    // Mount once per scrolling element: re-mounting would reset the scroll position.
    const unmount = untrack(() => {
      configure();
      const stop = virtualizer._didMount();
      virtualizer._willUpdate();
      for (const row of early) {
        if (row.isConnected) {
          virtualizer.measureElement(row);
        }
      }
      early.clear();
      return stop;
    });
    mounted = true;
    return () => {
      mounted = false;
      unmount();
    };
  });
  // Before mounting (server rendering, and the client's first render that hydrates it): the
  // first rows that fill the region by estimate, plus the pins.
  function unmountedIndexes(): number[] {
    const count = options.count();
    const first = Math.min(count, initialRows(options.virtualization()));
    return union(
      Array.from({ length: first }, (_, index) => index),
      pinIndexes(),
      count,
    );
  }

  const indexes = $derived.by(() => {
    void version;
    if (!mounted) {
      return unmountedIndexes();
    }
    configure();
    return [...virtualizer.getVirtualIndexes()];
  });

  return {
    get indexes() {
      return indexes;
    },
    layout(wanted) {
      void version;
      const size = estimate();
      const measured = mounted ? virtualizer.measurementsCache : [];
      const margin = mounted ? (virtualizer.options.scrollMargin ?? 0) : 0;
      return wanted.map((index) => {
        const item = measured[index];
        return item === undefined
          ? { index, key: options.key(index), start: index * size, size }
          : { index, key: options.key(index), start: item.start - margin, size: item.size };
      });
    },
    get total() {
      void version;
      return mounted ? virtualizer.getTotalSize() : options.count() * estimate();
    },
    scrollTo(key) {
      const index = options.indexOf(key);
      if (mounted && index !== undefined) {
        virtualizer.scrollToIndex(index, { align: 'auto' });
      }
    },
    measure(element) {
      if (untrack(() => mounted)) {
        virtualizer.measureElement(element);
      } else {
        early.add(element);
      }
      return () => {
        early.delete(element);
        queueMicrotask(() => virtualizer.measureElement(null));
      };
    },
    prune() {
      virtualizer.measureElement(null);
    },
    keepInView(element, wanted) {
      let frames = 0;
      const check = () => {
        const region = options.element();
        if (region === undefined || !wanted() || !element.isConnected) {
          return;
        }
        const view = region.getBoundingClientRect();
        const box = element.getBoundingClientRect();
        const top = view.top + (options.topInset?.() ?? 0);
        if (box.top < top) {
          region.scrollTop -= top - box.top;
        } else if (box.bottom > view.bottom) {
          region.scrollTop += box.bottom - view.bottom;
        }
        frames += 1;
        if (frames < 6) {
          requestAnimationFrame(check);
        }
      };
      requestAnimationFrame(check);
    },
  };
}
