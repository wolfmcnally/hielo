import type { FilterExpression } from '../filter/expression.js';
import type { CollectionQuery } from '../model/query.js';

function cloneFilter(expression: FilterExpression): FilterExpression {
  // Post-order without recursion, so filters of any depth are copied.
  const copies = new Map<FilterExpression, FilterExpression>();
  const stack: { node: FilterExpression; expanded: boolean }[] = [
    { node: expression, expanded: false },
  ];
  while (stack.length > 0) {
    const frame = stack[stack.length - 1]!;
    const node = frame.node;
    if (node.kind === 'text') {
      copies.set(node, { kind: 'text', text: node.text });
      stack.pop();
      continue;
    }
    if (node.kind === 'compare') {
      const { property, operator, value } = node;
      copies.set(node, { kind: 'compare', property, operator, value });
      stack.pop();
      continue;
    }
    const children = node.kind === 'not' ? [node.operand] : node.operands;
    if (!frame.expanded) {
      frame.expanded = true;
      for (const child of children) {
        if (!copies.has(child)) {
          stack.push({ node: child, expanded: false });
        }
      }
      continue;
    }
    stack.pop();
    copies.set(
      node,
      node.kind === 'not'
        ? { kind: 'not', operand: copies.get(node.operand)! }
        : { kind: node.kind, operands: node.operands.map((child) => copies.get(child)!) },
    );
  }
  return copies.get(expression)!;
}

/**
 * A value-owned copy of a query, made without recursion. Reading every field also makes a
 * reactive caller depend on the whole query, so in-place updates are seen.
 */
export function cloneQuery(query: CollectionQuery): CollectionQuery {
  const page = query.page;
  return {
    ...(query.text === undefined ? {} : { text: query.text }),
    ...(query.filter === undefined ? {} : { filter: cloneFilter(query.filter) }),
    ...(query.sort === undefined
      ? {}
      : {
          sort: query.sort.map((rule) => ({ columnId: rule.columnId, direction: rule.direction })),
        }),
    ...(page === undefined
      ? {}
      : {
          page:
            page.kind === 'offset'
              ? { kind: 'offset' as const, index: page.index, size: page.size }
              : {
                  kind: 'cursor' as const,
                  size: page.size,
                  ...(page.cursor === undefined ? {} : { cursor: page.cursor }),
                },
        }),
  };
}
