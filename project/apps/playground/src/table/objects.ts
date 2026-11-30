import type { ResourceRecord } from '@wolfmcnally/hielo-core';
import type { Formatters } from '@wolfmcnally/hielo';

/** A reading file from a weather station, as the showcase lists it. */
export interface StoredObject {
  readonly name: string;
  readonly type: 'csv' | 'json' | 'log' | 'parquet' | 'png';
  /** Bytes. */
  readonly size: number;
  readonly modified: Date;
  readonly readingState: 'RAW' | 'FILTERED' | 'DEEP_FROZEN';
  /** Under a legal hold: it cannot be selected. */
  readonly locked: boolean;
}

const TYPES = ['csv', 'json', 'log', 'parquet', 'png'] as const;
const CLASSES = ['RAW', 'FILTERED', 'DEEP_FROZEN'] as const;
const PREFIXES = ['report', 'export', 'events', 'snapshot', 'thumbnail', 'invoice'];

/** A deterministic set of objects: the same on every load, server and browser. */
export function objectRecords(count = 120): ResourceRecord<StoredObject>[] {
  return Array.from({ length: count }, (_, index) => {
    const type = TYPES[index % TYPES.length]!;
    const prefix = PREFIXES[(index * 7) % PREFIXES.length]!;
    const name = `${prefix}-${String(index + 1).padStart(3, '0')}.${type}`;
    return {
      id: `objects/${name}`,
      value: {
        name,
        type,
        size: ((index * 7919) % 50_000) * 37 + 512,
        modified: new Date(
          Date.UTC(2026, 10, 1 + (index % 28), (index * 5) % 24, (index * 13) % 60),
        ),
        readingState: CLASSES[(index * 5) % CLASSES.length]!,
        locked: index % 17 === 4,
      },
    };
  });
}

/** A size in bytes, with its number in the locale Hielo renders with. */
export function formatSize(bytes: number, format: Formatters): string {
  if (bytes < 1024) {
    return `${format.number(bytes)} B`;
  }
  const tenth = new Intl.NumberFormat(format.locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return bytes < 1024 * 1024
    ? `${tenth.format(bytes / 1024)} KB`
    : `${tenth.format(bytes / 1024 / 1024)} MB`;
}

export const READING_STATE_LABELS: Record<StoredObject['readingState'], string> = {
  RAW: 'Raw',
  FILTERED: 'Filtered',
  DEEP_FROZEN: 'Deep-frozen',
};
