<!--
  ResourceTree actions on the selection: the item menu acts on its own item, the selection menu
  on every selected item. The application owns the selection (controlled), so it can replace or
  clear it, or hold an id that is not loaded, as a remote selection across pages would. A move
  can be held pending, and a second tree sits in a native popover of the page's own.
-->
<script lang="ts">
  import type {
    CollectionQuery,
    Placement,
    ResourceId,
    ResourceRecord,
    ResourceSource,
    SelectionState,
  } from '@wolfmcnally/hielo-core';
  import { ResourceTree, type ActionEvent, type ResourceAction } from '@wolfmcnally/hielo';
  import { createResourceCollection } from '@wolfmcnally/hielo/state';
  import { tick } from 'svelte';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  import { fillCopy } from '../table/collection-copy';

  const t = useDemoCopy('collections');

  type Item = { name: string; folder: boolean };

  let records = $state<ResourceRecord<Item>[]>([
    { id: 'alpha', value: { name: 'Alpha', folder: true } },
    { id: 'alpha-one', parentId: 'alpha', value: { name: 'Alpha one', folder: false } },
    { id: 'alpha-two', parentId: 'alpha', value: { name: 'Alpha two', folder: false } },
    { id: 'beta', value: { name: 'Beta', folder: true } },
    { id: 'gamma', value: { name: 'Gamma', folder: false } },
    { id: 'delta', value: { name: 'Delta', folder: false } },
    { id: 'archive', value: { name: 'Archive', folder: true } },
  ]);
  let selected = $state<SelectionState>({ selected: new Set() });
  let log = $state<(() => string)[]>([]);

  const itemLabel = (record: ResourceRecord<Item>) => record.value.name;
  const nameOf = (id: ResourceId) => records.find((r) => r.id === id)?.value.name ?? id;
  const access = {
    searchable: (item: Item) => [item.name],
    property: (item: Item, key: string) => (key === 'name' ? item.name : undefined),
  };
  const actions: ResourceAction<Item>[] = $derived([
    { id: 'share', label: t('share', 'Share') },
    { id: 'compare', label: t('compare', 'Compare'), placement: 'bulk' },
    { id: 'copy-path', label: t('copy-path', 'Copy path'), placement: 'row' },
  ]);
  function onAction(event: ActionEvent<Item>) {
    const { action, scope, complete } = event;
    const items = event.ids.map(nameOf).join(', ');
    const count = event.records.length;
    log.push(() =>
      fillCopy(t('action-log', '{action} {scope}: {items}; {count} loaded; {completeness}'), {
        action,
        scope,
        items,
        count,
        completeness: complete
          ? t('action-complete', 'complete')
          : t('action-incomplete', 'incomplete'),
      }),
    );
  }
  let holdMoves = $state(false);
  let finishMove = $state<(() => void) | undefined>();
  function onMove(ids: readonly ResourceId[], target: ResourceId | null) {
    recordMove(ids.map(nameOf), target === null ? null : nameOf(target));
    if (holdMoves) {
      return new Promise<void>((resolve) => {
        finishMove = () => {
          finishMove = undefined;
          apply(ids, target);
          resolve();
        };
      });
    }
    apply(ids, target);
    return undefined;
  }
  function apply(ids: readonly ResourceId[], target: ResourceId | null) {
    records = records.map((record) =>
      ids.includes(record.id)
        ? target === null
          ? { id: record.id, value: record.value }
          : { ...record, parentId: target }
        : record,
    );
  }
  function onReorder(id: ResourceId, placement: Placement) {
    const name = nameOf(id);
    const before = placement.before === null ? null : nameOf(placement.before);
    log.push(() =>
      fillCopy(t('reorder-command', 'reorder {name} before {target}'), {
        name,
        target: before ?? t('end-of-list', 'the end'),
      }),
    );
    const moved = records.find((record) => record.id === id)!;
    const rest = records.filter((record) => record.id !== id);
    const at =
      placement.before === null
        ? rest.length
        : rest.findIndex((record) => record.id === placement.before);
    rest.splice(at, 0, moved);
    records = rest;
  }
  const select = (ids: ResourceId[]) => (selected = { selected: new Set(ids) });

  // A remote source that searches names on the server, for a selection kept across a search.
  const stored: ResourceRecord<Item>[] = [
    { id: 'r-alpha', value: { name: 'Alpha', folder: true }, hasChildren: true },
    { id: 'r-alpha-one', parentId: 'r-alpha', value: { name: 'Alpha one', folder: false } },
    { id: 'r-beta', value: { name: 'Beta', folder: false } },
    { id: 'r-archive', value: { name: 'Archive', folder: true }, hasChildren: true },
  ];
  const matching = (members: ResourceRecord<Item>[], query: CollectionQuery) => {
    const text = (query.text ?? '').toLowerCase();
    return Promise.resolve({
      items: members.filter((record) => record.value.name.toLowerCase().includes(text)),
    });
  };
  const source: ResourceSource<Item> = {
    capabilities: {
      textSearch: true,
      filtering: false,
      sorting: false,
      paging: [],
      totalCount: false,
      matchingCount: false,
      selectAllMatching: false,
    },
    loadRoots: (query) =>
      matching(
        stored.filter((record) => record.parentId === undefined),
        query,
      ),
    loadChildren: (parentId, query) =>
      matching(
        stored.filter((record) => record.parentId === parentId),
        query,
      ),
  };
  // The application keeps its selection across a search, as it might across pages.
  let remoteSelected = $state<SelectionState>({ selected: new Set() });
  const remote = createResourceCollection<Item>({
    source,
    selection: { mode: 'multiple' },
    selected: { value: () => remoteSelected },
    onSelectionChange: (next) => (remoteSelected = next),
  });
  async function searchKeepingSelection() {
    const kept = remoteSelected;
    remote.setQuery({ ...remote.query, text: 'e' });
    await tick();
    remoteSelected = kept;
  }
  const remoteName = (id: ResourceId) => stored.find((r) => r.id === id)?.value.name ?? id;

  function recordMove(names: readonly string[], parent: string | null) {
    const items = names.join(', ');
    log.push(() =>
      fillCopy(t('move-command', 'move {items} into {parent}'), {
        items,
        parent: parent ?? t('top-level', 'the top level'),
      }),
    );
  }
