<script lang="ts">
  import type {
    GroupActionRevalidationRequest,
    ResourceRecord,
    ResourceSource,
  } from '@wolfmcnally/hielo-core';
  import { ResourceTable, type TableColumn } from '@wolfmcnally/hielo';
  import { createResourceCollection, type RemoteGroupSelection } from '@wolfmcnally/hielo/state';
  import { untrack } from 'svelte';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';
  import {
    createGroupOperationJournal,
    matchesGroupOperationReceipt,
  } from '../../../../fixtures/group-operation-journal';

  import { fillCopy } from './collection-copy';

  const t = useDemoCopy('collections');

  const { variant }: { variant: 'local' | 'remote' | 'virtual' } = $props();
  const virtualized = untrack(() => variant === 'virtual');
  type Row = { name: string };

  const records: ResourceRecord<Row>[] = ['A', 'B', 'D', 'C'].map((id) => ({
    id,
    value: { name: id },
  }));
  const members = ['A', 'B', 'C'];
  const snapshot = 'report-group:F';
  const columns: TableColumn<Row>[] = $derived([
    { id: 'name', header: t('name', 'Name'), value: (row) => row.name },
  ]);
  let partial = $state(false);
  let hold = $state(false);
  let declineExclusion = $state(false);
  let intent = $state.raw<RemoteGroupSelection>();
  let release = $state<(() => void) | undefined>();
  let loadedC = $state(false);
  let recordedAction = $state<string>();
  let heldActionReceipt = $state(false);
  let changeActionMembers = $state(false);
  let releaseActionReceipt = $state<(() => void) | undefined>();
  let showUnconfigured = $state(false);
  const groupKey = 'G';
  const actionKey = 'record-group';
  const actor = 'demo-operator';
  const journal = createGroupOperationJournal({
    actor,
    actionKey,
    groupKey,
    scope: { text: 'F' },
    snapshot,
    excludedIds: [],
    members,
  });
  type LostOperation = {
    operationId: string;
    request: GroupActionRevalidationRequest;
  };
  type LookupMode = 'exact' | 'missing' | 'wrong-targets' | 'unauthorized' | 'unavailable';
  let loseActionReply = $state(false);
  let replaced = $state(false);
  let lostOperation = $state.raw<LostOperation>();
  let lookupMode = $state<LookupMode>('exact');
  let receiptResult = $state<'refused' | 'unavailable' | 'applied' | 'no-effect'>();
  let groupAttempts = $state(0);
  let groupActions = $state(0);
  let groupActionTargets = $state('');
  const remoteGroup = $derived({
    key: groupKey,
    label: t('report-group', 'Report group'),
    previewLimit: 10,
    ...(replaced && lostOperation !== undefined
      ? {}
      : { action: { key: actionKey, label: t('record-targets', 'Record group targets') } }),
  });
  const source: ResourceSource<Row> = {
    capabilities: {
      textSearch: true,
      filtering: false,
      sorting: false,
      paging: ['offset'],
      totalCount: true,
      matchingCount: true,
      selectAllMatching: false,
    },
    async loadRoots(query) {
      const matches = records.filter((record) =>
        query.text === 'F' ? record.id !== 'D' : query.text === 'D' && record.id === 'D',
      );
      const start = query.page?.kind === 'offset' ? (query.page.index - 1) * query.page.size : 0;
      const items = matches.slice(start, start + (query.page?.size ?? 1));
      if (items.some((record) => record.id === 'C')) loadedC = true;
      return {
        items,
        totalCount: records.length,
        matchingCount: matches.length,
      };
    },
    async previewGroupSelection(request) {
      if (request.groupKey !== groupKey || request.scope.text !== 'F') {
        return { status: 'unavailable' };
      }
      if (request.snapshot !== undefined && request.snapshot !== snapshot) {
        return { status: 'expired' };
      }
      const eligible = members.filter((id) => !request.excludedIds.includes(id));
      const ids = eligible.slice(0, Math.min(request.limit, partial ? 1 : eligible.length));
      if (hold) {
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      }
      return { status: 'available', snapshot, ids, exhaustive: ids.length === eligible.length };
    },
    async executeGroupAction(request) {
      const operationId = `operation-${++groupAttempts}`;
      const loseReply = loseActionReply;
      if (loseReply) {
        lostOperation = { operationId, request };
        replaced = false;
        receiptResult = undefined;
      }
      journal.state.currentMembers = changeActionMembers ? ['A', 'B', 'D'] : members;
      journal.state.excludedIds = [...(intent?.excludedIds ?? [])];
      const { source: execution } = journal.connect({ actor, operationId });
      const outcome = await execution.executeGroupAction(request);
      groupActions = journal.state.effects.length;
      groupActionTargets = journal.state.effects.at(-1)?.join(', ') ?? '';
      if (heldActionReceipt) {
        await new Promise<void>((resolve) => {
          releaseActionReceipt = resolve;
        });
      }
      if (loseReply) throw new Error('Simulated lost group action reply');
      return outcome;
    },
  };

  function createRemoteCollection() {
    return createResourceCollection({
      source,
      query: { initial: { text: 'F', page: { kind: 'offset', index: 1, size: 1 } } },
      groupSelection: { value: () => intent },
      onGroupSelectionChange(next) {
        if (!declineExclusion || (next?.excludedIds.length ?? 0) === 0) intent = next;
      },
      selection: { mode: 'multiple' },
    });
  }

  let remoteCollection = $state.raw(createRemoteCollection());
  const canReplace = $derived.by(() => {
    const action = remoteCollection.groupAction;
    return (
      lostOperation !== undefined &&
      !replaced &&
      action?.status === 'result' &&
      action.result.status === 'outcome-unknown'
    );
  });

  function replaceRemoteCollection() {
    intent = undefined;
    remoteCollection = createRemoteCollection();
    replaced = true;
  }

  function lookUpReceipt() {
    if (lostOperation === undefined) return;
    const { operationId, request } = lostOperation;
    const lookup =
      lookupMode === 'unavailable'
        ? undefined
        : journal.connect({
            actor: lookupMode === 'unauthorized' ? 'other-actor' : actor,
            operationId: lookupMode === 'missing' ? 'missing-operation' : operationId,
          }).lookup;
    if (lookup === undefined) {
      receiptResult = 'unavailable';
      return;
    }
    const receipt = lookup(request);
    // Simulate a misrouted response after lookup so the host must check the returned binding.
    const candidate =
      lookupMode === 'wrong-targets' && receipt !== undefined
        ? {
            ...receipt,
            request: { ...receipt.request, confirmedIds: receipt.request.confirmedIds.slice(1) },
          }
        : receipt;
    if (
      candidate === undefined ||
      !matchesGroupOperationReceipt(candidate, { actor, operationId }, request)
    ) {
      receiptResult = 'refused';
      return;
    }
    switch (candidate.outcome.status) {
      case 'applied':
        receiptResult = 'applied';
        break;
      case 'changed':
      case 'expired':
      case 'forbidden':
        receiptResult = 'no-effect';
        lostOperation = undefined;
        remoteCollection.clearGroupSelection();
        break;
      case 'unavailable':
        receiptResult = 'unavailable';
        break;
    }
  }

  const localIds = ['A1', 'B1', 'A0', 'A2', 'A3'];
  const virtualIds = [...localIds, ...Array.from({ length: 40 }, (_, i) => `Extra ${i}`)];
  const localRecords: ResourceRecord<Row>[] = (virtualized ? virtualIds : localIds).map((id) => ({
    id,
    value: { name: id },
  }));
  const localCollection = createResourceCollection({
    local: {
      records: () => localRecords,
      classify: (record) => (record.id === 'B1' ? 'West' : 'B1'),
      access: {
        searchable: (row) => [row.name],
        property: (row, property) => (property === 'name' ? row.name : undefined),
      },
      columns: { name: { value: (row) => row.name } },
    },
    query: {
      initial: { page: { kind: 'offset', index: 1, size: virtualized ? 100 : 4 } },
    },
    selection: { mode: 'multiple' },
    isDisabled: (id) => id === 'A0',
  });
