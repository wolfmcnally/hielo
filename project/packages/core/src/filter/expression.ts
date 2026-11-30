/**
 * A serializable structured filter: free text and property comparisons, composed with `and`,
 * `or` and `not`. This is the carrier the model needs now; the collection engine owns the
 * grammar and its semantics (normalization, null handling, what each operator means for
 * each value type) and may refine both before the first public release.
 */
export type FilterExpression =
  | { readonly kind: 'and' | 'or'; readonly operands: readonly FilterExpression[] }
  | { readonly kind: 'not'; readonly operand: FilterExpression }
  | { readonly kind: 'text'; readonly text: string }
  | {
      readonly kind: 'compare';
      readonly property: string;
      readonly operator: '=' | '!=' | '<' | '<=' | '>' | '>=' | 'contains';
      readonly value: string | number | boolean | null;
    };

/** Steps from the root: an AND/OR operand index or the single `operand` of NOT. */
export type FilterExpressionPath = readonly (number | 'operand')[];

/** Identifies a node occurrence in one immutable, accepted expression. */
export interface FilterExpressionAddress {
  readonly basis: FilterExpression;
  readonly path: FilterExpressionPath;
}

export type FilterExpressionEdit =
  | { readonly status: 'proposed'; readonly filter: FilterExpression }
  | { readonly status: 'stale' | 'invalid-path' | 'unchanged' };

type Ancestor =
  | { node: Extract<FilterExpression, { kind: 'not' }>; step: 'operand' }
  | { node: Extract<FilterExpression, { kind: 'and' | 'or' }>; step: number };

/**
 * Proposes replacing a single occurrence, copying only its ancestors. The empty path addresses
 * the whole expression. Capture the accepted root when editing starts and use immutable updates:
 * any other root, including an equal copy, makes the address stale. Replacing a node with itself
 * leaves the expression unchanged.
 */
export function replaceFilterExpressionAt(
  accepted: FilterExpression | undefined,
  { basis, path }: FilterExpressionAddress,
  replacement: FilterExpression,
): FilterExpressionEdit {
  if (accepted !== basis) return { status: 'stale' };

  const ancestors: Ancestor[] = [];
  let node: FilterExpression = accepted;
  for (const step of path) {
    if (node.kind === 'not' && step === 'operand') {
      ancestors.push({ node, step });
      node = node.operand;
    } else if (
      (node.kind === 'and' || node.kind === 'or') &&
      typeof step === 'number' &&
      Number.isSafeInteger(step) &&
      step >= 0
    ) {
      const operand = node.operands[step];
      if (operand === undefined) return { status: 'invalid-path' };
      ancestors.push({ node, step });
      node = operand;
    } else {
      return { status: 'invalid-path' };
    }
  }

  if (node === replacement) return { status: 'unchanged' };

  let filter = replacement;
  while (ancestors.length > 0) {
    const { node: parent, step } = ancestors.pop()!;
    if (step === 'operand') {
      filter = { ...parent, operand: filter };
    } else {
      const operands = [...parent.operands];
      operands[step] = filter;
      filter = { ...parent, operands };
    }
  }
  return { status: 'proposed', filter };
}
