import { filterEquals } from './evaluate.js';
import { replaceFilterExpressionAt, type FilterExpression } from './expression.js';

type Compare = Extract<FilterExpression, { kind: 'compare' }>;

/** One structured filter chip: a single property comparison. */
export interface FilterChip {
  readonly property: string;
  readonly operator: Compare['operator'];
  readonly value: string | number;
}

/** How several chips combine: all of them, or any of them. */
export type FilterJoin = 'and' | 'or';

/** A filter read as chips: the comparisons and how they combine. */
export interface FilterTokens {
  readonly join: FilterJoin;
  readonly chips: FilterChip[];
}

/** The kinds of value a filterable property declares. */
export type ChipValueKind = 'text' | 'number' | 'option';

const toCompare = (chip: FilterChip): Compare => ({
  kind: 'compare',
  property: chip.property,
  operator: chip.operator,
  value: chip.value,
});

/**
 * The filter for a list of chips combined with `join` (AND by default): `undefined` when there
 * are none, the comparison itself when there is one.
 */
export function chipsToFilter(
  chips: readonly FilterChip[],
  join: FilterJoin = 'and',
): FilterExpression | undefined {
  if (chips.length === 0) {
    return undefined;
  }
  if (chips.length === 1) {
    return toCompare(chips[0]!);
  }
  return { kind: join, operands: chips.map(toCompare) };
}

function chipOf(expression: FilterExpression): FilterChip | undefined {
  if (expression.kind !== 'compare') {
    return undefined;
  }
  const { value } = expression;
  if (typeof value !== 'string' && typeof value !== 'number') {
    return undefined;
  }
  return { property: expression.property, operator: expression.operator, value };
}

/**
 * The chips a filter consists of and their join: no filter is no chips, one comparison is one
 * chip, and an AND or an OR of comparisons is one chip each with that join. An empty OR (which
 * matches nothing) and any other expression (NOT, text, nesting, a null or boolean value) are
 * not representable as chips and give `undefined`.
 */
export function filterToChips(filter: FilterExpression | undefined): FilterTokens | undefined {
  if (filter === undefined) {
    return { join: 'and', chips: [] };
  }
  if (filter.kind === 'or' && filter.operands.length === 0) {
    return undefined;
  }
  const join: FilterJoin = filter.kind === 'or' ? 'or' : 'and';
  const operands = filter.kind === 'and' || filter.kind === 'or' ? filter.operands : [filter];
  const chips: FilterChip[] = [];
  for (const operand of operands) {
    const chip = chipOf(operand);
    if (chip === undefined) {
      return undefined;
    }
    chips.push(chip);
  }
  return { join, chips };
}

/**
 * Converts entered text to a chip value of the property's kind: a finite number for number
 * properties (`undefined` when the text is not one), the text itself otherwise.
 */
export function chipValue(kind: ChipValueKind, input: string): string | number | undefined {
  if (kind !== 'number') {
    return input;
  }
  const trimmed = input.trim();
  const value = trimmed === '' ? Number.NaN : Number(trimmed);
  return Number.isFinite(value) ? value : undefined;
}

/** An ordered operand occurrence in the accepted comparison tree. */
export type GroupedComparisonPath = readonly [number, ...number[]];

type ComparisonGroup = Extract<FilterExpression, { readonly kind: FilterJoin }>;

export interface GroupedComparison {
  readonly kind: 'comparison';
  readonly path: GroupedComparisonPath;
  readonly chip: FilterChip;
}

export interface ComparisonSubgroup {
  readonly kind: 'group';
  readonly path: GroupedComparisonPath;
  readonly join: FilterJoin;
  readonly entries: GroupedComparisonProjection['entries'];
}

export interface GroupedComparisonProjection {
  /** A value-owned snapshot of the accepted expression, including explicit singleton joins. */
  readonly basis: ComparisonGroup;
  readonly join: FilterJoin;
  readonly entries: readonly (GroupedComparison | ComparisonSubgroup)[];
}

function editableValue(value: FilterChip['value']): boolean {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value));
}

function comparisonAt(
  expression: FilterExpression,
  path: GroupedComparisonPath,
): GroupedComparison | undefined {
  const chip = chipOf(expression);
  return chip !== undefined && editableValue(chip.value)
    ? { kind: 'comparison', path, chip }
    : undefined;
}

function isGroup(expression: FilterExpression | undefined): expression is ComparisonGroup {
  return expression?.kind === 'and' || expression?.kind === 'or';
}

interface ProjectGroupFrame {
  readonly group: ComparisonGroup;
  readonly path: GroupedComparisonPath | readonly [];
  index: number;
  readonly entries: (GroupedComparison | ComparisonSubgroup)[];
  readonly operands: FilterExpression[];
}

