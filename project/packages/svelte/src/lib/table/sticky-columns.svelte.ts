// Sticky leaf column width measurement and offset computation for `ResourceTable`.
import type { StickyPlace } from './base/contracts.js';
import { stickyCounts, stickyOffsets } from './columns.js';
import type { StickyColumns } from './columns.js';

const EMPTY_WIDTHS: ReadonlyMap<string, number> = new Map();

export interface StickyColumnController {
  readonly placeOf: (key: string) => StickyPlace | undefined;
}

/**
 * Observes leaf header cells in display order and computes the inline sticky placement of
 * leading and trailing pinned columns. Structural columns (`s:*`) and data columns (`c:*`)
 * use disjoint keys so no column id can share a structural column's place.
 */
export function createStickyColumns(options: {
  readonly wrapper: () => HTMLElement | undefined;
  readonly leafKeys: () => readonly string[];
  readonly stickyColumns: () => StickyColumns;
}): StickyColumnController {
  let leafWidths = $state.raw<ReadonlyMap<string, number>>(EMPTY_WIDTHS);
  const leafKeys = $derived(options.leafKeys());
  const sticky = $derived(stickyCounts(leafKeys.length, options.stickyColumns()));
  const hasStickyColumns = $derived(sticky.first > 0 || sticky.last > 0);
  const stickyPlaces = $derived.by(() => {
    /* eslint-disable svelte/prefer-svelte-reactivity -- Immutable snapshot rebuilt from measured header widths. */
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
    /* eslint-enable svelte/prefer-svelte-reactivity */
  });

  // Each leaf header cell is observed, so a resize or reorder that keeps the row's width still
  // updates the offsets.
  $effect(() => {
    /* eslint-disable svelte/prefer-svelte-reactivity -- Local lookup maps scoped to one observer lifecycle. */
    const wanted = new Set(leafKeys);
    const head = options.wrapper()?.querySelector(':scope > table > thead') ?? undefined;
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
    /* eslint-enable svelte/prefer-svelte-reactivity */
  });

  return {
    placeOf: (key: string) => stickyPlaces.get(key),
  };
}
