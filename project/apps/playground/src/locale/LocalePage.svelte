<!--
  Every Hielo surface on one page, for the settings bar's catalogue and locale: a remote table
  with search, property filters, selection, actions, an editable cell, preferences and pages; a
  remote tree with rename, rearranging, actions and a subtree that fails once; and the empty and
  unsupported states. With `marked`, every string the application supplies is wrapped «…», so
  anything Hielo renders unwrapped is visible: the substitute-catalogue check reads this page.
-->
<script lang="ts">
  import {
    UnsupportedQueryError,
    type AbortSignalLike,
    type CollectionQuery,
    type CollectionPage,
    type ResourceRecord,
    type ResourceSource,
  } from '@wolfmcnally/hielo-core';
  import {
    Pagination,
    ResourceTable,
    ResourceTree,
    SpaceBetween,
    TextFilter,
    useHieloLocale,
    type FilterProperty,
    type Rearrange,
    type ResourceAction,
    type TableColumn,
    type TreeRename,
  } from '@wolfmcnally/hielo';
  import { createResourceCollection } from '@wolfmcnally/hielo/state';

  import { createObjectSource } from '../table/object-source';
  import {
    READING_STATE_LABELS,
    formatSize,
    objectRecords,
    type StoredObject,
  } from '../table/objects';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  import { readingStateLabel } from '../table/collection-copy';

  const t = useDemoCopy('collections');

  let { marked }: { marked: boolean } = $props();

  const locale = useHieloLocale();
  const mark = (text: string) => (marked ? `«${text}»` : text);
  const fixtureText = (key: string, english: string) => (marked ? mark(english) : t(key, english));

  // One switchboard for every simulated request on the page. The page address can start it
  // held (?hold), failing (?fail) or without counts (?nocounts), so the first load shows it.
  const preset = new URLSearchParams(location.search);
  const settings = $state({
    delayMs: 150,
    fail: preset.has('fail'),
    hold: preset.has('hold'),
    counts: !preset.has('nocounts'),
  });
  let saveHeld = $state(false);
  const heldSaves: (() => void)[] = [];
  function releaseAll() {
    objects.release();
    for (const resume of heldTree.splice(0)) {
      resume();
    }
    for (const resume of heldSaves.splice(0)) {
      resume();
    }
  }

  // The table, over a store whose failures read as the application's own (marked) words.
  const objects = createObjectSource(objectRecords(), 'offset', settings);
  const objectSource: ResourceSource<StoredObject> = {
    ...objects,
    loadRoots: (query, signal) =>
      objects.loadRoots(query, signal).catch((error: unknown) => {
        throw !signal.aborted && error instanceof Error ? new Error(mark(error.message)) : error;
      }),
  };
  const columns: TableColumn<StoredObject>[] = $derived([
    {
      id: 'name',
      header: fixtureText('name', 'Name'),
      value: (v) => v.name,
      text: (v) => mark(v.name),
      rowHeader: true,
      edit: {
        validate: (value: string) =>
          value.trim() === 'bad' ? fixtureText('not-that-name', 'Not that name') : undefined,
        submit: (record: ResourceRecord<StoredObject>, value: string) =>
          new Promise<void>((resolve, reject) => {
            const finish = () =>
              value.trim() === 'reject'
                ? reject(new Error(mark('The store refused the name')))
                : resolve();
            if (saveHeld) {
              heldSaves.push(finish);
            } else {
              setTimeout(finish, settings.delayMs);
            }
            void record;
          }),
      },
    },
    {
      id: 'type',
      header: fixtureText('type', 'Type'),
      value: (v) => v.type,
      text: (v) => mark(v.type),
    },
    {
      id: 'size',
      header: fixtureText('size', 'Size'),
      value: (v) => v.size,
      text: (v) => mark(formatSize(v.size, locale.format)),
      align: 'end',
    },
    {
      id: 'modified',
      header: fixtureText('modified', 'Modified'),
      value: (v) => v.modified,
      cell: modifiedCell,
    },
    {
      id: 'readingState',
      header: fixtureText('reading-state', 'Reading state'),
      value: (v) => v.readingState,
      text: (v) =>
        marked ? mark(READING_STATE_LABELS[v.readingState]) : readingStateLabel(t, v.readingState),
    },
  ]);
  const filters: FilterProperty[] = $derived([
    {
      property: 'type',
      label: fixtureText('type', 'Type'),
      kind: 'option',
      options: ['csv', 'json', 'log', 'parquet', 'png'].map((t) => ({ value: t, label: mark(t) })),
    },
    { property: 'size', label: fixtureText('size', 'Size'), kind: 'number' },
    {
      property: 'name',
      label: fixtureText('name', 'Name'),
      kind: 'text',
      loadOptions: async ({ text, limit }) => {
        const names = await objects.suggestNames(text, suggestions);
        return {
          options: names.slice(0, limit).map((name) => ({ ...name, label: mark(name.label) })),
        };
      },
    },
  ]);
  const suggestions = $state({ failNext: false, hold: false });
  const actions: ResourceAction<StoredObject>[] = $derived([
    { id: 'archive', label: fixtureText('archive', 'Archive') },
    {
      id: 'restore',
      label: fixtureText('restore', 'Restore'),
      placement: 'row',
      isEligible: () => fixtureText('nothing-to-restore', 'Nothing to restore'),
    },
    { id: 'break', label: fixtureText('break-action', 'Break'), placement: 'bulk' },
  ]);
  function onTableAction(event: { action: string }) {
    if (event.action === 'break') {
      return Promise.reject(new Error(mark('The action broke')));
    }
    return new Promise<void>((resolve) => setTimeout(resolve, settings.delayMs));
  }

  // The tree: three folders; "beta" fails its first listing, then lists on retry.
  interface Node {
    readonly name: string;
  }
  let treeNodes = $state<ResourceRecord<Node>[]>([
    { id: 'alpha/', value: { name: 'alpha' }, hasChildren: true },
    { id: 'alpha/one.txt', value: { name: 'one.txt' }, parentId: 'alpha/' },
    { id: 'alpha/two.txt', value: { name: 'two.txt' }, parentId: 'alpha/' },
    { id: 'alpha/locked.txt', value: { name: 'locked.txt' }, parentId: 'alpha/' },
    { id: 'beta/', value: { name: 'beta' }, hasChildren: true },
    { id: 'beta/three.txt', value: { name: 'three.txt' }, parentId: 'beta/' },
    { id: 'gamma/', value: { name: 'gamma' }, hasChildren: true },
  ]);
  const heldTree: (() => void)[] = [];
  let betaFailed = false;
  function respond<T>(signal: AbortSignalLike, answer: () => T, failing: boolean): Promise<T> {
    return new Promise((resolve, reject) => {
      const go = () =>
        setTimeout(() => {
          if (signal.aborted) {
            reject(signal.reason);
          } else if (failing) {
            reject(new Error(mark('The folder service is unavailable')));
          } else {
            resolve(answer());
          }
        }, settings.delayMs);
      if (settings.hold) {
        heldTree.push(go);
      } else {
        go();
      }
    });
  }
  // One page of a listing, counted unless the server is told not to count.
  function page(items: ResourceRecord<Node>[], query?: CollectionQuery): CollectionPage<Node> {
    const asked = query?.page;
    const shown =
      asked?.kind === 'offset'
        ? items.slice((asked.index - 1) * asked.size, asked.index * asked.size)
        : items;
    return {
      items: shown,
      ...(settings.counts ? { totalCount: items.length, matchingCount: items.length } : {}),
    };
  }
  const matches = (record: ResourceRecord<Node>, text: string | undefined) =>
    (text ?? '') === '' || record.value.name.includes(text ?? '');
  const treeSource: ResourceSource<Node> = {
    capabilities: {
      textSearch: true,
      filtering: false,
      sorting: false,
      paging: ['offset'],
      totalCount: settings.counts,
      matchingCount: settings.counts,
      selectAllMatching: false,
    },
    loadRoots: (query, signal) =>
      respond(
        signal,
        () =>
          page(
            treeNodes.filter(
              (record) =>
                record.parentId === undefined &&
                (matches(record, query.text) ||
                  treeNodes.some((c) => c.parentId === record.id && matches(c, query.text))),
            ),
            query,
          ),
        settings.fail,
      ),
    loadChildren: (parentId, query, signal) => {
      const failing = settings.fail || (parentId === 'beta/' && !betaFailed);
      if (parentId === 'beta/') {
        betaFailed = true;
      }
      return respond(
        signal,
        () => page(treeNodes.filter((r) => r.parentId === parentId && matches(r, query.text))),
        failing,
      );
    },
  };
  // Three roots a page: without counts, a full page offers a next one, which can be empty.
  const tree = createResourceCollection<Node>({
    source: treeSource,
    selection: { mode: 'multiple' },
    isDisabled: (id) => id === 'alpha/locked.txt',
    query: { initial: { page: { kind: 'offset', index: 1, size: 3 } } },
  });
  $effect(() => tree.connect());
  const treeRename: TreeRename<Node> = {
    validate: (value) =>
      value === 'bad' ? fixtureText('not-that-name', 'Not that name') : undefined,
    submit: (record, value) =>
      new Promise((resolve) =>
        setTimeout(() => {
          treeNodes = treeNodes.map((r) =>
            r.id === record.id ? { ...r, value: { name: value } } : r,
          );
          resolve();
        }, settings.delayMs),
      ),
  };
  const treeRearrange: Rearrange<Node> = {
    isDestination: (record) => record.hasChildren === true,
    canMove: (_ids, target) =>
      target === 'gamma/' ? fixtureText('gamma-readonly', 'Gamma is read-only') : true,
    onMove: (ids, target) =>
      new Promise<void>((resolve) => {
        const finish = () => {
          treeNodes = treeNodes.map((r) =>
            ids.includes(r.id)
              ? target === null
                ? { id: r.id, value: r.value, ...(r.hasChildren ? { hasChildren: true } : {}) }
                : { ...r, parentId: target }
              : r,
          );
          tree.reload();
          resolve();
        };
        if (saveHeld) {
          heldSaves.push(finish);
        } else {
          setTimeout(finish, settings.delayMs);
        }
      }),
  };
  const treeActions: ResourceAction<Node>[] = $derived([
    { id: 'share', label: fixtureText('share', 'Share') },
  ]);

  // A provider that finds out only when asked that it cannot search text: it refuses with
  // Hielo's own error, which the table shows in the catalogue's words, without a Retry that
  // could only fail again.
  const unsearchable = createResourceCollection<{ name: string }>({
    source: {
      capabilities: { ...treeSource.capabilities, paging: [] },
      loadRoots: (query) =>
        (query.text ?? '') === ''
          ? Promise.resolve({ items: [{ id: 'one', value: { name: 'one' } }], totalCount: 1 })
          : Promise.reject(new UnsupportedQueryError('text', 'this index cannot search')),
    },
  });
  $effect(() => unsearchable.connect());
  const nameColumns: TableColumn<{ name: string }>[] = $derived([
    {
      id: 'name',
      header: fixtureText('name', 'Name'),
      value: (v) => v.name,
      text: (v) => mark(v.name),
    },
  ]);
  const nodeLabel = (record: ResourceRecord<Node>) => mark(record.value.name);
