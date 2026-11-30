import flat from '../../../fixtures/flat-resources.json';
import tree from '../../../fixtures/object-tree.json';
import type { ResourceRecord } from '../src/index';

interface FixtureRecord {
  readonly id: string;
  readonly parentId: string | null;
  readonly hasChildren?: boolean;
}

// The shared fixtures write a root's parent as null; a ResourceRecord omits it.
function toRecords<T extends FixtureRecord>(records: readonly T[]): ResourceRecord<T>[] {
  return records.map((value) => ({
    id: value.id,
    value,
    ...(value.parentId === null ? {} : { parentId: value.parentId }),
    ...(value.hasChildren === undefined ? {} : { hasChildren: value.hasChildren }),
  }));
}

export const flatRecords = toRecords(flat.records);
export const treeRecords = toRecords(tree.records);
