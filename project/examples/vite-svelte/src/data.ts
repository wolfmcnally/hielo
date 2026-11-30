import { validateHierarchy, type FilterAccess, type ResourceRecord } from '@wolfmcnally/hielo-core';
import type { TableColumn } from '@wolfmcnally/hielo';

export type Item = { readonly name: string; readonly size: number };

export const files: ResourceRecord<Item>[] = [
  { id: 'alpha', value: { name: 'alpha.csv', size: 300 } },
  { id: 'beta', value: { name: 'beta.log', size: 100 } },
  { id: 'gamma', value: { name: 'gamma.json', size: 200 } },
];

export const folders: ResourceRecord<Item>[] = [
  { id: 'docs', value: { name: 'docs', size: 0 }, hasChildren: true },
  { id: 'docs/guide', value: { name: 'guide.md', size: 10 }, parentId: 'docs' },
  { id: 'readme', value: { name: 'readme.md', size: 20 } },
];

export const columns: TableColumn<Item>[] = [
  { id: 'name', header: 'Name', value: (item) => item.name },
  { id: 'size', header: 'Size', value: (item) => item.size, align: 'end' },
];

/** How the tree searches and filters its items. */
export const access: FilterAccess<Item> = {
  searchable: (item) => [item.name],
  property: () => undefined,
};

/** A runtime call into the core package: the example hierarchy is valid. */
export const hierarchyValid = validateHierarchy(folders).length === 0;
