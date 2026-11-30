import type { HieloMessages } from '@wolfmcnally/hielo';

import data from './generated.json' with { type: 'json' };
import ar from '@wolfmcnally/hielo/locale/ar-SA';
import de from '@wolfmcnally/hielo/locale/de-DE';
import es from '@wolfmcnally/hielo/locale/es-ES';
import fr from '@wolfmcnally/hielo/locale/fr-FR';
import he from '@wolfmcnally/hielo/locale/he-IL';
import hi from '@wolfmcnally/hielo/locale/hi-IN';
import ja from '@wolfmcnally/hielo/locale/ja-JP';
import ko from '@wolfmcnally/hielo/locale/ko-KR';
import ru from '@wolfmcnally/hielo/locale/ru-RU';
import th from '@wolfmcnally/hielo/locale/th-TH';
import zh from '@wolfmcnally/hielo/locale/zh-CN';

export interface DemoLocale {
  tag: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
}

// The materializer validates direction and requires en-US as the first entry.
export const demoLocales = data.choices as readonly DemoLocale[];
export const englishDemoLocale = demoLocales[0]!;
const languageDefaults: Readonly<Record<string, string>> = data.languageDefaults;
const labels: Readonly<Record<string, Readonly<Record<string, string>>>> = data.labels;

// The demo uses the same public packs as applications. English is supplied by the provider.
export const demoMessages: Readonly<Partial<Record<string, HieloMessages>>> = {
  'ar-SA': ar,
  'de-DE': de,
  'es-ES': es,
  'fr-FR': fr,
  'he-IL': he,
  'hi-IN': hi,
  'ja-JP': ja,
  'ko-KR': ko,
  'ru-RU': ru,
  'th-TH': th,
  'zh-CN': zh,
};

function candidates(request: string): string[] {
  let locale: Intl.Locale;
  try {
    locale = new Intl.Locale(request);
  } catch (error) {
    if (error instanceof RangeError) return [];
    throw error;
  }

  const tags = new Set([locale.toString()]);
  let parent = locale.baseName;
  while (parent) {
    tags.add(parent);
    const last = parent.lastIndexOf('-');
    parent = last === -1 ? '' : parent.slice(0, last);
  }
  const preferred = Object.hasOwn(languageDefaults, locale.language)
    ? languageDefaults[locale.language]
    : undefined;
  if (preferred) tags.add(preferred);
  return [...tags];
}

export function demoLocale(request: string | null): DemoLocale | undefined {
  if (!request) return undefined;
  for (const tag of candidates(request)) {
    const choice = demoLocales.find((locale) => locale.tag === tag);
    if (choice) return choice;
  }
  return undefined;
}

export function demoLabel(request: string, key: string, fallback?: string): string {
  const entries = Object.hasOwn(labels, key) ? labels[key] : undefined;
  if (entries) {
    for (const tag of [...candidates(request), englishDemoLocale.tag]) {
      const value = Object.hasOwn(entries, tag) ? entries[tag] : undefined;
      if (value !== undefined) return value;
    }
  }
  if (fallback !== undefined) return fallback;
  throw new Error(`Missing demo label: ${key}`);
}