function projectGroup(root: ComparisonGroup): GroupedComparisonProjection | undefined {
  if (root.operands.length === 0) return undefined;
  const stack: ProjectGroupFrame[] = [
    { group: root, path: [], index: 0, entries: [], operands: [] },
  ];
  while (stack.length > 0) {
    const frame = stack[stack.length - 1]!;
    if (frame.index < frame.group.operands.length) {
      const index = frame.index;
      frame.index += 1;
      const expression = frame.group.operands[index]!;
      const path: GroupedComparisonPath =
        frame.path.length === 0 ? [index] : [...frame.path, index];
      if (isGroup(expression)) {
        if (expression.operands.length === 0) return undefined;
        stack.push({ group: expression, path, index: 0, entries: [], operands: [] });
      } else {
        const comparison = comparisonAt(expression, path);
        if (comparison === undefined) return undefined;
        frame.entries.push(comparison);
        frame.operands.push(toCompare(comparison.chip));
      }
      continue;
    }
    stack.pop();
    const basis: FilterExpression = { kind: frame.group.kind, operands: frame.operands };
    if (stack.length === 0) {
      return { basis, join: frame.group.kind, entries: frame.entries };
    }
    const parent = stack[stack.length - 1]!;
    parent.entries.push({
      kind: 'group',
      path: frame.path as GroupedComparisonPath,
      join: frame.group.kind,
      entries: frame.entries,
    });
    parent.operands.push(basis);
  }
  return undefined;
}

/**
 * Captures an AND/OR tree of nonempty groups and finite comparison values.
 * An explicit join stays a join even when it has only one operand.
 */
export function projectGroupedComparisons(
  filter: FilterExpression | undefined,
): GroupedComparisonProjection | undefined {
  return isGroup(filter) ? projectGroup(filter) : undefined;
}

type GroupedComparisonRefusal = { readonly status: 'unsupported' | 'stale' | 'invalid-path' };
type ProposedGroupedComparison = { readonly status: 'proposed'; readonly filter: FilterExpression };

export type GroupedComparisonEdit =
  ProposedGroupedComparison | GroupedComparisonRefusal | { readonly status: 'unchanged' };

export type GroupedComparisonRemoval =
  | ProposedGroupedComparison
  | GroupedComparisonRefusal
  | { readonly status: 'would-empty-root' | 'would-empty-group' };

export type ComparisonGroupCreation = ProposedGroupedComparison | GroupedComparisonRefusal;

export type ComparisonGroupRemoval = GroupedComparisonRemoval;

function acceptedComparisonRoot(
  accepted: FilterExpression | undefined,
  projection: GroupedComparisonProjection | undefined,
): { readonly status: 'root'; readonly root: ComparisonGroup } | GroupedComparisonRefusal {
  if (projection === undefined) return { status: 'unsupported' };
  if (!filterEquals(accepted, projection.basis)) return { status: 'stale' };
  return accepted?.kind === 'and' || accepted?.kind === 'or'
    ? { status: 'root', root: accepted }
    : { status: 'unsupported' };
}

function groupAt(root: ComparisonGroup, path: readonly number[]): ComparisonGroup | undefined {
  let group = root;
  for (const index of path) {
    if (!Number.isSafeInteger(index) || index < 0) return undefined;
    const next: FilterExpression | undefined = group.operands[index];
    if (!isGroup(next)) return undefined;
    group = next;
  }
  return group;
}

function groupedOperandTarget(
  accepted: FilterExpression | undefined,
  projection: GroupedComparisonProjection | undefined,
  path: GroupedComparisonPath,
) {
  const target = acceptedComparisonRoot(accepted, projection);
  if (target.status !== 'root') return target;
  const index = path.at(-1);
  if (index === undefined || !Number.isSafeInteger(index) || index < 0) {
    return { status: 'invalid-path' } as const;
  }
  const parentPath = path.slice(0, -1);
  const parent = groupAt(target.root, parentPath);
  const operand = parent?.operands[index];
  if (parent === undefined || operand === undefined) return { status: 'invalid-path' } as const;
  return { status: 'target', root: target.root, parentPath, parent, index, operand } as const;
}

function proposeReplacement(
  root: ComparisonGroup,
  path: readonly number[],
  replacement: FilterExpression,
): ProposedGroupedComparison | { readonly status: 'invalid-path' } {
  const result = replaceFilterExpressionAt(root, { basis: root, path }, replacement);
  // These paths were just resolved against this root, and the replacement is a new node.
  return result.status === 'proposed' ? result : { status: 'invalid-path' };
}

function removeOperand({
  root,
  parentPath,
  parent,
  index,
}: Extract<
  ReturnType<typeof groupedOperandTarget>,
  { status: 'target' }
>): GroupedComparisonRemoval {
  if (parent.operands.length === 1) {
    return { status: parent === root ? 'would-empty-root' : 'would-empty-group' };
  }
  return proposeReplacement(root, parentPath, {
    kind: parent.kind,
    operands: parent.operands.filter((_, position) => position !== index),
  });
}

/** Proposes replacing exactly the requested occurrence against the still-accepted expression. */
export function replaceGroupedComparison(
  accepted: FilterExpression | undefined,
  projection: GroupedComparisonProjection | undefined,
  path: GroupedComparisonPath,
  chip: FilterChip,
): GroupedComparisonEdit {
  if (!editableValue(chip.value)) return { status: 'unsupported' };
  const target = groupedOperandTarget(accepted, projection, path);
  if (target.status !== 'target') return target;
  if (target.operand.kind !== 'compare') return { status: 'invalid-path' };
  const replacement = toCompare(chip);
  if (filterEquals(target.operand, replacement)) return { status: 'unchanged' };
  return proposeReplacement(target.root, path, replacement);
}

