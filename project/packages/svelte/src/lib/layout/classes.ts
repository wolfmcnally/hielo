// The public layout classes, built from props. The components render these, and a page that
// Svelte does not render writes the same classes against `@wolfmcnally/hielo/layout.css`.

/** A spacing step: `--hielo-space-1` to `--hielo-space-6`, which follow the nearest density. */
export type SpaceSize = 1 | 2 | 3 | 4 | 5 | 6;
/** A font-size step: `--hielo-font-size-1` to `--hielo-font-size-3`. */
export type FontSize = 1 | 2 | 3;

/** The step a layout uses when it names none. */
export const DEFAULT_SIZE: SpaceSize = 4;

export interface SpaceBetweenOptions {
  direction?: 'vertical' | 'horizontal' | undefined;
  size?: SpaceSize | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
}

/** Padding for the whole box, or per block and inline axis. */
export type Padding = SpaceSize | { block?: SpaceSize | undefined; inline?: SpaceSize | undefined };
/** Margin as padding, plus the inline start alone. */
export type Margin =
  | SpaceSize
  | {
      block?: SpaceSize | undefined;
      inline?: SpaceSize | undefined;
      inlineStart?: SpaceSize | undefined;
    };

export interface BoxOptions {
  padding?: Padding | undefined;
  margin?: Margin | undefined;
  fontSize?: FontSize | undefined;
  fontWeight?: 'normal' | 'strong' | undefined;
  color?: 'secondary' | undefined;
  textAlign?: 'start' | 'center' | 'end' | undefined;
  display?: 'block' | 'inline' | 'inline-block' | 'none' | undefined;
  float?: 'start' | 'end' | undefined;
}

export interface GridOptions {
  size?: SpaceSize | undefined;
  /** `'none'` removes the space between columns and rows, so `size` has no effect. */
  gap?: 'normal' | 'none' | undefined;
  /** Twelve equal columns that items span and offset with `gridItemClass`, instead of auto-fit. */
  twelveColumns?: boolean | undefined;
}

/** A number of the twelve columns. */
export type GridColumns = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
/** A number of columns to skip or shift by. */
export type GridShift = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

/** Where an item of a twelve-column Grid sits; any value outside its range is ignored. */
export interface GridItemOptions {
  /** A fixed span, or spans at the Grid's base (default 12), medium (32rem) and wide (48rem) widths. */
  span?:
    | GridColumns
    | {
        base?: GridColumns | undefined;
        medium?: GridColumns | undefined;
        wide?: GridColumns | undefined;
      }
    | undefined;
  /** Columns left empty before the item; reduced so offset and span fit in twelve. */
  offset?: GridShift | undefined;
  /** Columns to draw the item later by, without moving it in reading or focus order. */
  push?: GridShift | undefined;
  /** Columns to draw the item earlier by, without moving it in reading or focus order. */
  pull?: GridShift | undefined;
}

/** The class names that are strings, space-separated; the layout components build with it. */
export const join = (classes: (string | false | undefined)[]): string =>
  classes.filter((name): name is string => typeof name === 'string').join(' ');

export function spaceBetweenClass(options: SpaceBetweenOptions = {}): string {
  const size = options.size ?? DEFAULT_SIZE;
  return join([
    'hielo-space-between',
    options.direction === 'horizontal' && 'hielo-space-between--horizontal',
    size !== DEFAULT_SIZE && `hielo-space-between--size-${size}`,
    options.align !== undefined && `hielo-space-between--align-${options.align}`,
  ]);
}

// Whole box, then axes, then sides: the stylesheet orders its rules the same way, so a side
// wins over its axis and an axis over the whole box, whatever the order of an object's keys.
function spacing(kind: 'padding' | 'margin', value: Padding | Margin | undefined): string[] {
  if (value === undefined) {
    return [];
  }
  if (typeof value === 'number') {
    return [`hielo-box--${kind}-${value}`];
  }
  const sides: [string, SpaceSize | undefined][] = [
    ['block', value.block],
    ['inline', value.inline],
    ['inline-start', 'inlineStart' in value ? value.inlineStart : undefined],
  ];
  return sides.flatMap(([side, step]) =>
    step === undefined ? [] : [`hielo-box--${kind}-${side}-${step}`],
  );
}

export function boxClass(options: BoxOptions = {}): string {
  return join([
    'hielo-box',
    ...spacing('padding', options.padding),
    ...spacing('margin', options.margin),
    options.fontSize !== undefined && `hielo-box--font-size-${options.fontSize}`,
    options.fontWeight !== undefined && `hielo-box--font-weight-${options.fontWeight}`,
    options.color === 'secondary' && 'hielo-box--secondary',
    options.textAlign !== undefined && `hielo-box--text-align-${options.textAlign}`,
    options.display !== undefined && `hielo-box--display-${options.display}`,
    options.float !== undefined && `hielo-box--float-${options.float}`,
  ]);
}

export function gridClass(options: GridOptions = {}): string {
  const flush = options.gap === 'none';
  const size = options.size ?? DEFAULT_SIZE;
  return join([
    'hielo-grid',
    options.twelveColumns === true && 'hielo-grid--twelve',
    !flush && size !== DEFAULT_SIZE && `hielo-grid--size-${size}`,
    flush && 'hielo-grid--no-gap',
  ]);
}

// An integer in [min, max], or undefined for anything else, so a bad value adds no class.
const within = (value: number | undefined, min: number, max: number): number | undefined =>
  Number.isInteger(value) && value! >= min && value! <= max ? value : undefined;

/** The classes that place one item of a twelve-column Grid; none for the defaults. */
export function gridItemClass(options: GridItemOptions = {}): string {
  const value = options.span;
  const responsive = typeof value === 'object' && value !== null ? value : undefined;
  const span = within(typeof value === 'number' ? value : responsive?.base, 1, 12);
  const medium = within(responsive?.medium, 1, 12);
  const wide = within(responsive?.wide, 1, 12);
  const offset = within(options.offset, 0, 11);
  // Keep only as much offset as can fit at some width. CSS fits it to the active span.
  const smallestSpan = Math.min(span ?? 12, medium ?? 12, wide ?? 12);
  const fitted = Math.min(offset ?? 0, 12 - smallestSpan);
  const push = within(options.push, 1, 11);
  const pull = within(options.pull, 1, 11);
  return join([
    span !== undefined && span !== 12 && `hielo-grid-item--span-${span}`,
    (medium !== undefined || wide !== undefined) && 'hielo-grid-item--responsive',
    medium !== undefined && `hielo-grid-item--span-medium-${medium}`,
    wide !== undefined && `hielo-grid-item--span-wide-${wide}`,
    fitted > 0 && `hielo-grid-item--offset-${fitted}`,
    push !== undefined && `hielo-grid-item--push-${push}`,
    pull !== undefined && `hielo-grid-item--pull-${pull}`,
  ]);
}