</script>

{#if variant === 'remote'}
  <h1>{t('remote-group-example', 'Remote group example')}</h1>
  <p>
    {t(
      'simulated-group-provider',
      'Simulated group provider. The journal lasts until you leave or reload this example.',
    )}
  </p>
  <label>
    <input type="checkbox" bind:checked={partial} />
    {t('partial-preview', 'Return a partial preview')}
  </label>
  <label>
    <input type="checkbox" bind:checked={hold} />
    {t('hold-next-preview', 'Hold the next preview')}
  </label>
  <label>
    <input type="checkbox" bind:checked={declineExclusion} />
    {t('decline-exclusions', 'Decline group exclusions')}
  </label>
  <button
    type="button"
    disabled={release === undefined}
    onclick={() => {
      release?.();
      release = undefined;
    }}
  >
    {t('release-preview', 'Release held preview')}
  </button>
  <label>
    <input type="checkbox" bind:checked={heldActionReceipt} />
    {t('hold-group-receipt', 'Hold group action receipt')}
  </label>
  <label>
    <input type="checkbox" bind:checked={changeActionMembers} />
    {t('change-group-members', 'Change group action members')}
  </label>
  <button
    type="button"
    disabled={releaseActionReceipt === undefined}
    onclick={() => {
      releaseActionReceipt?.();
      releaseActionReceipt = undefined;
    }}
  >
    {t('release-group-receipt', 'Release group action receipt')}
  </button>
  <label>
    <input type="checkbox" bind:checked={loseActionReply} />
    {t('lose-group-reply', 'Lose group action reply')}
  </label>
  <button type="button" disabled={!canReplace} onclick={replaceRemoteCollection}>
    {t('replace-group-controller', 'Replace table controller')}
  </button>
  <label>
    {t('group-receipt-lookup', 'Receipt lookup mode')}
    <select
      bind:value={lookupMode}
      disabled={!replaced || lostOperation === undefined}
      onchange={() => {
        receiptResult = undefined;
      }}
    >
      <option value="exact">{t('group-receipt-exact', 'Exact authorized request')}</option>
      <option value="missing">{t('group-receipt-missing', 'Missing operation')}</option>
      <option value="wrong-targets">
        {t('group-receipt-wrong-targets', 'Different target IDs')}
      </option>
      <option value="unauthorized">{t('group-receipt-unauthorized', 'Unauthorized actor')}</option>
      <option value="unavailable">{t('group-receipt-unavailable', 'No lookup capability')}</option>
    </select>
  </label>
  <button type="button" disabled={!replaced || lostOperation === undefined} onclick={lookUpReceipt}>
    {t('lookup-group-receipt', 'Look up group action receipt')}
  </button>
  {#if receiptResult === 'refused'}
    <p role="status">
      {t('group-receipt-refused', 'No exact authorized receipt. Group action remains blocked.')}
    </p>
  {:else if receiptResult === 'unavailable'}
    <p role="status">
      {t(
        'group-lookup-unavailable',
        'Receipt lookup is unavailable. Group action remains blocked.',
      )}
    </p>
  {:else if receiptResult === 'applied'}
    <p role="status">
      {t('group-receipt-applied', 'Exact receipt recovered. The group action already applied.')}
    </p>
  {:else if receiptResult === 'no-effect'}
    <p role="status">
      {t(
        'group-receipt-no-effect',
        'Exact receipt recovered. No effect. Preview and confirm again.',
      )}
    </p>
  {/if}
  <span data-testid="group-fixture-group-attempts">
    {fillCopy(t('group-action-attempts', 'Group action attempts: {count}'), {
      count: groupAttempts,
    })}
  </span>
  <output data-testid="group-fixture-group-action">
    {groupActions === 0
      ? t('no-group-action', 'No group action recorded')
      : fillCopy(t('group-recorded', 'Recorded {count} group action: {targets}'), {
          count: groupActions,
          targets: groupActionTargets,
        })}
  </output>
  <span data-testid="group-fixture-c-load-state">
    {loadedC ? t('c-loaded', 'C loaded') : t('c-never-loaded', 'C never loaded')}
  </span>
  <output data-testid="group-fixture-action">
    {recordedAction ?? t('no-action', 'No action recorded')}
  </output>
  {#key remoteCollection}
    <ResourceTable
      label={t('remote-group-objects', 'Remote group objects')}
      collection={remoteCollection}
      {columns}
      {remoteGroup}
      actions={[
        {
          id: 'record-selection',
          label: t('record-selection', 'Record selection'),
          placement: 'bulk',
        },
      ]}
      onAction={({ scope, ids }) => {
        recordedAction = JSON.stringify({ scope, ids });
      }}
    />
  {/key}
  <label>
    <input type="checkbox" bind:checked={showUnconfigured} />
    {t('show-unconfigured', 'Show unconfigured table')}
  </label>
  {#if showUnconfigured}
    <section aria-label={t('unconfigured-group-table', 'Unconfigured group table')}>
      <ResourceTable
        label={t('unconfigured-group-objects', 'Unconfigured group objects')}
        collection={remoteCollection}
        {columns}
      />
    </section>
  {/if}
{:else}
  <h1>{t('local-group-example', 'Local group example')}</h1>
  <ResourceTable
    label={t('local-group-objects', 'Local group objects')}
    collection={localCollection}
    {columns}
    virtualization={virtualized ? { height: '180px', overscan: 0 } : undefined}
    stickyHeader={virtualized}
  />
{/if}
