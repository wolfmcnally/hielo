// Lightweight locale-tag context reader for components (e.g. Tooltip, TruncatedText) that
// only need the active BCP 47 tag and never read the message catalogue or formatters.
import { getContext } from 'svelte';

/** Shared Svelte context key for HieloLocale. */
export const LOCALE_KEY = Symbol('hielo-locale');

/** The locale when an application supplies none: fixed, never the runtime's, for SSR. */
export const DEFAULT_LOCALE = 'en-US';

const DEFAULT_TAG: { readonly locale: string } = { locale: DEFAULT_LOCALE };

/** Reads only `{ locale }` from the nearest `HieloLocale` without importing `messages.ts`. */
export function useLocaleTag(): { readonly locale: string } {
  return getContext<{ readonly locale: string } | undefined>(LOCALE_KEY) ?? DEFAULT_TAG;
}
