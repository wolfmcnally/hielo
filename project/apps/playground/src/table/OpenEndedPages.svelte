<!--
  Open-ended page numbers over a remote offset source that never reports a count. Requests can
  be held and released one at a time, and the next one can be made to fail, so every state of
  the confirmed frontier can be reached on purpose. The log lists every request.
-->
<script lang="ts">
  import type { AbortSignalLike, CollectionPage, CollectionQuery } from '@wolfmcnally/hielo-core';
  import { Pagination, ResourceTable, type TableColumn } from '@wolfmcnally/hielo';
  import { createResourceCollection } from '@wolfmcnally/hielo/state';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  import { collectionStatusText, fillCopy, requestOutcomeText } from './collection-copy';

  const t = useDemoCopy('collections');

  type Item = { readonly name: string };
  const columns: TableColumn<Item>[] = $derived([
    { id: 'name', header: t('name', 'Name'), value: (item) => item.name },
  ]);
  interface Request {
    readonly id: number;
    readonly page: number;
    readonly query: string | undefined;
    outcome: 'pending' | 'held' | 'done' | 'failed' | 'cancelled';
  }

  const items = Array.from({ length: 25 }, (_, at) => ({
    id: String(at + 1),
    value: { name: `item ${String(at + 1).padStart(2, '0')}` },
  }));
  let hold = $state(false);
  let failNext = $state(false);
  let secondPager = $state(false);
  let log = $state<Request[]>([]);
  const held: (() => void)[] = [];

  function loadRoots(query: CollectionQuery, signal: AbortSignalLike) {
    const page = query.page?.kind === 'offset' ? query.page : { index: 1, size: items.length };
    log.push({
      id: log.length + 1,
      page: page.index,
      query: query.text,
      outcome: hold ? 'held' : 'pending',
    });
    const request = log.at(-1)!;
    return new Promise<CollectionPage<Item>>((resolve, reject) => {
      signal.addEventListener('abort', () => {
        request.outcome = 'cancelled';
        reject(signal.reason);
      });
      const answer = () => {
        if (request.outcome === 'cancelled') return;
        if (failNext) {
          failNext = false;
          request.outcome = 'failed';
          reject(
            new Error(
              `page ${request.page}${request.query ? ` for "${request.query}"` : ''} failed`,
            ),
          );
          return;
        }
        request.outcome = 'done';
        const text = (query.text ?? '').trim();
        const matching = items.filter((item) => item.value.name.includes(text));
        const start = (page.index - 1) * page.size;
        resolve({ items: matching.slice(start, start + page.size) });
      };
      if (hold) held.push(answer);
      else queueMicrotask(answer);
    });
  }

  const collection = createResourceCollection<Item>({
    source: {
      capabilities: {
        textSearch: true,
        filtering: false,
        sorting: false,
        paging: ['offset'],
        totalCount: false,
        matchingCount: false,
        selectAllMatching: false,
      },
      loadRoots,
    },
    query: { initial: { page: { kind: 'offset', index: 1, size: 5 } } },
  });
  $effect(() => collection.connect());

  const offset = (index: number, size = 5) => ({ kind: 'offset' as const, index, size });
</script>

<h1>{t('open-ended-pages', 'Open-ended pages')}</h1>
<nav aria-label={t('examples', 'Examples')}>
  <a href="#/">{t('home', 'Home')}</a>
  <a href="#/table/composed">{t('composed-objects', 'Composed objects')}</a>
</nav>

<div class="open-toolbar">
  <label><input type="checkbox" bind:checked={hold} /> {t('hold-requests', 'Hold requests')}</label>
  <button type="button" class="plain" onclick={() => held.shift()?.()}>
    {t('release', 'Release')}
  </button>
  <label><input type="checkbox" bind:checked={failNext} /> {t('fail-next', 'Fail next')}</label>
  <label>
    {t('search', 'Search')}
    <input
      type="search"
      value={collection.query.text ?? ''}
      oninput={(event) =>
        collection.setQuery({
          ...collection.query,
          text: event.currentTarget.value,
          page: offset(1),
        })}
    />
  </label>
  <button
    type="button"
    class="plain"
    onclick={() => collection.setQuery({ text: 'item', page: offset(4) })}
  >
    {t('open-page-four', 'Open page 4 of "item"')}
  </button>
  <button type="button" class="plain" onclick={() => collection.retry()}>
    {t('retry', 'Retry')}
  </button>
  <button type="button" class="plain" onclick={() => collection.reload()}>
    {t('reload', 'Reload')}
  </button>
  <label>
    <input type="checkbox" bind:checked={secondPager} />
    {t('second-pager', 'Show second pager')}
  </label>
</div>

<p id="open-status">{t('status', 'Status:')} {collectionStatusText(t, collection.status)}</p>
<ul class="open-list" aria-label={t('items', 'Items')}>
  {#each collection.rows as row (row.record.id)}
    <li>{row.record.value.name}</li>
  {/each}
</ul>
<Pagination {collection} label={t('open-pages', 'Open pages')} openEnd />
<Pagination
  {collection}
  label={t('compact-open-pages', 'Open pages, compact')}
  variant="compact"
  openEnd
/>
{#if secondPager}
  <Pagination {collection} label={t('second-pages', 'Second pages')} openEnd />
{/if}
<ResourceTable {collection} {columns} label={t('items', 'Items')} paginationOpenEnd />

<h2>{t('requests', 'Requests')}</h2>
<ol aria-label={t('requests', 'Requests')}>
  {#each log as request (request.id)}
    <li>
      {request.query
        ? fillCopy(t('page-query-description', 'page {page} for "{query}"'), {
            page: request.page,
            query: request.query,
          })
        : fillCopy(t('page-description', 'page {page}'), { page: request.page })}:
      {requestOutcomeText(t, request.outcome)}
    </li>
  {/each}
</ol>

<style>
  .open-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hielo-space-3);
  }

  .open-list {
    padding-left: var(--hielo-space-5);
  }
</style>
