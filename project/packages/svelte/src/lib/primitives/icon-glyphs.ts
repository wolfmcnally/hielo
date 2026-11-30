// The shape data an icon draws, and Hielo's own glyphs. A glyph is monochrome: its shapes paint
// with the current colour, so an icon takes the colour of the text around it.

/** Paint a shape may set instead of inheriting the icon's: none, or the current colour. */
export type IconPaint = 'none' | 'currentColor';

interface ShapePaint {
  /** The fill; `'none'` by default. */
  readonly fill?: IconPaint | undefined;
  /** The stroke; `'currentColor'` by default. */
  readonly stroke?: IconPaint | undefined;
  /** The stroke width in view-box units; 2 by default. Strokes have round caps and joins. */
  readonly strokeWidth?: number | undefined;
}

/** One shape of a glyph: an SVG path or circle, in view-box units. */
export type IconShape =
  | (ShapePaint & { readonly kind: 'path'; readonly d: string })
  | (ShapePaint & {
      readonly kind: 'circle';
      readonly cx: number;
      readonly cy: number;
      readonly r: number;
    });

/** A drawing: its shapes in paint order, in a view box that is `'0 0 16 16'` by default. */
export interface IconGlyph {
  readonly viewBox?: string | undefined;
  readonly shapes: readonly [IconShape, ...IconShape[]];
}

/** Glyphs by case-sensitive name. */
export type IconSet = Readonly<Record<string, IconGlyph | undefined>>;

/** The set's own, defined entry for `name`, never one it inherits, such as `constructor`. */
export function glyphIn(set: IconSet, name: string): IconGlyph | undefined {
  return Object.hasOwn(set, name) ? set[name] : undefined;
}

const path = (d: string, paint: ShapePaint = {}): IconShape => ({ kind: 'path', d, ...paint });
const ring: IconShape = { kind: 'circle', cx: 8, cy: 8, r: 6.5 };

/** Hielo's glyphs, used wherever no provider supplies the name. */
export const stockGlyphs: IconSet = Object.freeze({
  'chevron-down': { shapes: [path('M4 6l4 4 4-4')] },
  close: { shapes: [path('M4 4l8 8M12 4l-8 8')] },
  check: { shapes: [path('M3 8.5l3 3 7-7')] },
  success: { shapes: [ring, path('M5 8.2l2 2L11 6')] },
  error: { shapes: [ring, path('M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4')] },
  warning: { shapes: [path('M8 1.8l6.5 12H1.5z'), path('M8 6.5v3M8 11.8v.1')] },
  info: { shapes: [ring, path('M8 7.2v4M8 4.6v.1')] },
  pending: { shapes: [ring, path('M8 4.5V8l2.5 1.5')] },
  'in-progress': { shapes: [ring, path('M8 1.5a6.5 6.5 0 0 1 0 13z', { fill: 'currentColor' })] },
  stopped: { shapes: [ring, path('M5 8h6')] },
  'not-started': { shapes: [ring] },
  log: { shapes: [{ kind: 'circle', cx: 8, cy: 8, r: 2.5, fill: 'currentColor', stroke: 'none' }] },
  edit: { shapes: [path('M10.5 2.5l3 3L6 13H3v-3z')] },
  'sort-ascending': { shapes: [path('M8 13V3M4.5 6.5L8 3l3.5 3.5')] },
  'sort-descending': { shapes: [path('M8 3v10M4.5 9.5L8 13l3.5-3.5')] },
  sortable: { shapes: [path('M5 6l3-3 3 3M5 10l3 3 3-3')] },
  settings: {
    shapes: [
      { kind: 'circle', cx: 8, cy: 8, r: 2 },
      path(
        'M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4',
      ),
    ],
  },
  copy: { shapes: [path('M5.5 5.5h8v8h-8z'), path('M10.5 2.5h-8v8')] },
  refresh: { shapes: [path('M13 8a5 5 0 1 1-1.5-3.6'), path('M13 2.5v3h-3')] },
  grip: {
    shapes: [path('M6 3.5h0M10 3.5h0M6 8h0M10 8h0M6 12.5h0M10 12.5h0', { strokeWidth: 2.5 })],
  },
  external: { shapes: [path('M9 2.5h4.5V7M13.5 2.5L7.5 8.5'), path('M11.5 9.5v4h-9v-9h4')] },
  user: { shapes: [{ kind: 'circle', cx: 8, cy: 5.5, r: 3 }, path('M2.5 14a5.5 5.5 0 0 1 11 0')] },
} satisfies IconSet);

/** Hielo's own glyph for `name`, the last layer of every lookup. */
export const stockGlyph = (name: string): IconGlyph | undefined => glyphIn(stockGlyphs, name);
