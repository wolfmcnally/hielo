<script lang="ts">
  import type { ResourceRecord, ResourceSource } from '@wolfmcnally/hielo-core';
  import { untrack } from 'svelte';

  import HieloLocale from '../src/lib/locale/HieloLocale.svelte';
  import ErrorState from '../src/lib/primitives/ErrorState.svelte';
  import { pseudoMessages } from '../src/lib/locale/messages';
  import ResourceTable from '../src/lib/table/ResourceTable.svelte';
  import type { TableColumn } from '../src/lib/table/columns';
  import type { FilterProperty } from '../src/lib/table/filter-properties';
  import ResourceTree from '../src/lib/tree/ResourceTree.svelte';

  let {
    variant,
    catalogue,
  }: {
    variant:
      'table' | 'matches' | 'loading' | 'none' | 'tree' | 'tree-matches' | 'explicit' | 'nested';
    /** `pseudo` marks Hielo's text and the application's data; `none` renders no provider. */
    catalogue: 'pseudo' | 'english' | 'none';
  } = $props();
  const kind = untrack(() => variant);
  const marked = untrack(() => catalogue === 'pseudo');
  const mark = (text: string) => (marked ? `«${text}»` : text);

  type File = { readonly name: string; readonly size: number; readonly modified: Date };
  const records: ResourceRecord<File>[] = [
    {
      id: 'a',
      value: { name: 'alpha.csv', size: 1234.5, modified: new Date(Date.UTC(2026, 0, 1, 23, 30)) },
    },
    { id: 'b', value: { name: 'beta.csv', size: 1, modified: new Date(Number.NaN) } },
  ];
  const columns: TableColumn<File>[] = [
    {
      id: 'name',
      header: mark('Name'),
      value: (f) => f.name,
      text: (f) => mark(f.name),
      edit: { submit: async () => {} },
    },
    { id: 'size', header: mark('Size'), value: (f) => f.size, align: 'end' },
    { id: 'modified', header: mark('Modified'), value: (f) => f.modified },
  ];
  const filters: FilterProperty[] = [{ property: 'size', label: mark('Size'), kind: 'number' }];
  const never: ResourceSource<File> = {
    capabilities: {
      textSearch: true,
      filtering: true,
      sorting: true,
      paging: ['offset'],
      totalCount: true,
      matchingCount: true,
      selectAllMatching: false,
    },
    loadRoots: () => new Promise(() => {}),
  };
  const access = {
    searchable: (f: File) => [f.name],
    property: (f: File, property: string) => (property === 'size' ? f.size : undefined),
  };
  const query =
    kind === 'matches' || kind === 'tree-matches'
      ? { initial: { text: 'nothing-matches-this' } }
      : undefined;
  const messages = untrack(() => (catalogue === 'pseudo' ? pseudoMessages() : undefined));
</script>

{#snippet views()}
  {#if kind === 'explicit'}
    <ErrorState
      heading="Stopped"
      message={mark('Offline')}
      retryLabel="Try again"
      onRetry={() => {}}
    />
  {:else if kind === 'tree' || kind === 'tree-matches'}
    <ResourceTree
      records={kind === 'tree' ? records : records}
      {access}
      {...query === undefined ? {} : { query }}
      label={mark('Files')}
      itemLabel={(record) => mark(record.value.name)}
      rename={{ submit: async () => {} }}
      selection={{ mode: 'multiple' }}
      actions={[{ id: 'share', label: mark('Share') }]}
      onAction={() => {}}
    />
  {:else if kind === 'loading'}
    <ResourceTable source={never} {columns} {filters} label={mark('Files')} />
  {:else}
    <ResourceTable
      records={kind === 'none' ? [] : records}
      {columns}
      {filters}
      {...query === undefined ? {} : { query }}
      label={mark('Files')}
      selection={{ mode: 'multiple' }}
      actions={[{ id: 'share', label: mark('Share') }]}
      onAction={() => {}}
    />
  {/if}
{/snippet}

{#if kind === 'nested'}
  <!-- A German, pseudo outer provider; the inner one names one entry and no locale. -->
  <HieloLocale locale="de-DE" messages={pseudoMessages()}>
    <HieloLocale messages={{ states: { noMatches: 'Nothing matches' } }}>
      <ResourceTable {records} {columns} label="Files" />
      <ResourceTable {records} {columns} label="Searched" query={{ initial: { text: 'zzz' } }} />
    </HieloLocale>
  </HieloLocale>
{:else if catalogue === 'none'}
  {@render views()}
{:else}
  <HieloLocale locale={marked ? 'de-DE' : 'en-US'} {messages}>
    {@render views()}
  </HieloLocale>
{/if}
