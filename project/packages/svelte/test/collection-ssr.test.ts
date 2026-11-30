import type { ResourceSource } from '@wolfmcnally/hielo-core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import Cards from '../src/lib/cards/Cards.svelte';
import { createResourceCollection } from '../src/lib/state/index';
import ResourceTree from '../src/lib/tree/ResourceTree.svelte';
import CollectionProbe from './CollectionProbe.svelte';

const refuse = () => {
  throw new Error('server rendering must not start a request');
};

// A connected controller would call both; server rendering must call neither.
const source: ResourceSource<{ name: string }> = {
  capabilities: {
    textSearch: false,
    filtering: false,
    sorting: false,
    paging: ['cursor'],
    totalCount: false,
    matchingCount: false,
    selectAllMatching: false,
  },
  loadRoots: refuse,
  loadChildren: refuse,
};

describe('collection controller on the server', () => {
  it('renders the idle initial state deterministically and requests nothing', () => {
    const first = render(CollectionProbe, { props: { source, createAbortHandle: refuse } });
    const second = render(CollectionProbe, { props: { source, createAbortHandle: refuse } });
    expect(first.body).toBe(second.body);
    expect(first.body).toContain('data-status="idle"');
    expect(first.body).toContain('0 rows');
  });

  it('lets only the table show a grouped collection', () => {
    // A grouped collection's rows are the members of its open groups, and only the table
    // renders and opens groups: a tree or cards over one would show nothing and say nothing.
    const collection = createResourceCollection({
      source: { ...source, grouped: { loadGroupPage: refuse, loadGroupChildren: refuse } },
      grouped: true,
      createAbortHandle: refuse,
    });
    const label = 'Objects';
    expect(
      () =>
        render(ResourceTree, {
          props: { collection, label, itemLabel: (record) => record.id },
        }).body,
    ).toThrow('ResourceTree cannot show a grouped collection');
    expect(() => render(Cards, { props: { collection, label, sections: [] } }).body).toThrow(
      'Cards cannot show a grouped collection',
    );
  });
});
