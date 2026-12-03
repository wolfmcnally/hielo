// Async option loader and local token filtering for `MenuCore`. Internal.
import { matchesTokens } from '@wolfmcnally/hielo-core';
import { untrack } from 'svelte';

import { isMenuGroup, type MenuGroup, type MenuItem } from './menu.js';

export type MenuEntries = readonly (MenuItem | MenuGroup)[];
export type MenuLoadOptions = (query: string, signal: AbortSignal) => Promise<MenuEntries>;
type LoadResult = { status: 'ready'; items: MenuEntries } | { status: 'error' };

export const isHeadinglessGroup = (entry: MenuItem | MenuGroup | undefined): entry is MenuGroup =>
  entry !== undefined && isMenuGroup(entry) && !entry.text && !entry.disclosure;

export function filterMenuEntries(available: MenuEntries, tokens: readonly string[]): MenuEntries {
  if (tokens.length === 0) {
    return available.filter((entry) => !(isHeadinglessGroup(entry) && entry.items.length === 0));
  }
  const matches = (item: MenuItem) => matchesTokens(tokens, [item.text]);
  return available.flatMap((entry): (MenuItem | MenuGroup)[] => {
    if (!isMenuGroup(entry)) return matches(entry) ? [entry] : [];
    const matching = entry.items.filter(matches);
    return matching.length > 0 ? [{ ...entry, items: matching }] : [];
  });
}

export interface MenuLoaderOptions {
  readonly open: () => boolean;
  readonly disabled: () => boolean;
  readonly query: () => string;
  readonly loadOptions: () => MenuLoadOptions | undefined;
}

export interface MenuLoader {
  readonly status: 'loading' | 'ready' | 'error' | undefined;
  readonly items: MenuEntries;
  retry(): void;
  reset(): void;
}

export function createMenuLoader(options: MenuLoaderOptions): MenuLoader {
  let requestVersion = $state(0);
  const request = $derived.by(() => {
    const source = options.loadOptions();
    return options.open() && !options.disabled() && source
      ? { source, query: options.query(), version: requestVersion }
      : undefined;
  });
  let loaded = $state.raw<{ request: NonNullable<typeof request>; result: LoadResult }>();
  const result = $derived(loaded && loaded.request === request ? loaded.result : undefined);
  const status = $derived(options.loadOptions() ? (result?.status ?? 'loading') : undefined);
  const items = $derived<MenuEntries>(result?.status === 'ready' ? result.items : []);

  $effect(() => {
    const current = request;
    if (!current) return;
    const controller = new AbortController();

    void untrack(async () => {
      let next: LoadResult;
      try {
        next = { status: 'ready', items: await current.source(current.query, controller.signal) };
      } catch {
        next = { status: 'error' };
      }
      if (!controller.signal.aborted && current === request) {
        loaded = { request: current, result: next };
      }
    });
    return () => controller.abort();
  });

  return {
    get status() {
      return status;
    },
    get items() {
      return items;
    },
    retry() {
      if (options.open() && status === 'error') {
        requestVersion += 1;
      }
    },
    reset() {
      if (options.loadOptions()) {
        requestVersion += 1;
      }
    },
  };
}