</script>

<h1>{t('tree-selection-title', 'ResourceTree selection actions')}</h1>
<section aria-label={t('selection-example', 'Selection example')}>
  <div>
    <button type="button" onclick={() => select(['alpha', 'beta'])}>
      {fillCopy(t('select-pair', 'Select {first} and {second}'), {
        first: 'Alpha',
        second: 'Beta',
      })}
    </button>
    <button type="button" onclick={() => select(['gamma', 'delta'])}>
      {fillCopy(t('select-pair', 'Select {first} and {second}'), {
        first: 'Gamma',
        second: 'Delta',
      })}
    </button>
    <button type="button" onclick={() => select([])}>
      {t('clear-selection', 'Clear selection')}
    </button>
    <button type="button" onclick={() => select([...selected.selected, 'unloaded'])}>
      {t('add-unloaded', 'Add an unloaded item')}
    </button>
    <button
      type="button"
      onclick={() => (records = records.filter((record) => record.id !== 'gamma'))}
    >
      {fillCopy(t('remove-name', 'Remove {name}'), { name: 'Gamma' })}
    </button>
    <label>
      <input type="checkbox" bind:checked={holdMoves} />
      {t('hold-moves', 'Hold moves')}
    </label>
    <button type="button" disabled={finishMove === undefined} onclick={() => finishMove?.()}>
      {t('finish-move', 'Finish the move')}
    </button>
  </div>
  <ResourceTree
    label={t('selection-documents', 'Selection documents')}
    {records}
    {access}
    {itemLabel}
    selection={{ mode: 'multiple' }}
    selected={{ value: () => selected }}
    onSelectionChange={(next) => (selected = next)}
    {actions}
    {onAction}
    rearrange={{
      isDestination: (record) => record.value.folder,
      onMove,
      reorder: { onReorder },
    }}
  />
  <ol aria-label={t('callbacks', 'Callbacks')}>
    {#each log as line, index (index)}
      <li>{line()}</li>
    {/each}
  </ol>
</section>

<section aria-label={t('bulk-example', 'Bulk-only example')}>
  <ResourceTree
    label={t('bulk-documents', 'Bulk-only documents')}
    records={[
      { id: 'one', value: { name: 'One', folder: false } },
      { id: 'two', value: { name: 'Two', folder: false } },
    ]}
    {access}
    {itemLabel}
    selection={{ mode: 'multiple' }}
    actions={[{ id: 'compare', label: t('compare', 'Compare'), placement: 'bulk' }]}
    {onAction}
  />
</section>

<section aria-label={t('popover-example', 'Popover example')}>
  <button type="button" popovertarget="tree-host">
    {t('open-host-popover', 'Open the host popover')}
  </button>
  <div id="tree-host" popover="auto">
    <ResourceTree
      label={t('popover-documents', 'Popover documents')}
      records={[
        { id: 'pine', value: { name: 'Pine', folder: false } },
        { id: 'oak', value: { name: 'Oak', folder: false } },
      ]}
      {access}
      {itemLabel}
      selection={{ mode: 'multiple' }}
      actions={[{ id: 'share', label: t('share', 'Share') }]}
      {onAction}
    />
  </div>
</section>

<section aria-label={t('remote-example', 'Remote example')}>
  <button type="button" onclick={() => void searchKeepingSelection()}>
    {fillCopy(t('search-for', 'Search for {query}'), { query: 'e' })}
  </button>
  <ResourceTree
    label={t('remote-documents', 'Remote documents')}
    collection={remote}
    {itemLabel}
    actions={[{ id: 'share', label: t('share', 'Share') }]}
    {onAction}
    rearrange={{
      isDestination: (record) => record.value.folder,
      onMove: (ids, target) => {
        recordMove(ids.map(remoteName), target === null ? null : remoteName(target));
      },
    }}
  />
</section>
