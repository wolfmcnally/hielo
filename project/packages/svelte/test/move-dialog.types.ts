// The package type check proves that records-only callers and typed sources remain supported.
import type { ResourceRecord, ResourceSource } from '@wolfmcnally/hielo-core';

import type { ComponentProps } from 'svelte';

import type { MoveDialog } from '../src/lib/index.js';

type Item = { readonly name: string; readonly folder: boolean };
type Props = ComponentProps<typeof MoveDialog<Item>>;

const records: readonly ResourceRecord<Item>[] = [
  { id: 'report', value: { name: 'Report', folder: false }, parentId: 'reports' },
];

export const recordsOnly: Props = {
  records,
  ids: ['report'],
  itemLabel: (record) => record.value.name,
  isDestination: (record) => record.value.folder,
  onMove: () => {},
};

const source: ResourceSource<Item> = {
  capabilities: {
    textSearch: false,
    filtering: false,
    sorting: false,
    paging: [],
    totalCount: false,
    matchingCount: false,
  },
  async loadRoots() {
    return { items: [{ id: 'reports', value: { name: 'Reports', folder: true } }] };
  },
};

export const withSource: Props = { ...recordsOnly, source };
export const withInitialPath: Props = { ...withSource, initialDestination: ['reports', 'archive'] };
export const withInitialParent: Props = { ...recordsOnly, initialDestination: 'reports' };
export const withInitialTopLevel: Props = { ...recordsOnly, initialDestination: null };
