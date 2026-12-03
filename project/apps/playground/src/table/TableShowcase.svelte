<!--
  The table showcase: weather-station reading files in a ResourceTable, locally or from a simulated remote
  store. The controls beside it change the simulation; the table itself needs no glue beyond
  records or a source, columns, actions and a preferences adapter.
-->
<script lang="ts">
  import { parsePreferences } from '@wolfmcnally/hielo-core';
  import type {
    CollectionPreferences,
    CollectionQuery,
    FilterExpression,
    ResourceId,
    ResourceRecord,
    SelectionState,
  } from '@wolfmcnally/hielo-core';
  import {
    Button,
    Dialog,
    EmptyState,
    Header,
    queryFromPreferences,
    ResourceTable,
    type ResourceTableProps,
    type ActionEvent,
    type FilterOptionRequest,
    type FilterProperty,
    type ResourceAction,
    type TableColumn,
    useHieloLocale,
  } from '@wolfmcnally/hielo';
  import { createResourceCollection, type CollectionRow } from '@wolfmcnally/hielo/state';
  import { untrack } from 'svelte';

  import { createObjectSource } from './object-source';
  import type { ObjectSourceSettings, SuggestionSettings } from './object-source';
  import { READING_STATE_LABELS, formatSize, objectRecords } from './objects';
  import type { StoredObject } from './objects';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  import { fillCopy, readingStateLabel, readingStateOptions } from './collection-copy';

  const t = useDemoCopy('collections');

  const locale = useHieloLocale();

  let { variant }: { variant: 'local' | 'remote' } = $props();
  // The page is keyed by its route, so the variant never changes for one instance.
  const kind = untrack(() => variant);
  const activationDemo =
    kind === 'local' ? new URLSearchParams(location.search).get('row-activation') : null;
  const activationOnly = activationDemo === 'only';
  const hideTextSearch =
    kind === 'local' && new URLSearchParams(location.search).has('hide-search');
  const showWrapLines = kind === 'local' && new URLSearchParams(location.search).has('wrap-lines');
  const emptyStore = kind === 'remote' && new URLSearchParams(location.search).has('empty-store');
  const showStickyColumns =
    kind === 'local' && new URLSearchParams(location.search).has('sticky-columns');
  const showRemoteHeaderCounts =
    kind === 'remote' && new URLSearchParams(location.search).has('header-counts');
  const wideSuggestions =
    kind === 'remote' && new URLSearchParams(location.search).has('wide-suggestions');
  const showCustomResults =
    kind === 'remote' && new URLSearchParams(location.search).has('custom-results');
  const resultAnnouncement: ResourceTableProps<StoredObject>['resultAnnouncement'] =
    showCustomResults
      ? ({ reason, matchingCount, shownCount, page }) =>
          fillCopy(
            t(
              'accepted-results',
              'Accepted {reason}: {matches} matches, {shown} shown, page {page}',
            ),
            {
              reason:
                reason === 'page'
                  ? locale.messages.pagination.label
                  : locale.messages.filtering.filters,
              matches:
                matchingCount === undefined
                  ? t('unknown', 'unknown')
                  : locale.format.number(matchingCount),
              shown: locale.format.number(shownCount),
              page: page === undefined ? t('unknown', 'unknown') : locale.format.number(page),
            },
          )
      : undefined;
  const showStripedRows =
    kind === 'local' && new URLSearchParams(location.search).has('striped-rows');
  let activationCount = $state(0);
  let lastActivated = $state<ResourceId>();
  const rowActivation = {
    label: (record: ResourceRecord<StoredObject>) =>
      fillCopy(t('inspect-object', 'Inspect {name}'), { name: record.value.name }),
    onActivate: (record: ResourceRecord<StoredObject>) => {
      activationCount += 1;
      lastActivated = record.id;
    },
  };

  // Preferences live in the browser: the consumer's side of the preferences API.
  const storageKey = `hielo-playground-table-${kind}`;
  function loadPreferences(): CollectionPreferences | undefined {
    try {
      const saved = localStorage.getItem(storageKey);
      const parsed = saved === null ? undefined : parsePreferences(JSON.parse(saved));
      return parsed?.ok ? parsed.value : undefined;
    } catch {
      return undefined;
    }
  }
  function savePreferences(preferences: CollectionPreferences) {
    latest = preferences;
    try {
      localStorage.setItem(storageKey, JSON.stringify(preferences));
    } catch {
      // Storage may be unavailable; the table keeps working without it.
    }
  }
  const saved = loadPreferences();
  // The preferences as last reported, so a rebuilt remote table starts from them.
  let latest = $state.raw(saved);

  // Saves: optionally held until released or rejected, to show pending and failed edits.
  let holdSaves = $state(false);
  let failActions = $state(false);
  const heldSaves: { resolve: () => void; reject: (error: Error) => void }[] = [];
  let lastSave = $state<string>();
  function save(apply: () => void, column: string, value: string): Promise<void> {
    lastSave = JSON.stringify({ column, value });
    if (value.includes('/')) {
      return Promise.reject(new Error('A name cannot contain "/"'));
    }
    if (!holdSaves) {
      apply();
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      heldSaves.push({
        resolve: () => {
          apply();
          resolve();
        },
        reject,
      });
    });
  }

  let editable = $state(kind === 'remote');
  // Sticky header and columns, grouped headers, and widths wide enough to scroll sideways.
  let sticky = $state(showStickyColumns);
  let insetHeader = $state(false);
  const wide = $derived(sticky ? { width: 220 } : {});
  const inGroup = (group: string) => (sticky ? { group } : {});
  const columnGroups = $derived([
    { id: 'object', header: t('object', 'Object') },
    { id: 'storage', header: t('storage', 'Storage') },
  ]);
  let lastAction = $state<string>();
  let confirmIds = $state<readonly string[]>([]);
  let confirmOpen = $state(false);
  let confirmResult: ((value: void | 'cancelled') => void) | undefined;
  let table = $state<{ focusTarget(): HTMLElement | undefined }>();

  // Local data, with a selection the page owns so a delete can remove deleted ids from it.
  let records = $state(objectRecords());
  let selection = $state.raw<SelectionState>({ selected: new Set() });
  let showPageJump = $state(false);

  // Remote data: a consumer-owned controller over the simulated store.
  const settings: ObjectSourceSettings = $state({
    delayMs: 400,
    fail: false,
    hold: false,
    counts: true,
  });
  let customLoading = $state(false);
  let customRootStatus = $state(false);
  let customRootLayouts = $state(false);
  let paging = $state<'offset' | 'cursor'>('offset');
  // Switching paging rebuilds the controller over the same stored objects.
  function makeRemote(kind: 'offset' | 'cursor', stored = objectRecords()) {
    const source = createObjectSource(stored, kind, settings);
    const collection = createResourceCollection<StoredObject>({
      source,
      selection: { mode: 'multiple' },
      query: { initial: queryFromPreferences(latest, source.capabilities, columns) },
      isDisabled: (id) => source.stored.find((record) => record.id === id)?.value.locked === true,
    });
    return { source, collection };
  }

  // Records are immutable: a change replaces each changed record with a new one.
  function update(ids: ReadonlySet<ResourceId>, change: Partial<StoredObject>) {
    const apply = (r: ResourceRecord<StoredObject>) =>
      ids.has(r.id) ? { ...r, value: { ...r.value, ...change } } : r;
    if (kind === 'local') {
      records = records.map(apply);
    } else if (remote) {
      const stored = remote.source.stored;
      stored.splice(0, stored.length, ...stored.map(apply));
      remote.collection.reload();
    }
  }

  const columns: TableColumn<StoredObject>[] = $derived([
    {
      id: 'name',
      header: t('name', 'Name'),
      value: (v) => v.name,
      rowHeader: true,
      width: 240,
      ...inGroup('object'),
      ...(editable
        ? {
            edit: {
              validate: (value: string) =>
                value.trim() === '' ? t('enter-name', 'Enter a name') : undefined,
              submit: (record: ResourceRecord<StoredObject>, value: string) =>
                save(() => update(new Set([record.id]), { name: value }), 'name', value),
            },
          }
        : {}),
    },
    {
      id: 'type',
      header: t('type', 'Type'),
      value: (v) => v.type,
      cell: activationDemo === null ? undefined : activationDemoLink,
      ...inGroup('object'),
      ...wide,
    },
    {
      id: 'size',
      header: t('size', 'Size'),
      value: (v) => v.size,
      text: (v) => formatSize(v.size, locale.format),
      align: 'end',
      ...inGroup('storage'),
      ...wide,
      ...(editable
        ? {
            edit: {
              input: 'number' as const,
              validate: (value: string) =>
                /^\d+$/.test(value)
                  ? undefined
                  : t('whole-byte-count', 'Enter a whole number of bytes'),
              submit: (record: ResourceRecord<StoredObject>, value: string) =>
                save(() => update(new Set([record.id]), { size: Number(value) }), 'size', value),
            },
          }
        : {}),
    },
    {
      id: 'modified',
      header: t('modified', 'Modified'),
      value: (v) => v.modified,
      ...wide,
    },
    {
      id: 'readingState',
      header: t('reading-state', 'Reading state'),
      value: (v) => v.readingState,
      text: (v) => READING_STATE_LABELS[v.readingState],
      cell: readingStateCell,
      ...inGroup('storage'),
      ...wide,
    },
  ]);

  let remote = $state(
    kind === 'remote' ? makeRemote('offset', emptyStore ? [] : undefined) : undefined,
  );
  const remoteCounts = $derived(remote?.collection.counts);
  const loadedCount = $derived(remote?.collection.loadedRecords().length ?? 0);
  const unknownCount = $derived(t('unknown', 'unknown'));
  const total = $derived(
    remoteCounts?.totalCount === undefined
      ? unknownCount
      : locale.format.number(remoteCounts.totalCount),
  );
  const matches = $derived(
    remoteCounts?.matchingCount === undefined
      ? unknownCount
      : locale.format.number(remoteCounts.matchingCount),
  );

  // Suggested names come from the simulated server, which can fail or hold each request; the
  // log shows each request's text and whether the filter aborted it.
  const suggestionSettings: SuggestionSettings = $state({ failNext: false, hold: false });
  const suggestionLog: { text: string; aborted: boolean }[] = $state([]);
  let pageSuggestions = $state(false);
  let malformedOperand = $state(false);
  let repeatedCursor = $state(false);
  async function loadNames(
    { text, operator, cursor, limit }: FilterOptionRequest,
    signal: AbortSignal,
  ) {
    const description = `${operator === '=' ? '' : `${operator} `}${text}${cursor === undefined ? '' : ` @${cursor}`}`;
    const index = suggestionLog.push({ text: description, aborted: false }) - 1;
    signal.addEventListener('abort', () => {
      suggestionLog[index]!.aborted = true;
    });
    const source = remote?.source;
    const maxResults = wideSuggestions ? source?.stored.length : undefined;
    const names = (await source?.suggestNames(text, suggestionSettings, maxResults)) ?? [];
    const start = cursor === undefined ? 0 : Number(cursor);
    const pageSize = wideSuggestions ? 36 : pageSuggestions ? 2 : limit;
    const end = start + Math.min(limit, pageSize);
    const options = names.slice(start, end);
    if (cursor !== undefined && malformedOperand) {
      malformedOperand = false;
      return { options: [{ value: 42 as unknown as string, label: 'Malformed option' }] };
    }
    if (cursor !== undefined && repeatedCursor) {
      repeatedCursor = false;
      return { options, nextCursor: cursor };
    }
    return { options, ...(end < names.length ? { nextCursor: String(end) } : {}) };
  }

  const filters: FilterProperty[] = $derived([
    {
      property: 'name',
      label: t('name', 'Name'),
      kind: 'text',
      ...(kind === 'remote' ? { loadOptions: loadNames } : {}),
    },
    {
      property: 'type',
      label: t('type', 'Type'),
      kind: 'option',
      options: ['csv', 'json', 'log', 'parquet', 'png'].map((t) => ({ value: t, label: t })),
    },
    { property: 'size', label: t('size-bytes', 'Size in bytes'), kind: 'number' },
    {
      property: 'readingState',
      label: t('reading-state', 'Reading state'),
      kind: 'option',
      options: readingStateOptions(t),
    },
  ]);

  const actions: ResourceAction<StoredObject>[] = $derived([
    { id: 'download', label: t('download', 'Download') },
    {
      id: 'deep-freeze',
      label: t('deep-freeze', 'Deep-freeze'),
      // Only a complete snapshot can show that every selected reading is already deep-frozen.
      isEligible: (event) =>
        event.complete &&
        event.records.length > 0 &&
        event.records.every((r) => r.value.readingState === 'DEEP_FROZEN')
          ? t('already-frozen', 'Already deep-frozen')
          : true,
    },
    { id: 'delete', label: t('delete', 'Delete') },
  ]);

  function wait(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function onAction(event: ActionEvent<StoredObject>): Promise<void | 'cancelled'> {
    lastAction = JSON.stringify({
      action: event.action,
      scope: event.scope,
      ids: event.ids,
      records: event.records.map((r) => r.id),
      complete: event.complete,
      kind: event.kind,
    });
    if (event.action === 'delete') {
      confirmIds = event.ids;
      confirmOpen = true;
      const answer = await new Promise<void | 'cancelled'>((resolve) => (confirmResult = resolve));
      if (answer === 'cancelled') {
        return answer;
      }
      const gone = new Set(event.ids);
      if (kind === 'local') {
        records = records.filter((r) => !gone.has(r.id));
        selection = { selected: new Set([...selection.selected].filter((id) => !gone.has(id))) };
      } else if (remote) {
        for (const id of gone) {
          remote.collection.deselect(id);
        }
        remote.source.stored.splice(
          0,
          remote.source.stored.length,
          ...remote.source.stored.filter((r) => !gone.has(r.id)),
        );
        remote.collection.reload();
      }
      return;
    }
    await wait(600);
    if (failActions) {
      throw new Error('Access denied (simulated)');
    }
    if (event.action === 'deep-freeze') {
      update(new Set(event.ids), { readingState: 'DEEP_FROZEN' });
    }
  }

  function answerConfirm(answer: void | 'cancelled') {
    confirmOpen = false;
    confirmResult?.(answer);
    confirmResult = undefined;
  }

  /** The query with a filter, from the first page. */
  function withFilter(query: CollectionQuery, filter: FilterExpression): CollectionQuery {
    const page = query.page;
    return {
      ...query,
      filter,
      ...(page === undefined
        ? {}
        : {
            page:
              page.kind === 'offset'
                ? { ...page, index: 1 }
                : { kind: 'cursor' as const, size: page.size },
          }),
    };
  }

  // Not a flat list of comparisons, so the filter shows it as one Custom filter token: the
  // objects that are png or csv.
  const customFilter: FilterExpression = {
    kind: 'not',
    operand: {
      kind: 'and',
      operands: [
        { kind: 'compare', property: 'type', operator: '!=', value: 'png' },
        { kind: 'compare', property: 'type', operator: '!=', value: 'csv' },
      ],
    },
  };
</script>

{#snippet readingStateCell(row: CollectionRow<StoredObject>)}
  {readingStateLabel(t, row.record.value.readingState)}
{/snippet}

{#snippet activationDemoLink(row: CollectionRow<StoredObject>)}
  <a href="#/table"><span>{row.record.value.type}</span></a>
{/snippet}

{#if showRemoteHeaderCounts}
  <Header level={1}>
    {t('remote-objects-table', 'Remote objects table')}
    {#snippet counter()}
      {fillCopy(t('remote-header-counts', '(Total: {total}, matches: {matches})'), {
        total,
        matches,
      })}
    {/snippet}
    {#snippet description()}
      {fillCopy(t('remote-header-loaded', 'Loaded records: {count}'), {
        count: locale.format.number(loadedCount),
      })}
    {/snippet}
  </Header>
{:else}
  <h1>
    {variant === 'local'
      ? t('objects-table', 'Objects table')
      : t('remote-objects-table', 'Remote objects table')}
  </h1>
{/if}
<nav aria-label={t('examples', 'Examples')}>
  <a href="#/">{t('home', 'Home')}</a>
  <a href="#/table" aria-current={variant === 'local' ? 'page' : undefined}>
    {t('local-objects', 'Local objects')}
  </a>
  <a href="#/table/remote" aria-current={variant === 'remote' ? 'page' : undefined}>
    {t('remote-objects', 'Remote objects')}
  </a>
  <a href="#/table/custom">{t('custom-objects-table', 'Custom objects table')}</a>
</nav>

<div class="showcase-controls">
  {#if variant === 'local'}
    <label>
      <input type="checkbox" bind:checked={editable} />
      {t('editable-name-size', 'Editable names and sizes')}
    </label>
    <label>
      <input type="checkbox" bind:checked={sticky} />
      {t('sticky-header-columns', 'Sticky header and columns')}
    </label>
    <label>
      <input type="checkbox" bind:checked={insetHeader} />
      {t('inset-header', 'Inset sticky header')}
    </label>
  {:else}
    <label>
      {t('latency', 'Latency (ms)')}
      <input type="number" min="0" step="100" bind:value={settings.delayMs} />
    </label>
    <label>
      <input type="checkbox" bind:checked={customLoading} />
      {t('custom-loading', 'Custom loading layout')}
    </label>
    <label>
      <input type="checkbox" bind:checked={customRootStatus} />
      {t('custom-root-status', 'Custom root status')}
    </label>
    <label>
      <input type="checkbox" bind:checked={customRootLayouts} />
      {t('custom-error-count', 'Custom error and count layouts')}
    </label>
    <label>
      <input type="checkbox" bind:checked={settings.fail} />
      {t('fail-requests', 'Fail requests')}
    </label>
    <label>
      <input type="checkbox" bind:checked={settings.hold} />
      {t('hold-requests', 'Hold requests')}
    </label>
    <button type="button" class="plain" onclick={() => remote?.source.release()}>
      {t('release-requests', 'Release requests')}
    </button>
    <label>
      <input
        type="checkbox"
        checked={settings.counts}
        onchange={(event) => {
          settings.counts = event.currentTarget.checked;
          remote = makeRemote(paging, remote?.source.stored);
        }}
      />
      {t('report-counts', 'Report counts')}
    </label>
    <fieldset>
      <legend>{t('paging', 'Paging')}</legend>
      {#each ['offset', 'cursor'] as const as kind (kind)}
        <label>
          <input
            type="radio"
            name="paging"
            value={kind}
            checked={paging === kind}
            onchange={() => {
              paging = kind;
              remote = makeRemote(kind, remote?.source.stored);
            }}
          />
          {kind === 'offset'
            ? t('numbered-pages', 'Numbered pages')
            : t('cursor-pages', 'Cursor pages')}
        </label>
      {/each}
    </fieldset>
    <button
      type="button"
      class="plain"
      onclick={() => remote?.collection.setQuery(withFilter(remote.collection.query, customFilter))}
    >
      {t('custom-filter', 'Custom filter')}
    </button>
    <label>
      <input type="checkbox" bind:checked={suggestionSettings.failNext} />
      {t('fail-next-suggestion', 'Fail the next suggestion request')}
    </label>
    <label>
      <input type="checkbox" bind:checked={suggestionSettings.hold} />
      {t('hold-suggestions', 'Hold suggestions')}
    </label>
    <button
      type="button"
      class="plain"
      onmousedown={(event) => {
        if (wideSuggestions) event.preventDefault();
      }}
      onclick={() => remote?.source.releaseSuggestion()}
    >
      {t('release-oldest-suggestion', 'Release oldest suggestion')}
    </button>
    <label>
      <input type="checkbox" bind:checked={pageSuggestions} />
      {t('page-suggestions', 'Page suggestions')}
    </label>
    <label>
      <input type="checkbox" bind:checked={malformedOperand} />
      {t('malform-suggestion', 'Malform the next suggestion operand')}
    </label>
    <label>
      <input type="checkbox" bind:checked={repeatedCursor} />
      {t('repeat-suggestion-cursor', 'Repeat the next suggestion cursor')}
    </label>
    <span>
      {t('suggestion-requests', 'Suggestion requests:')}
      <span id="suggestion-log">
        {suggestionLog
          .map((r) =>
            r.aborted
              ? fillCopy(t('suggestion-aborted', '{request} (aborted)'), { request: r.text })
              : r.text,
          )
          .join(', ')}
      </span>
    </span>
  {/if}
  <label><input type="checkbox" bind:checked={holdSaves} /> {t('hold-saves', 'Hold saves')}</label>
  <button
    type="button"
    class="plain"
    onclick={() => heldSaves.splice(0).forEach((s) => s.resolve())}
  >
    {t('release-saves', 'Release saves')}
  </button>
  <button
    type="button"
    class="plain"
    onclick={() =>
      heldSaves
        .splice(0)
        .forEach((s) => s.reject(new Error('The store rejected the name (simulated)')))}
  >
    {t('reject-held-saves', 'Reject held saves')}
  </button>
  <label>
    <input type="checkbox" bind:checked={failActions} />
    {t('fail-actions', 'Fail actions')}
  </label>
</div>

{#if variant === 'local'}
  <ResourceTable
    bind:this={table}
    label={t('objects', 'Objects')}
    {records}
    {columns}
    columnGroups={sticky ? columnGroups : undefined}
    {filters}
    showTextSearch={hideTextSearch ? false : undefined}
    query={hideTextSearch
      ? { initial: { text: 'report', page: { kind: 'offset', index: 1, size: 10 } } }
      : undefined}
    actions={activationOnly ? undefined : actions}
    {onAction}
    rowActivation={activationDemo === null ? undefined : rowActivation}
    {showWrapLines}
    {showStripedRows}
    {showStickyColumns}
    paginationJumpToPage={showPageJump
      ? {
          inputLabel: t('page-number', 'Page number'),
          buttonLabel: t('go-to-page', 'Go to page'),
          invalidMessage: t('invalid-page-number', 'Enter a page number in the available range'),
        }
      : undefined}
    stickyHeader={sticky}
    stickyHeaderOffset={insetHeader ? '1.5rem' : undefined}
    stickyColumns={sticky ? { first: 3, last: 1 } : undefined}
    maxHeight={sticky ? '24rem' : undefined}
    multiSort
    selection={{ mode: activationOnly ? 'none' : 'multiple' }}
    selected={{ value: () => selection }}
    onSelectionChange={(next) => (selection = next)}
    preferences={{ initial: saved }}
    onPreferencesChange={savePreferences}
    rowDisabledReason={(record) =>
      record.value.locked ? t('legal-hold', 'Under legal hold') : undefined}
  />
{:else if remote}
  {#key remote}
    {#snippet initialLoading(label: string)}
      <strong data-testid="custom-loading">
        {label} · {t('object-listing', 'Object listing')}
      </strong>
    {/snippet}
    {#snippet errorLayout({
      state,
      text,
    }: Parameters<NonNullable<ResourceTableProps<StoredObject>['rootError']>>[0])}
      <strong data-testid="custom-root-error">{state} · {text}</strong>
    {/snippet}
    {#snippet emptyLayout()}
      <EmptyState
        heading={t('object-listing', 'Object listing')}
        description={locale.messages.states.noResources}
      />
    {/snippet}
    {#snippet countLayout({
      kind,
      count,
      text,
    }: Parameters<NonNullable<ResourceTableProps<StoredObject>['rootCount']>>[0])}
      <strong data-testid="custom-root-count" data-count={count}>{kind} · {text}</strong>
    {/snippet}
    <ResourceTable
      bind:this={table}
      label={t('remote-objects', 'Remote objects')}
      loading={customLoading ? initialLoading : undefined}
      rootStatusText={customRootStatus
        ? ({ state, text }) =>
            fillCopy(t('object-store-status', 'Object store [{state}]: {text}'), { state, text })
        : undefined}
      empty={customRootLayouts ? emptyLayout : undefined}
      rootError={customRootLayouts ? errorLayout : undefined}
      rootCount={customRootLayouts ? countLayout : undefined}
      collection={remote.collection}
      {resultAnnouncement}
      {columns}
      {filters}
      {actions}
      {onAction}
      maxHeight="24rem"
      preferences={{ initial: latest }}
      onPreferencesChange={savePreferences}
      rowDisabledReason={(record) =>
        record.value.locked ? t('legal-hold', 'Under legal hold') : undefined}
    />
  {/key}
{/if}

{#if activationDemo !== null}
  <p>
    {t('row-activation-result', 'Row activations:')}
    <output data-testid="row-activation-result">{activationCount} · {lastActivated ?? '—'}</output>
  </p>
{/if}

<p>
  {t('last-action', 'Last action:')}
  <code data-testid="last-action">{lastAction ?? t('none', 'none')}</code>
</p>
<p>
  {t('last-save', 'Last save:')}
  <code data-testid="last-save">{lastSave ?? t('none', 'none')}</code>
</p>

{#if variant === 'local'}
  <label>
    <input type="checkbox" bind:checked={showPageJump} />
    {t('show-page-jump', 'Show page jump')}
  </label>
{/if}

<Dialog
  bind:open={confirmOpen}
  header={t('delete-objects', 'Delete objects')}
  size="small"
  returnFocus={() => table?.focusTarget()}
  onDismiss={() => answerConfirm('cancelled')}
>
  <p>
    {confirmIds.length === 1
      ? t('delete-confirm-one', 'Delete 1 object? This cannot be undone.')
      : fillCopy(t('delete-confirm-many', 'Delete {count} objects? This cannot be undone.'), {
          count: confirmIds.length,
        })}
  </p>
  {#snippet footer()}
    <Button onclick={() => answerConfirm('cancelled')}>{t('cancel', 'Cancel')}</Button>
    <Button variant="primary" onclick={() => answerConfirm()}>{t('delete', 'Delete')}</Button>
  {/snippet}
</Dialog>

<style>
  .showcase-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hielo-space-4);
    margin-block: var(--hielo-space-4);
  }
</style>