/**
 * Proposes removal of one accepted comparison occurrence. The containing root or subgroup
 * must retain an operand so empty-join semantics are never inferred from a removal.
 */
export function removeGroupedComparison(
  accepted: FilterExpression | undefined,
  projection: GroupedComparisonProjection | undefined,
  path: GroupedComparisonPath,
): GroupedComparisonRemoval {
  const target = groupedOperandTarget(accepted, projection, path);
  if (target.status !== 'target') return target;
  return target.operand.kind === 'compare' ? removeOperand(target) : { status: 'invalid-path' };
}

/**
 * Wraps a nonempty contiguous span of direct root comparisons in an explicit subgroup,
 * preserving their order and the original root join.
 */
export function createComparisonGroup(
  accepted: FilterExpression | undefined,
  projection: GroupedComparisonProjection | undefined,
  {
    start,
    count,
    join,
  }: { readonly start: number; readonly count: number; readonly join: FilterJoin },
): ComparisonGroupCreation {
  const target = acceptedComparisonRoot(accepted, projection);
  if (target.status !== 'root') return target;
  if (join !== 'and' && join !== 'or') return { status: 'unsupported' };
  const { root } = target;
  if (
    !Number.isSafeInteger(start) ||
    start < 0 ||
    !Number.isSafeInteger(count) ||
    count < 1 ||
    count > root.operands.length - start
  ) {
    return { status: 'invalid-path' };
  }
  const end = start + count;
  const selected = root.operands.slice(start, end);
  if (!selected.every((operand) => operand.kind === 'compare')) {
    return { status: 'invalid-path' };
  }
  return {
    status: 'proposed',
    filter: {
      kind: root.kind,
      operands: [
        ...root.operands.slice(0, start),
        { kind: join, operands: selected },
        ...root.operands.slice(end),
      ],
    },
  };
}

/** Replaces one same-join subgroup with its ordered operands, preserving the parent join. */
export function ungroupComparisonGroup(
  accepted: FilterExpression | undefined,
  projection: GroupedComparisonProjection | undefined,
  path: GroupedComparisonPath,
): ProposedGroupedComparison | GroupedComparisonRefusal {
  const target = groupedOperandTarget(accepted, projection, path);
  if (target.status !== 'target') return target;
  const { root, parentPath, parent, index, operand: group } = target;
  if (!isGroup(group)) return { status: 'invalid-path' };
  if (group.kind !== parent.kind) return { status: 'unsupported' };
  return proposeReplacement(root, parentPath, {
    kind: parent.kind,
    operands: [
      ...parent.operands.slice(0, index),
      ...group.operands,
      ...parent.operands.slice(index + 1),
    ],
  });
}

/** Removes one explicit subgroup, keeping the accepted parent join and at least one operand. */
export function removeComparisonGroup(
  accepted: FilterExpression | undefined,
  projection: GroupedComparisonProjection | undefined,
  path: GroupedComparisonPath,
): ComparisonGroupRemoval {
  const target = groupedOperandTarget(accepted, projection, path);
  if (target.status !== 'target') return target;
  return isGroup(target.operand) ? removeOperand(target) : { status: 'invalid-path' };
}

/**
 * Moves an operand by one position among siblings.
 * A boundary or an adjacent structurally equal operand leaves the accepted order unchanged.
 */
export function moveGroupedOperand(
  accepted: FilterExpression | undefined,
  projection: GroupedComparisonProjection | undefined,
  path: GroupedComparisonPath,
  direction: 'previous' | 'next',
): GroupedComparisonEdit {
  const target = groupedOperandTarget(accepted, projection, path);
  if (target.status !== 'target') return target;
  if (direction !== 'previous' && direction !== 'next') return { status: 'unsupported' };
  const { root, parentPath, parent, index, operand } = target;
  const beside = index + (direction === 'previous' ? -1 : 1);
  const sibling = parent.operands[beside];
  if (sibling === undefined || filterEquals(operand, sibling)) return { status: 'unchanged' };

  const moved = [...parent.operands];
  moved[index] = sibling;
  moved[beside] = operand;
  return proposeReplacement(root, parentPath, { kind: parent.kind, operands: moved });
}

/** Proposes an explicit join change at the root or a subgroup, keeping its operands in order. */
export function changeComparisonJoin(
  accepted: FilterExpression | undefined,
  projection: GroupedComparisonProjection | undefined,
  path: readonly number[],
  join: FilterJoin,
): GroupedComparisonEdit {
  const target = acceptedComparisonRoot(accepted, projection);
  if (target.status !== 'root') return target;
  if (join !== 'and' && join !== 'or') return { status: 'unsupported' };
  const parent = groupAt(target.root, path);
  if (parent === undefined) return { status: 'invalid-path' };
  return parent.kind === join
    ? { status: 'unchanged' }
    : proposeReplacement(target.root, path, { kind: join, operands: parent.operands });
}
