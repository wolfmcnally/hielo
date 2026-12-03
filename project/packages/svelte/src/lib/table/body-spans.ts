// Body rowspan index and virtual-window band expansion for `ResourceTable`. Pure helpers,
// independent of Svelte reactivity.
import type { ResourceRecord } from '@wolfmcnally/hielo-core';

import type { CollectionDisplayRow } from '../state/collection.svelte.js';
import type { TableColumn } from './columns.js';

export interface SpanBand {
  readonly start: number;
  readonly end: number;
}

export interface BodySpans {
  readonly cells: ReadonlyMap<string, ReadonlyMap<number, number>>;
  readonly bands: ReadonlyMap<number, SpanBand>;
  readonly sectionStarts: readonly number[];
}

export interface SpanSection<S extends { readonly index: number }> {
  readonly start: number;
  readonly spanning: boolean;
  readonly rows: S[];
}

export function computeBodySpans<T>(options: {
  readonly enabled: boolean;
  readonly rows: readonly CollectionDisplayRow<T>[];
  readonly arranged: readonly { readonly column: TableColumn<T> }[];
  readonly headerColumn: TableColumn<T> | undefined;
  readonly bodyRowSpan:
    ((record: ResourceRecord<T>, columnId: string) => number | undefined) | undefined;
}): BodySpans {
  // A zero marks a slot owned by an earlier row. Absent slots render ordinary cells.
  const cells = new Map<string, Map<number, number>>();
  const bands = new Map<number, SpanBand>();
  const sectionStarts: number[] = [];
  const { enabled, rows, arranged, headerColumn, bodyRowSpan: span } = options;
  if (!enabled || !span) {
    return { cells, bands, sectionStarts };
  }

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
}

/** Expands a virtual row window so any intersecting span band is included in full. */
export function expandWindowWithBands(
  indexes: readonly number[],
  bands: ReadonlyMap<number, SpanBand>,
): readonly number[] {
  if (bands.size === 0) {
    return indexes;
  }
  const wanted = new Set<number>();
  for (const index of indexes) {
    const band = bands.get(index);
    if (band === undefined) {
      wanted.add(index);
    } else if (!wanted.has(band.start)) {
      for (let row = band.start; row < band.end; row += 1) wanted.add(row);
    }
  }
  return [...wanted].sort((a, b) => a - b);
}

/** Groups rendered slots into native tbody sections so span bands stay together. */
export function groupSpanSections<S extends { readonly index: number }>(
  slots: readonly S[],
  bodySpans: BodySpans,
): SpanSection<S>[] {
  const { bands, sectionStarts } = bodySpans;
  const groups: SpanSection<S>[] = [];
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
}
