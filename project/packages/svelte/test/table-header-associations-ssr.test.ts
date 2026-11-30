import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import TableHeaderAssociationsProbe from './TableHeaderAssociationsProbe.svelte';

it('renders explicitly authored associations across group, subgroup, column and row headers', () => {
  const { body } = render(TableHeaderAssociationsProbe);
  expect(body).toMatch(/<th scope="colgroup" colspan="2" id="usage"[ >]/);
  expect(body).toMatch(/<th scope="colgroup" colspan="2" id="eu" headers="usage"[ >]/);
  expect(body).toMatch(/<th scope="col" id="amount" headers="usage eu"[ >]/);
  expect(body).toMatch(/<th scope="row" id="q1" headers="usage eu report"[ >]/);
  expect(body).toMatch(/<td headers="usage eu amount q1" data-column-key="amount"[ >]/);
  expect(body).not.toContain('role="grid"');
});

it('preserves the grid roles, row indexes and keyboard identities with explicit references', () => {
  const { body } = render(TableHeaderAssociationsProbe, { props: { grid: true } });
  expect(body).toContain('role="grid" aria-rowcount="4"');
  expect(body).toContain('role="row" aria-rowindex="4"');
  expect(body).toMatch(
    /<th [^>]*id="eu" headers="usage" role="columnheader" data-column-kind="eu"/,
  );
  expect(body).toMatch(/<td headers="usage eu amount q1" role="gridcell" data-column-key="amount"/);
});
