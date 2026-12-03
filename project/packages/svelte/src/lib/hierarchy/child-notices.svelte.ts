// Announces settled child loads (and child load failures) once each for hierarchical views
// (`ResourceTable` and `TreeBody`). Call during component initialization. Internal.
import type { ResourceRecord } from '@wolfmcnally/hielo-core';
import { untrack } from 'svelte';

import type { Announcer } from '../a11y/announcer.svelte.js';
import type { HieloLocaleContext } from '../locale/context.svelte.js';
import type { ResourceCollection } from '../state/collection.svelte.js';
import { createChildNotices } from './display.js';

export function announceChildLoads<T>(
  collection: ResourceCollection<T>,
  announcer: Announcer,
  locale: HieloLocaleContext,
  labelOf: (record: ResourceRecord<T>) => string,
  enabled: () => boolean = () => true,
): void {
  const childNotices = createChildNotices();
  $effect(() => {
    if (!enabled()) {
      return;
    }
    const rows = collection.rows;
    untrack(() => {
      for (const notice of childNotices(rows)) {
        const name = labelOf(notice.row.record as ResourceRecord<T>);
        if (notice.kind === 'loaded') {
          announcer.announce(
            locale.messages.states.loadedIn({
              count: notice.count,
              countText: locale.format.number(notice.count),
              name,
            }),
          );
        } else {
          announcer.announce(locale.messages.states.loadFailedIn({ name }), { assertive: true });
        }
      }
    });
  });
}
