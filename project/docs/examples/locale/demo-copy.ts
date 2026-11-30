import { getContext, setContext } from 'svelte';

import { demoLabel, englishDemoLocale } from './locale.js';

const context = Symbol('Hielo demo copy');

export function provideDemoCopy(activeTag: () => string): void {
  setContext(context, activeTag);
}

export function useDemoCopy(prefix: string): (key: string, english: string) => string {
  const activeTag = getContext<(() => string) | undefined>(context);
  return (key, english) =>
    demoLabel(activeTag?.() ?? englishDemoLocale.tag, `${prefix}.${key}`, english);
}
