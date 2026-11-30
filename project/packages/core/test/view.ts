import { projectCollection } from '../src/index';
import type { CollectionQuery, ProjectionInput, ResourceId } from '../src/index';
import { treeRecords } from './fixture-records';

type TreeValue = (typeof treeRecords)[number]['value'];

// The shared vectors match text against the record name and sort by name.
export const access: ProjectionInput<TreeValue>['access'] = {
  searchable: (value) => [value.name],
  property: (value, property) => (value as Record<string, unknown>)[property],
};
export const columns: ProjectionInput<TreeValue>['columns'] = {
  name: { value: (value) => value.name },
};

export function project(query: CollectionQuery, expanded: ReadonlySet<ResourceId>) {
  return projectCollection({ records: treeRecords, query, expanded, access, columns });
}
