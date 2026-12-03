// What a collection view announces, shared by the table and the cards: a settled search or filter
// result, with a selection the same change cleared; the page after a page request; a selection
// count change; and a load failure. Call it while a component initializes. Internal.
import {
  filterEquals,
  queriesEqual,
  scopesEqual,
  type CollectionQuery,
  type FilterExpression,
} from '@wolfmcnally/hielo-core';
import { untrack } from 'svelte';

import type { Announcer } from '../a11y/announcer.svelte.js';
import type { HieloLocaleContext } from '../locale/context.svelte.js';
import type { ResourceCollection } from '../state/collection.svelte.js';
import { errorText, retryable } from './state-views.js';

export interface CollectionAnnouncements {
  /** A filter control's change, announced with its result once that settles. */
  filterChanged(describe: () => string, filter: FilterExpression | undefined): void;
  /** A page control's request, announced when that page settles. */
  pageRequested(page: number): void;
}

export interface ResultAnnouncement {
  readonly reason: 'filter' | 'page';
  readonly matchingCount: number | undefined;
  readonly shownCount: number;
  readonly page: number | undefined;
  readonly text: string;
}

export function announceCollection<T>(
  collection: ResourceCollection<T>,
  announcer: Announcer,
  locale: HieloLocaleContext,
  resultAnnouncement?: (detail: ResultAnnouncement) => string | undefined,
): CollectionAnnouncements {
  const t = () => locale.messages.states;
  const count = (value: number) => ({ count: value, countText: locale.format.number(value) });

  function resultText(
    reason: ResultAnnouncement['reason'],
    text: string,
    matchingCount: number | undefined,
    page: number | undefined,
    shownCount: number,
  ): string {
    return (
      resultAnnouncement?.({
        reason,
        text,
        matchingCount,
        shownCount,
        page,
      })?.trim() || text
    );
  }

  // A filter interaction is announced once, when its result settles: what changed, then the
  // result. A selection cleared by any of several superseding changes is still reported.
  let resultPending = false;
  let selectionAtChange = 0;
  // What the filter did, and the filter it proposed: a proposal the owner declines, or one
  // superseded before it applies, is not announced with a later result.
  let filterChange: { describe: () => string; filter: FilterExpression | undefined } | undefined;
  let previousScope = untrack(() =>
    JSON.stringify([collection.query.text ?? '', collection.query.filter]),
  );
  let previousCount = untrack(() => collection.selection.selected.size);
  let pageAnnouncement: { page: number; query: CollectionQuery } | undefined;
  $effect(() => {
    const scope = JSON.stringify([collection.query.text ?? '', collection.query.filter]);
    untrack(() => {
      if (scope !== previousScope) {
        previousScope = scope;
        selectionAtChange = resultPending
          ? Math.max(selectionAtChange, previousCount)
          : previousCount;
        resultPending = true;
      }
    });
  });
  $effect(() => {
    const selected = collection.selection.selected.size;
    untrack(() => {
      if (selected !== previousCount) {
        const cleared = selected === 0 && resultPending;
        previousCount = selected;
        if (!cleared) {
          announcer.announce(t().selected(count(selected)));
        }
      }
    });
  });
  $effect(() => {
    const settled = collection.status === 'loaded' && !collection.stale;
    // A source may page without counting matches; the page alone is not the result's size.
    const matches = collection.counts.matchingCount;
    const index = collection.pageIndex;
    const query = collection.query;
    untrack(() => {
      if (!settled) {
        return;
      }
      const request = pageAnnouncement;
      const requestedPage =
        request !== undefined &&
        index === request.page &&
        scopesEqual(request.query, query) &&
        request.query.page?.kind === query.page?.kind &&
        request.query.page?.size === query.page?.size;
      if (requestedPage || (request !== undefined && !queriesEqual(request.query, query))) {
        pageAnnouncement = undefined;
      }
      if (!resultPending && !requestedPage) {
        return;
      }

      const shownCount = collection.rows.length;
      // A newer request may start after settlement but before LiveRegion writes the result.
      const options = {
        when: () =>
          collection.status === 'loaded' &&
          !collection.stale &&
          queriesEqual(collection.query, query) &&
          collection.pageIndex === index &&
          collection.counts.matchingCount === matches &&
          collection.rows.length === shownCount,
      };
      if (resultPending) {
        resultPending = false;
        const cleared = selectionAtChange > 0 && collection.selection.selected.size === 0;
        const result = resultText(
          'filter',
          matches === undefined ? t().resultsUpdated : t().matches(count(matches)),
          matches,
          index,
          shownCount,
        );
        const parts = [
          filterChange !== undefined && filterEquals(filterChange.filter, query.filter)
            ? filterChange.describe()
            : undefined,
          result,
          cleared ? t().selectionCleared : undefined,
        ].filter((part) => part !== undefined);
        const text = parts.reduce((first, second) => t().sentence({ first, second }));
        announcer.announce(cleared ? t().sentenceEnd({ text }) : text, options);
        selectionAtChange = 0;
        filterChange = undefined;
      } else if (requestedPage && index !== undefined) {
        const text = t().page({ pageText: locale.format.number(index) });
        announcer.announce(resultText('page', text, matches, index, shownCount), options);
      }
    });
  });
  $effect(() => {
    if (collection.status === 'error') {
      untrack(() =>
        announcer.announce(
          retryable(collection.error)
            ? t().loadFailedAnnouncement
            : errorText(collection.error, t()),
          { assertive: true },
        ),
      );
    }
  });

  return {
    filterChanged: (describe, filter) => {
      filterChange = { describe, filter };
    },
    pageRequested: (page) => {
      pageAnnouncement = { page, query: collection.query };
    },
  };
}

/**
 * Resets a collection view's scroll container back to the top whenever `collection.viewRevision`
 * advances (ADR-007: filter, sort, search, or page change).
 */
export function resetScrollOnViewChange<T>(
  collection: ResourceCollection<T>,
  region: () => HTMLElement | undefined,
  options: { readonly resetScrollTop?: boolean } = {},
): void {
  const { resetScrollTop = true } = options;
  let revision = untrack(() => collection.viewRevision);
  $effect(() => {
    const next = collection.viewRevision;
    untrack(() => {
      const element = region();
      if (next !== revision && element) {
        revision = next;
        if (resetScrollTop) {
          element.scrollTop = 0;
        }
        if (element.getBoundingClientRect().top < 0) {
          element.scrollIntoView({ block: 'start' });
        }
      }
    });
  });
}
