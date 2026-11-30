<script lang="ts">
  import type { ResourceGroupItem, ResourceSource } from '@wolfmcnally/hielo-core';
  import { ResourceTable, type ResourceTableProps, type TableColumn } from '@wolfmcnally/hielo';
  import { createResourceCollection } from '@wolfmcnally/hielo/state';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  const t = useDemoCopy('collections');

  type Row = { name: string };

  const columns: TableColumn<Row>[] = $derived([
    { id: 'name', header: t('name', 'Name'), value: (row) => row.name },
  ]);
  const resource = (name: string): ResourceGroupItem<Row> => ({
    kind: 'resource',
    record: { id: name, value: { name } },
  });
  const params = new URLSearchParams(location.search);
  const offset = params.has('group-offset');
  const emptyReports = params.has('empty-reports');
  const reports = { key: 'reports', label: 'Reports' };
  const archive = { key: 'archive', label: 'Archive', hasChildren: false };
  let customStatus = $state(false);
  let reportsRequests = $state(0);
  let hold = $state(false);
  let expire = $state(false);
  let fail = $state(false);
  let release = $state<(() => void) | undefined>();
  let heldAborted = $state(false);
  const source: ResourceSource<Row> = {
    capabilities: {
      textSearch: false,
      filtering: false,
      sorting: false,
      paging: ['cursor', 'offset'],
      totalCount: false,
      matchingCount: false,
      selectAllMatching: false,
    },
    async loadRoots() {
      throw new Error('This fixture only serves grouped listings');
    },
    grouped: {
      async loadGroupPage(query) {
        if (query.page?.kind === 'offset') {
          const groups = [
            archive,
            { key: 'current', label: 'Current', hasChildren: false },
            reports,
          ];
          const start = (query.page.index - 1) * query.page.size;
          return { groups: groups.slice(start, start + query.page.size), snapshot: 'reports-list' };
        }
        if (query.page?.kind === 'cursor' && query.page.cursor === 'next-group') {
          return {
            groups: [archive],
            snapshot: 'archive-list',
            matchingGroupCount: 2,
          };
        }
        return {
          groups: [reports],
          nextCursor: 'next-group',
          snapshot: 'reports-list',
          matchingGroupCount: 2,
        };
      },
      async loadGroupChildren(request, signal) {
        if (expire || request.snapshot !== 'reports-list') return { status: 'expired' };
        if (request.groupKey === 'quarterly') {
          return { status: 'available', items: [resource('Quarterly report')] };
        }
        if (request.groupKey !== 'reports') return { status: 'available', items: [] };
        reportsRequests++;
        if (hold) {
          const aborted = () => (heldAborted = true);
          signal.addEventListener('abort', aborted);
          await new Promise<void>((resolve) => (release = resolve));
          signal.removeEventListener('abort', aborted);
          if (request.cursor === undefined) {
            return { status: 'available', items: [resource('Retired report')] };
          }
        }
        if (fail) throw new Error('Reports are unavailable (simulated)');
        if (emptyReports) return { status: 'available', items: [] };
        if (request.cursor === 'more-reports') {
          return { status: 'available', items: [resource('Annual report')] };
        }
        return {
          status: 'available',
          items: [{ kind: 'group', group: { key: 'quarterly', label: 'Quarterly' } }],
          nextCursor: 'more-reports',
        };
      },
    },
  };

  const collection = createResourceCollection({
    source,
    grouped: true,
    query: {
      initial: {
        page: offset ? { kind: 'offset', index: 1, size: 2 } : { kind: 'cursor', size: 1 },
      },
    },
  });
</script>

<h1>{t('grouped-listing', 'Grouped resource listing')}</h1>
<label>
  <input type="checkbox" bind:checked={customStatus} />
  {t('custom-branch', 'Custom branch status')}
</label>
<label>
  <input type="checkbox" bind:checked={hold} />
  {t('hold-reports', 'Hold the Reports request')}
</label>
<label>
  <input type="checkbox" bind:checked={fail} />
  {t('fail-requests', 'Fail requests')}
</label>
<label>
  <input type="checkbox" bind:checked={expire} />
  {t('expire-listing', 'Expire the listing')}
</label>
<button
  type="button"
  disabled={release === undefined}
  onclick={() => {
    release?.();
    release = undefined;
  }}
>
  {t('release-reports', 'Release held Reports request')}
</button>
<span data-testid="held-report-abort">
  {heldAborted ? t('aborted', 'Aborted') : t('not-aborted', 'Not aborted')}
</span>
<span data-testid="reports-requests">{reportsRequests}</span>
{#snippet status({
  scope,
  state,
  text,
}: Parameters<NonNullable<ResourceTableProps<Row>['branchStatus']>>[0])}
  <strong data-state={state} data-branch={scope.kind === 'group' ? scope.key : scope.parent.id}>
    {text}
  </strong>
{/snippet}
<ResourceTable
  label={t('grouped-listing', 'Grouped resource listing')}
  {collection}
  {columns}
  paginationOpenEnd={offset}
  branchStatus={customStatus ? status : undefined}
/>
