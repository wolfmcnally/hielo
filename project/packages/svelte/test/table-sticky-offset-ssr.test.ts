import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import TableRoot from '../src/lib/table/base/TableRoot.svelte';

it('carries a composed sticky header offset on its table in SSR', () => {
  const props = {
    label: 'Files',
    stickyHeader: true,
    maxHeight: '15rem',
    children: createRawSnippet(() => ({ render: () => '<thead></thead>' })),
  };
  const ordinary = render(TableRoot, { props }).body;
  expect(ordinary).not.toContain('--_hielo-sticky-header-offset');
  const inset = render(TableRoot, { props: { ...props, stickyHeaderOffset: '1rem' } }).body;
  expect(inset).toMatch(
    /<table[^>]+class="[^"]*hielo-table__table--sticky-head[^"]*"[^>]+style="[^"]*--_hielo-sticky-header-offset: 1rem;/,
  );
});

it('drops a region height or header offset that could end its declaration', () => {
  const props = {
    label: 'Files',
    stickyHeader: true,
    children: createRawSnippet(() => ({ render: () => '<thead></thead>' })),
  };
  const kept = render(TableRoot, { props: { ...props, maxHeight: 'calc(100vh - 4rem)' } }).body;
  expect(kept).toContain('max-height: calc(100vh - 4rem)');
  const dropped = render(TableRoot, {
    props: { ...props, maxHeight: '15rem; color: blue', stickyHeaderOffset: '1rem; color: blue' },
  }).body;
  expect(dropped, 'an unsafe value was declared').not.toMatch(
    /max-height|--_hielo-sticky-header-offset|color: blue/,
  );
});
