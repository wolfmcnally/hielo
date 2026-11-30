<!-- A stored-object browser with application controls for filtering by filename or size. -->
<script lang="ts">
  import type { CollectionQuery } from '@wolfmcnally/hielo-core';
  import {
    columnData,
    PropertyFilter,
    useHieloLocale,
    type FilterProperty,
  } from '@wolfmcnally/hielo';
  import { createResourceCollection } from '@wolfmcnally/hielo/state';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';
  import { objectRecords, type StoredObject } from './objects';

  const t = useDemoCopy('collections');
  const locale = useHieloLocale();
  const words = $derived(locale.messages.propertyFilter);
  const records = objectRecords(8);
  const data = columnData<StoredObject>([
    { id: 'name', header: 'Name', value: (object) => object.name },
    { id: 'size', header: 'Size', value: (object) => object.size },
  ]);
  let malformedContinuation = $state(false);
  let decline = $state(false);
  let helpOpen = $state(false);
  let accepted = $state<CollectionQuery>({ page: { kind: 'offset', index: 2, size: 2 } });
  let proposed = $state<CollectionQuery>();

  const loadNames: NonNullable<FilterProperty['loadOptions']> = async (request) => {
    // The playground substitutes a small, deterministic catalog for the remote endpoint.
    await new Promise((resolve) => setTimeout(resolve, 120));
    const matches = records.filter(({ value }) =>
      value.name.toLowerCase().includes(request.text.toLowerCase()),
    );
    const index = Number(request.cursor ?? 0);
    const name = matches[index]?.value.name;
    if (name === undefined) return { options: [] };
    const label = t('authored-file-label', 'File {name}').replace('{name}', () => name);
    const options = [{ value: name, label }];
    if (index !== 0 && malformedContinuation) {
      malformedContinuation = false;
      return { options: [{ value: 42 as unknown as string, label }] };
    }
    return {
      options,
      ...(index + 1 < matches.length ? { nextCursor: String(index + 1) } : {}),
    };
  };
  const filters: FilterProperty[] = $derived([
    { property: 'name', label: t('name', 'Name'), kind: 'text', loadOptions: loadNames },
    { property: 'size', label: t('size-bytes', 'Size in bytes'), kind: 'number' },
  ]);

  const collection = createResourceCollection({
    local: { records: () => records, ...data },
    query: { value: () => accepted },
    onQueryChange(query) {
      proposed = query;
      if (!decline) accepted = query;
    },
  });
  $effect(() => collection.connect());
</script>

<h1>{t('authored-filter-controls', 'Authored filter controls')}</h1>
<p><a href="#/table/composed">{t('composed-objects', 'Composed objects')}</a></p>
<p>
  {t('authored-filter-instruction', 'Type Name or Size in bytes, then choose a comparison.')}
</p>
<label>
  <input type="checkbox" bind:checked={malformedContinuation} />
  {t('authored-malform-continuation', 'Malform the next continuation')}
</label>
<label>
  <input type="checkbox" bind:checked={decline} />
  {t('authored-decline-proposal', 'Decline filter proposals')}
</label>

<PropertyFilter
  {collection}
  properties={filters}
  label={t('filter-objects', 'Filter objects')}
  statusText={({ kind, message }) => {
    if (kind === 'load-more-failed') {
      return t('authored-file-page-failed', 'Could not load more file suggestions');
    }
    if (kind === 'result') {
      return t('authored-object-result', 'Object listing. {result}').replace(
        '{result}',
        () => message,
      );
    }
    return message;
  }}
>
  {#snippet operatorControl({ operators, selected, select })}
    <fieldset>
      <legend>{words.operator}</legend>
      {#each operators as operator (operator)}
        <button type="button" aria-pressed={operator === selected} onclick={() => select(operator)}>
          {words[operator]}
        </button>
      {/each}
    </fieldset>
  {/snippet}
  {#snippet operandControl({ property, options, status, retry, loadMore, submit })}
    {#if property.kind === 'number'}
      <form
        onsubmit={(event) => {
          event.preventDefault();
          const value = String(new FormData(event.currentTarget).get('bytes') ?? '').trim();
          submit(value === '' ? Number.NaN : Number(value));
        }}
      >
        <label>
          {t('size-bytes', 'Size in bytes')}
          <input name="bytes" inputmode="numeric" />
        </label>
        <button type="submit">{words.apply}</button>
      </form>
    {:else}
      <fieldset>
        <legend>{words.values}</legend>
        {#if status !== undefined}
          <p data-testid="operand-status">{status}</p>
        {/if}
        {#each options as option (option.value)}
          <button type="button" onclick={() => submit(option.value)}>{option.label}</button>
        {/each}
        <button type="button" aria-disabled={loadMore === undefined} onclick={() => loadMore?.()}>
          {words.loadMoreValues}
        </button>
        <button type="button" aria-disabled={retry === undefined} onclick={() => retry?.()}>
          {words.retryLoading}
        </button>
      </fieldset>
    {/if}
  {/snippet}
  {#snippet actions({ apply, clear, canApply, canClear })}
    <button type="button" aria-disabled={!canApply} onclick={apply}>
      {t('authored-apply-draft', 'Apply typed filter')}
    </button>
    <button type="button" aria-disabled={!canClear} onclick={clear}>
      {t('authored-clear-filter', 'Clear property filters')}
    </button>
    <button type="button" aria-expanded={helpOpen} onclick={() => (helpOpen = !helpOpen)}>
      {t('authored-filter-help', 'Filter help')}
    </button>
  {/snippet}
</PropertyFilter>

{#if helpOpen}
  <p>{t('authored-filter-help-example', 'For example, enter Size in bytes < 1000.')}</p>
{/if}

<p>
  {t('applied-query', 'Applied query:')}
  <code data-testid="accepted-query">{JSON.stringify(accepted)}</code>
</p>
<p>
  {t('authored-last-proposal', 'Last proposal:')}
  <code data-testid="proposed-query">{JSON.stringify(proposed ?? null)}</code>
</p>
<ul aria-label={t('objects', 'Objects')}>
  {#each collection.rows as row (row.record.id)}
    <li>{row.record.value.name}</li>
  {/each}
</ul>
