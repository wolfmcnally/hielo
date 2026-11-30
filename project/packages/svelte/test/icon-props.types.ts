// Type-level check, not a test: an icon draws a glyph by name or its own glyph, never both, so
// the props type refuses neither and both. The package's type check fails on an unused directive.
import type { IconProps } from '../src/lib/primitives/Icon.svelte';
import { stockGlyphs } from '../src/lib/primitives/icon-glyphs';

const glyph = stockGlyphs.close!;

export const byName: IconProps = { name: 'close' };
export const own: IconProps = { glyph };
// @ts-expect-error An icon needs a source.
export const neither: IconProps = {};
// @ts-expect-error An icon has one source.
export const both: IconProps = { name: 'close', glyph };
