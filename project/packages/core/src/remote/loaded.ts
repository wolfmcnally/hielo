import type { ProjectedRow } from '../collection/project.js';
import type { ResourceId } from '../model/resource.js';
import type { CoordinatorState } from './coordinator.js';

/**
 * The rows of loaded remote data: the roots in the order the source returned them and, under
 * each expanded parent whose children are loaded, those children in source order. Nothing is
 * sorted, filtered or counted, and no id is shown twice. A remote page holds the resources the
 * source returns as results, so no row is marked as context. A row is expandable unless its
 * record says it has no children or the source cannot load children (`childrenLoadable`).
 */
export function projectLoaded<T>(
  state: Pick<CoordinatorState<T>, 'roots' | 'children'>,
  expanded: ReadonlySet<ResourceId>,
  options: { readonly childrenLoadable?: boolean } = {},
): ProjectedRow<T>[] {
  const loadable = options.childrenLoadable ?? true;
  const rows: ProjectedRow<T>[] = [];
  const seen = new Set<ResourceId>();
  const stack = [...state.roots.items].reverse().map((record) => ({ record, depth: 0 }));
  while (stack.length > 0) {
    const { record, depth } = stack.pop()!;
    if (seen.has(record.id)) {
      continue;
    }
    seen.add(record.id);
    const expandable = loadable && record.hasChildren !== false;
    const isOpen = expandable && expanded.has(record.id);
    rows.push({ record, depth, context: false, expandable, expanded: isOpen });
    if (isOpen) {
      const items = state.children.get(record.id)?.items ?? [];
      for (let i = items.length - 1; i >= 0; i -= 1) {
        stack.push({ record: items[i]!, depth: depth + 1 });
      }
    }
  }
  return rows;
}
