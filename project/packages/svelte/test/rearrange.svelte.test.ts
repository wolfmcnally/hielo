import type { ResourceId, ResourceRecord, ResourceSource } from '@wolfmcnally/hielo-core';
import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';

import { displayEntries, rootPositions } from '../src/lib/hierarchy/display';
import {
  moveDestinationSource,
  moveEvidence,
  moveRefusal,
  selectionSources,
} from '../src/lib/hierarchy/rearrange';
import { MOVE, createRearranger } from '../src/lib/hierarchy/rearranger.svelte';
import { englishMessages } from '../src/lib/locale/messages';
import { createFormatters } from '../src/lib/locale/format';
import { createResourceCollection } from '../src/lib/state/index';

type Value = null;
const rec = (id: string, parentId?: string): ResourceRecord<Value> => ({
  id,
  value: null,
  ...(parentId === undefined ? {} : { parentId }),
});
// a > a1 > a1x, a > a2, b
const records = [rec('a'), rec('a1', 'a'), rec('a1x', 'a1'), rec('a2', 'a'), rec('b')];

describe('remote move destinations', () => {
  it('keeps the move inputs current and refuses contradictory ancestry', () => {
    const reasons = englishMessages.rearranging;
    const rules = { isDestination: () => true, canMove: () => 'Read-only folder' };
    const loaded = [rec('a'), rec('a1', 'a'), rec('a1x', 'a1'), rec('b'), rec('b1', 'b')];
    const moving = ['a1'];
    const evidenced = moveEvidence([rec('a1', 'a')], loaded, moving);
    expect(moveRefusal(evidenced, moving, 'a1', rules, reasons)).toBe(reasons.beingMoved);
    expect(moveRefusal(evidenced, moving, 'a1x', rules, reasons)).toBe(reasons.insideMoved);
    expect(moveRefusal(evidenced, moving, 'a', rules, reasons)).toBe(reasons.alreadyHere);
    expect(moveRefusal(evidenced, moving, 'b1', rules, reasons)).toBe('Read-only folder');

    const conflict = moveEvidence([rec('a1', 'a'), rec('b', 'elsewhere')], loaded, moving);
    expect(moveRefusal(conflict, moving, 'b1', rules, reasons)).toBe(reasons.notDestination);
    const removed = moveEvidence([], loaded, moving);
    expect(moveRefusal(removed, moving, 'b1', rules, reasons)).toBe(reasons.unavailable);
  });

  it('rejects misparented child listings and preserves the provider inputs on retry', async () => {
    const signal = new AbortController().signal;
    const query = {};
    let child = rec('a1');
    const provider: ResourceSource<Value> = {
      capabilities: {
        textSearch: false,
        filtering: false,
        sorting: false,
        paging: [],
        totalCount: false,
        matchingCount: false,
      },
      async loadRoots() {
        return { items: [rec('a')] };
      },
      async loadChildren(parent, requested, supplied) {
        expect(this).toBe(provider);
        expect(parent).toBe('a');
        expect(requested).toBe(query);
        expect(supplied).toBe(signal);
        return { items: [child] };
      },
    };
    const source = moveDestinationSource(provider, () => 'Unverifiable');
    await expect(source.loadRoots(query, signal)).resolves.toEqual({ items: [rec('a')] });
    await expect(source.loadChildren!('a', query, signal)).rejects.toThrow('Unverifiable');
    child = rec('a1', 'a');
    await expect(source.loadChildren!('a', query, signal)).resolves.toEqual({ items: [child] });
  });
});

describe('selectionSources', () => {
  it('leaves out a resource inside a selected ancestor, at any depth, in record order', () => {
    expect(
      selectionSources(new Set(['b', 'a1x', 'a']), records),
      'a resource inside a selected ancestor must be left out',
    ).toEqual({ ids: ['a', 'b'] });
  });

  it('refuses the batch when a selected resource is not among the records', () => {
    expect(
      selectionSources(new Set(['a', 'elsewhere']), records),
      'a selected resource missing from the records must refuse the batch',
    ).toEqual({
      missing: 'elsewhere',
    });
  });
});

describe('the rearranger’s sources', () => {
  it('acts on the source rule by default and on explicit sources when given', () => {
    const opened: (readonly ResourceId[])[] = [];
    const cleanup = $effect.root(() => {
      const collection = createResourceCollection<Value>({
        local: {
          records: () => records,
          access: { searchable: () => [], property: () => undefined },
          columns: {},
        },
        selection: { mode: 'multiple' },
      });
      const disconnect = collection.connect();
      collection.expand('a');
      collection.select('a');
      collection.select('a2');
      const rearranger = createRearranger<Value>({
        rearrange: () => ({ isDestination: () => true, onMove: () => {} }),
        collection,
        entries: () => displayEntries(collection.rows, collection.kind, rootPositions(collection)),
        label: (record) => record.id,
        announce: () => {},
        region: () => undefined,
        itemAt: () => undefined,
        unavailable: () => undefined,
        focus: () => {},
        openMove: (ids) => opened.push(ids),
        messages: () => englishMessages,
        format: () => createFormatters('en'),
      });
      flushSync();
      rearranger.run(MOVE, 'a2');
      rearranger.run(MOVE, 'a2', ['a2']);
      disconnect();
    });
    cleanup();
    expect(opened, 'the default must follow the selection; explicit sources must win').toEqual([
      ['a'],
      ['a2'],
    ]);
  });
});
