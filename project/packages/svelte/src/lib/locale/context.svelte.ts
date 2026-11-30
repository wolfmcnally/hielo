// The locale a Hielo component renders with: the nearest `HieloLocale`, or English in en-US.
import { getContext, setContext } from 'svelte';

import { createFormatters, DEFAULT_LOCALE, type Formatters } from './format.js';
import { englishMessages, type HieloMessages } from './messages.js';

export interface HieloLocaleContext {
  readonly locale: string;
  readonly messages: HieloMessages;
  readonly format: Formatters;
}

const KEY = Symbol('hielo-locale');

const DEFAULT: HieloLocaleContext = {
  locale: DEFAULT_LOCALE,
  messages: englishMessages,
  format: createFormatters(DEFAULT_LOCALE),
};

/**
 * The current catalogue, locale and formatters. Call it while a component initializes, as
 * Svelte's context requires, and read its properties where they are used: they follow a change
 * of the provider's `locale` or `messages`.
 */
export function useHieloLocale(): HieloLocaleContext {
  return getContext<HieloLocaleContext | undefined>(KEY) ?? DEFAULT;
}

/** Provides a locale context to the calling component's descendants. Internal. */
export function provideHieloLocale(context: HieloLocaleContext): void {
  setContext(KEY, context);
}
