// The glyph an icon draws for a name: the nearest `IconProvider` that defines it, then each
// enclosing provider, then Hielo's own glyphs.
import { getContext, setContext } from 'svelte';

import { stockGlyph, type IconGlyph } from './icon-glyphs.js';

/** Looks up a glyph by name through the providers around the caller. */
export type IconResolver = (name: string) => IconGlyph | undefined;

const KEY = Symbol('hielo-icons');

/** The resolver around the calling component. Call it while the component initializes. */
export function useIconResolver(): IconResolver {
  return getContext<IconResolver | undefined>(KEY) ?? stockGlyph;
}

/** Provides a resolver to the calling component's descendants. Internal. */
export function provideIconResolver(resolver: IconResolver): void {
  setContext(KEY, resolver);
}
