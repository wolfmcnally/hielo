<script lang="ts">
  import { createResourceCollection } from '@wolfmcnally/hielo/state';

  import { useDemoCopy } from '../../../docs/examples/locale/demo-copy.js';

  import { createSimulatedSource } from './simulated-source';
  import type { RequestLogEntry, SimulatedSettings } from './simulated-source';

  const copy = useDemoCopy('primitives.remote');

  const statuses = $derived({
    idle: copy('idle', 'idle'),
    loading: copy('loadingStatus', 'loading'),
    loaded: copy('loaded', 'loaded'),
    error: copy('error', 'error'),
  });
  const outcomes = $derived({
    pending: copy('pending', 'pending'),
    done: copy('done', 'done'),
    failed: copy('failed', 'failed'),
    cancelled: copy('cancelled', 'cancelled'),
  });

  const settings: SimulatedSettings = $state({ delayMs: 1200, fail: false });
  let requests: RequestLogEntry[] = $state([]);
  let text = $state('');

  const source = createSimulatedSource(settings, (entry) => {
    const others = requests.filter((candidate) => candidate.id !== entry.id);
    requests = [{ ...entry }, ...others].slice(0, 12);
  });
  const collection = createResourceCollection({ source, childPageSize: 3 });
  $effect(() => collection.connect());

  function search(event: Event) {
    text = (event.currentTarget as HTMLInputElement).value;
    collection.setQuery(text.trim() === '' ? {} : { text });
  }
</script>

<section aria-labelledby="remote-title">
  <h2 id="remote-title">{copy('title', 'Remote source: slow and failing')}</h2>
  <p>
    <label>
      {copy('delay', 'Delay (ms)')}
      <input type="number" min="0" step="100" bind:value={settings.delayMs} />
    </label>
    <label>
      <input type="checkbox" bind:checked={settings.fail} />
      {copy('fail', 'Fail every request')}
    </label>
  </p>
  <p>
    <label>{copy('filter', 'Filter')} <input type="search" value={text} oninput={search} /></label>
    <button type="button" class="plain" onclick={() => collection.reload()}>
      {copy('reload', 'Reload')}
    </button>
  </p>
  <p role="status">
    {copy('roots', 'Roots:')}
    {statuses[collection.status]}{collection.stale
      ? copy('stale', ' (showing earlier results)')
      : ''}
    {#if collection.status === 'error'}
      — {String(collection.error)}
      <button type="button" class="plain" onclick={() => collection.retry()}>
        {copy('retry', 'Retry')}
      </button>
    {/if}
  </p>
  <ul>
    {#each collection.rows as row (row.record.id)}
      <li style:padding-left="{row.depth * 1.5}rem" class:stale={row.stale}>
        {#if row.record.value.kind === 'prefix'}
          <button
            type="button"
            class="plain"
            aria-expanded={collection.expanded.has(row.record.id)}
            onclick={() => collection.toggle(row.record.id)}
          >
            {collection.expanded.has(row.record.id) ? '▾' : '▸'}
            {row.record.value.name}/
          </button>
          {#if collection.expanded.has(row.record.id)}
            {#if row.children?.status === 'loading'}
              <span>{copy('loading', 'loading…')}</span>
            {:else if row.children?.status === 'error'}
              <span>{copy('error', 'error')}</span>
              <button type="button" class="plain" onclick={() => collection.retry(row.record.id)}>
                {copy('retry', 'Retry')}
              </button>
            {:else if row.children?.nextCursor !== undefined}
              <button
                type="button"
                class="plain"
                onclick={() => collection.loadMore(row.record.id)}
              >
                {copy('more', 'Load more')}
              </button>
            {/if}
          {/if}
        {:else}
          {row.record.value.name}
        {/if}
      </li>
    {/each}
  </ul>
  <h3>{copy('requests', 'Requests')}</h3>
  <ol reversed>
    {#each requests as request (request.id)}
      <li>#{request.id} {request.what}: {outcomes[request.outcome]}</li>
    {/each}
  </ol>
</section>

<style>
  .stale {
    opacity: 0.5;
  }
</style>