</script>

{#snippet modifiedCell(row: { record: ResourceRecord<StoredObject> })}
  <span data-intl="date">{locale.format.date(row.record.value.modified)}</span>
{/snippet}

<h1>{t('strings-locale', 'Strings and locale')}</h1>
<nav aria-label={t('examples', 'Examples')}><a href="#/">{t('home', 'Home')}</a></nav>

<SpaceBetween
  direction="horizontal"
  align="center"
  class="row"
  role="group"
  aria-label={t('simulated-server', 'Simulated server')}
>
  <label>
    <input type="checkbox" bind:checked={settings.hold} />
    {t('hold-requests', 'Hold requests')}
  </label>
  <label>
    <input type="checkbox" bind:checked={settings.fail} />
    {t('fail-requests', 'Fail requests')}
  </label>
  <label>
    <input type="checkbox" bind:checked={saveHeld} />
    {t('hold-saves-moves', 'Hold saves and moves')}
  </label>
  <label>
    <input type="checkbox" bind:checked={suggestions.failNext} />
    {t('fail-next-suggestion', 'Fail the next suggestion request')}
  </label>
  <button type="button" class="plain" onclick={releaseAll}>
    {t('release-held-requests', 'Release held requests')}
  </button>
</SpaceBetween>

<section aria-labelledby="locale-table" data-hielo-region="">
  <h2 id="locale-table">{t('objects', 'Objects')}</h2>
  <ResourceTable
    source={objectSource}
    {columns}
    {filters}
    {actions}
    label={fixtureText('objects', 'Objects')}
    rowLabel={(record) => mark(record.value.name)}
    selection={{ mode: 'multiple' }}
    query={{ initial: { page: { kind: 'offset', index: 1, size: 5 } } }}
    onAction={onTableAction}
  />
</section>

<section aria-labelledby="locale-tree" data-hielo-region="">
  <h2 id="locale-tree">{t('folders', 'Folders')}</h2>
  <TextFilter collection={tree} debounceMs={0} />
  <ResourceTree
    collection={tree}
    label={fixtureText('folders', 'Folders')}
    itemLabel={nodeLabel}
    rename={treeRename}
    rearrange={treeRearrange}
    actions={treeActions}
    itemDisabledReason={(record) =>
      record.id === 'alpha/locked.txt'
        ? fixtureText('retention-lock', 'Locked by retention')
        : undefined}
    onAction={() => new Promise<void>((resolve) => setTimeout(resolve, settings.delayMs))}
  />
  <Pagination collection={tree} />
</section>

<section aria-labelledby="locale-empty" data-hielo-region="">
  <h2 id="locale-empty">{t('empty-unsupported', 'Empty and unsupported')}</h2>
  <ResourceTable records={[]} columns={nameColumns} label={fixtureText('nothing', 'Nothing')} />
  <ResourceTree
    records={[]}
    access={{ searchable: () => [], property: () => undefined }}
    label={fixtureText('no-folders', 'No folders')}
    itemLabel={(record) => mark(String(record.id))}
  />
  <ResourceTable
    collection={unsearchable}
    columns={nameColumns}
    label={fixtureText('unsearchable', 'Unsearchable')}
  />
</section>
