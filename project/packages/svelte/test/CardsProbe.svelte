<script lang="ts" module>
  export type CardsProbeKind =
    'card' | 'cards' | 'nomatch' | 'empty' | 'external' | 'untitled' | 'custom';
</script>

<script lang="ts">
  import type {
    CollectionPreferences,
    FilterExpression,
    ResourceRecord,
  } from '@wolfmcnally/hielo-core';
  import { untrack } from 'svelte';

  import Cards from '../src/lib/cards/Cards.svelte';
  import ItemCard from '../src/lib/cards/ItemCard.svelte';
  import { createResourceCollection } from '../src/lib/state/index';
  import type { CollectionRow } from '../src/lib/state/index';
  import { columnData, type TableColumn } from '../src/lib/table/columns';

  interface Item {
    name: string;
    kind: string;
    size: number;
  }

  let { probe }: { probe: CardsProbeKind } = $props();
  // The probe renders once per kind.
  const kind = untrack(() => probe);

  const items: ResourceRecord<Item>[] = ['a', 'b', 'c', 'd', 'e'].map((name, at) => ({
    id: name,
    value: {
      name: kind === 'untitled' ? '' : `${name}.csv`,
      kind: at % 2 ? 'log' : 'csv',
      size: at,
    },
  }));
  const sections: TableColumn<Item>[] = [
    { id: 'name', header: 'Name', value: (v) => v.name },
    { id: 'kind', header: 'Kind', value: (v) => v.kind },
    { id: 'size', header: 'Size', value: (v) => v.size },
    { id: 'owner', header: 'Owner', value: () => 'ops' },
  ];
  const records = kind === 'empty' ? [] : items;
  const filter: FilterExpression = {
    kind: 'compare',
    property: 'kind',
    operator: '=',
    value: 'log',
  };
  const collection = createResourceCollection<Item>({
    local: { records: () => records, ...columnData(sections) },
    selection: { mode: 'multiple' },
    isDisabled: (id) => id === 'b',
    query: {
      initial: {
        page: { kind: 'offset', index: 1, size: 3 },
        ...(kind === 'nomatch' ? { text: 'zzz' } : {}),
        ...(kind === 'external' ? { filter } : {}),
      },
    },
  });
  const preferences: CollectionPreferences = {
    version: 1,
    columns: [
      { id: 'size', visible: true },
      { id: 'kind', visible: true },
      { id: 'owner', visible: false },
    ],
  };
</script>

{#snippet link(row: CollectionRow<Item>)}
  {#if row.record.id !== 'b'}<a href="/objects/{row.record.id}">{row.record.value.name}</a>{/if}
{/snippet}

{#if probe === 'card'}
  <ItemCard
    sections={[
      { id: 'kind', header: 'Kind', content: 'csv' },
      { id: 'size', header: 'Size', content: '2 KB' },
    ]}
    selection={{ type: 'checkbox', checked: true, label: 'Select a.csv', onToggle: () => {} }}
  >
    {#snippet title()}a.csv{/snippet}
    {#snippet actions()}<button type="button">Open</button>{/snippet}
  </ItemCard>
  <ItemCard>{#snippet title()}Plain{/snippet}</ItemCard>
{:else if probe === 'custom'}
  <Cards
    {collection}
    label="Objects"
    sections={[{ ...sections[0]!, cell: link }, sections[2]!]}
    cardLabel={(record) => `Object ${record.id}`}
  />
{:else if probe === 'untitled'}
  <Cards {collection} label="Objects" {sections} cardDisabledReason={() => 'Locked'} />
  <Cards {collection} label="Bare" sections={[]} />
{:else}
  <Cards
    {collection}
    label="Objects"
    {sections}
    preferences={{ initial: preferences }}
    cardDisabledReason={() => 'Locked'}
  />
{/if}
