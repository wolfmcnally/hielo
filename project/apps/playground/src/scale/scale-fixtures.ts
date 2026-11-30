import type { ResourceRecord } from '@wolfmcnally/hielo-core';

import { objectRecords } from '../table/objects';
import type { StoredObject } from '../table/objects';

/** A node of the large local trees. */
export interface ScaleNode {
  readonly name: string;
  readonly kind: 'folder' | 'file';
}

const folder = (id: string, name: string, parentId?: string): ResourceRecord<ScaleNode> => ({
  id,
  value: { name, kind: 'folder' },
  ...(parentId === undefined ? {} : { parentId }),
});
const file = (id: string, name: string, parentId: string): ResourceRecord<ScaleNode> => ({
  id,
  value: { name, kind: 'file' },
  parentId,
  hasChildren: false,
});

/**
 * A spine of folders 20 deep; each level also holds two folders of 1,500 files, about 60,000
 * nodes, so "expand all" meets its row limit long before the bottom.
 */
function deepTree(): ResourceRecord<ScaleNode>[] {
  const records: ResourceRecord<ScaleNode>[] = [];
  let parent: string | undefined;
  for (let level = 1; level <= 20; level += 1) {
    const id = `${parent ?? ''}level-${level}/`;
    records.push(folder(id, `level-${level}`, parent));
    for (const side of ['a', 'b']) {
      const sideId = `${id}${side}/`;
      records.push(folder(sideId, `${side}-${level}`, id));
      for (let n = 1; n <= 1500; n += 1) {
        records.push(file(`${sideId}f${n}`, `file-${level}${side}-${n}`, sideId));
      }
    }
    parent = id;
  }
  return records;
}

/** One folder of 10,000 files. */
function wideTree(): ResourceRecord<ScaleNode>[] {
  const records = [folder('wide/', 'wide')];
  for (let n = 1; n <= 10_000; n += 1) {
    records.push(file(`wide/f${n}`, `item-${String(n).padStart(5, '0')}`, 'wide/'));
  }
  return records;
}

let cache:
  | {
      readonly flat100k: ResourceRecord<StoredObject>[];
      readonly deepTree: ResourceRecord<ScaleNode>[];
      readonly wideTree: ResourceRecord<ScaleNode>[];
    }
  | undefined;

/** The large local fixtures, built once and the same on every load. */
export function scaleFixtures() {
  cache ??= { flat100k: objectRecords(100_000), deepTree: deepTree(), wideTree: wideTree() };
  return cache;
}
