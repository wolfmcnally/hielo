import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import MoveDialog from '../src/lib/tree/MoveDialog.svelte';
import TreeProbe from './TreeProbe.svelte';

type View =
  | 'tree'
  | 'table'
  | 'tree-selected'
  | 'tree-single'
  | 'tree-multiple-empty'
  | 'tree-virtual'
  | 'table-virtual'
  | 'tree-create'
  | 'tree-create-empty';
const body = (view: View) => render(TreeProbe, { props: { view } }).body;
const attributes = (html: string, tag: RegExp) =>
  [...html.matchAll(tag)].map((match) =>
    ['aria-level', 'aria-posinset', 'aria-setsize', 'aria-expanded'].map(
      (name) => new RegExp(`${name}="([^"]*)"`).exec(match[0])?.[1] ?? null,
    ),
  );

describe('hierarchy on the server', () => {
  it('renders a tree with inline create as without it until a create starts', () => {
    expect(body('tree-create'), 'create alone must not render a draft').toBe(body('tree'));
    const empty = body('tree-create-empty');
    expect(empty, 'an empty tree with create must show its empty state').toContain('No resources');
    expect(empty, 'an empty tree with create must not render its list').not.toMatch(/role="tree"/);
  });

  it('renders a tree deterministically with levels, positions and owned groups', () => {
    const html = body('tree');
    expect(body('tree')).toBe(html);
    expect(html).toMatch(/<ul[^>]*role="tree"[^>]*aria-label="Files"/);
    const items = /<div[^>]*role="treeitem"[^>]*>/g;
    // docs (open), a.md, b (closed), readme.md: b's child is not rendered while it is closed.
    expect(attributes(html, items)).toEqual([
      ['1', '1', '2', 'true'],
      ['2', '1', '2', null],
      ['2', '2', '2', 'false'],
      ['1', '2', '2', null],
    ]);
    expect(html).toMatch(/aria-owns="[^"]+-group-0"/);
    expect(html).toMatch(/<ul[^>]*role="group"[^>]*id="[^"]+-group-0"/);
    expect([...html.matchAll(/role="treeitem"[^>]*tabindex="0"/g)]).toHaveLength(1);
    expect(html).not.toMatch(/aria-selected/);
  });

  it('puts the first selected visible item in the tab order and marks selection', () => {
    const html = body('tree-selected');
    expect(html).toMatch(/aria-multiselectable="true"/);
    expect(html).toMatch(/tabindex="0"[^>]*data-label="a\.md"|data-label="a\.md"[^>]*tabindex="0"/);
    expect([...html.matchAll(/aria-selected="true"/g)]).toHaveLength(1);
  });

  it('renders the selection menu only in multiple selection', () => {
    expect(body('tree-selected'), 'A selection menu must render for multiple selection').toMatch(
      /aria-label="Actions for 1 selected"/,
    );
    expect(body('tree-selected')).toContain('>1 selected<');
    expect(
      body('tree-single'),
      'A selection menu must render only for multiple selection',
    ).not.toMatch(/Actions for/);
    const empty = body('tree-multiple-empty');
    expect(empty, 'An empty multiple selection must show 0 selected').toContain('>0 selected<');
    expect(empty).toMatch(
      /aria-disabled="true"[^>]*aria-label="Actions for 0 selected"|aria-label="Actions for 0 selected"[^>]*aria-disabled="true"/,
    );
  });

  it('renders a hierarchical table as a treegrid with row levels and expanded parents', () => {
    const html = body('table');
    expect(body('table')).toBe(html);
    expect(html).toMatch(/<table[^>]*role="treegrid"/);
    const rows = /<tr[^>]*data-row-key="[^"]*"[^>]*>/g;
    expect(attributes(html, rows)).toEqual([
      ['1', '1', '2', 'true'],
      ['2', '1', '2', null],
      ['2', '2', '2', 'false'],
      ['1', '2', '2', null],
    ]);
    expect(html).toMatch(/<table[^>]*aria-rowcount="5"/);
  });

  it('renders a virtualized tree as its first window plus the tab stop, deterministically', () => {
    const html = body('tree-virtual');
    expect(body('tree-virtual')).toBe(html);
    const labels = [...html.matchAll(/role="treeitem"[^>]*data-label="([^"]+)"/g)].map((m) => m[1]);
    expect(labels).toEqual([
      'item-1',
      'item-2',
      'item-3',
      'item-4',
      'item-5',
      'item-6',
      'item-7',
      'item-50',
    ]);
    expect(html).toMatch(
      /tabindex="0"[^>]*data-label="item-50"|data-label="item-50"[^>]*tabindex="0"/,
    );
    expect([...html.matchAll(/role="treeitem"[^>]*tabindex="0"/g)]).toHaveLength(1);
    // Hidden spacers hold the skipped items' height; positions still count all hundred.
    expect(html).toMatch(/<li[^>]*class="hielo-tree__spacer[^"]*"[^>]*aria-hidden="true"/);
    const selected = /<div[^>]*role="treeitem"[^>]*data-label="item-50"[^>]*>/.exec(html)?.[0];
    expect(selected).toMatch(/aria-posinset="50"/);
    expect(selected).toMatch(/aria-setsize="100"/);
  });

  it('renders a virtualized table as a grid of its first window with the total row count', () => {
    const html = body('table-virtual');
    expect(body('table-virtual')).toBe(html);
    expect(html).toMatch(/role="grid"[^>]*aria-rowcount="101"|aria-rowcount="101"[^>]*role="grid"/);
    const indexes = [...html.matchAll(/<tr[^>]*aria-rowindex="(\d+)"/g)].map((m) => m[1]);
    expect(indexes).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
    expect(html).toMatch(/<tr[^>]*data-hielo-spacer[^>]*aria-hidden="true"/);
  });

  it('does not project destination tree items or evaluate move rules while MoveDialog is closed', () => {
    let destinationChecks = 0;
    let moveChecks = 0;
    const { body: html } = render(MoveDialog<{ readonly name: string }>, {
      props: {
        open: false,
        records: [
          { id: 'a', value: { name: 'Alpha' } },
          { id: 'b', value: { name: 'Beta' }, parentId: 'a' },
        ],
        ids: ['b'],
        itemLabel: (record) => record.value.name,
        isDestination: () => {
          destinationChecks += 1;
          return true;
        },
        canMove: () => {
          moveChecks += 1;
          return true as const;
        },
        onMove: () => {},
      },
    });
    expect(html).not.toContain('role="treeitem"');
    expect([destinationChecks, moveChecks]).toEqual([0, 0]);
  });
});
