<script lang="ts">
  import type { ResourceId, ResourceRecord } from '@wolfmcnally/hielo-core';
  import { ResourceTree } from '@wolfmcnally/hielo';
  import type { CollectionRow } from '@wolfmcnally/hielo/state';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  import { fillCopy } from '../table/collection-copy';

  const t = useDemoCopy('collections');

  type Item = { name: string; detail?: { status: string; revision: string } };

  const options = new URLSearchParams(location.search);
  const branchConnectors = options.has('connectors');
  const virtualized = options.has('virtual');
  const recycle = options.has('recycle');
  const richRows = options.has('rich');
  const showOpen = options.has('touch');

  const records: ResourceRecord<Item>[] = [
    { id: 'folder', value: { name: 'Folder' } },
    {
      id: 'guide',
      parentId: 'folder',
      value: { name: 'Guide', detail: { status: 'Queued', revision: 'Revision 3' } },
    },
    ...(branchConnectors
      ? [{ id: 'appendix', parentId: 'guide', value: { name: 'Appendix' } }]
      : []),
    { id: 'notes', parentId: 'folder', value: { name: 'Notes' } },
    ...Array.from({ length: 60 }, (_, index) => ({
      id: `item-${index}`,
      value: { name: `Item ${index}` },
    })),
    { id: 'zulu', value: { name: 'Zulu' } },
  ];
  let marked = $state('none');
  let activated = $state('none');
  let itemControlsPaused = $state(false);
  let expanded = $state<ReadonlySet<ResourceId>>(new Set());
  function setExpansion(next: ReadonlySet<ResourceId>) {
    expanded = next;
  }
  function collapseFolder() {
    setExpansion(new Set([...expanded].filter((id) => id !== 'folder')));
  }
  const itemLabel = (record: ResourceRecord<Item>) => record.value.name;
  function openItem(record: ResourceRecord<Item>) {
    activated = itemLabel(record);
  }
</script>

{#snippet plusMinus(expanded: boolean)}
  <span>{expanded ? '−' : '+'}</span>
{/snippet}

{#snippet rowIcon(row: CollectionRow<Item>)}
  <span aria-hidden="true">{row.depth === 0 ? '▸' : '▤'}</span>
{/snippet}

{#snippet rowDetail(row: CollectionRow<Item>)}
  {#if row.record.value.detail}
    <span class="row-details">
      <strong>{row.record.value.detail.status}</strong>
      <span>{row.record.value.detail.revision}</span>
    </span>
  {/if}
{/snippet}

<h1>{t('tree-inline-title', 'ResourceTree inline controls')}</h1>
<button type="button">{t('before-tree', 'Before the tree')}</button>
<ResourceTree
  label={t('inline-documents', 'Inline documents')}
  {records}
  {itemLabel}
  {branchConnectors}
  icon={richRows ? rowIcon : undefined}
  detail={richRows ? rowDetail : undefined}
  disclosureGlyph={branchConnectors ? plusMinus : undefined}
  access={{
    searchable: (item) => [item.name],
    property: (item, key) => (key === 'name' ? item.name : undefined),
  }}
  selection={{ mode: 'multiple' }}
  expanded={recycle ? { value: () => expanded } : undefined}
  onExpansionChange={recycle ? setExpansion : undefined}
  itemDisabledReason={(record) => (record.id === 'notes' ? t('locked', 'Locked') : undefined)}
  onActivate={openItem}
  rename={{ submit: async () => {} }}
  virtualization={virtualized ? { height: '180px', overscan: 0 } : undefined}
>
  {#snippet controls(row)}
    {@const name = itemLabel(row.record)}
    {@const pauseOnMark = row.record.id === 'item-0'}
    {@const paused = pauseOnMark && itemControlsPaused}
    <button
      type="button"
      class:paused
      disabled={name === 'Zulu' && marked === 'Zulu'}
      onclick={() => {
        marked = name;
        if (pauseOnMark) itemControlsPaused = true;
      }}
    >
      {fillCopy(t('mark-name', 'Mark {name}'), { name })}
    </button>
    {#if showOpen}
      <button type="button" onclick={() => openItem(row.record)}>{t('open', 'Open')}</button>
    {:else}
      <input class:paused aria-label={fillCopy(t('note-for-name', 'Note for {name}'), { name })} />
    {/if}
    {#if recycle && row.record.id === 'guide'}
      <button type="button" onclick={collapseFolder}>
        {fillCopy(t('collapse-name', 'Collapse {name}'), { name: 'Folder' })}
      </button>
    {/if}
  {/snippet}
</ResourceTree>
{#if recycle}
  <button type="button" onclick={() => setExpansion(new Set())}>
    {t('collapse-all', 'Collapse all')}
  </button>
{:else}
  <button type="button">{t('after-tree', 'After the tree')}</button>
{/if}
<button
  type="button"
  aria-pressed={itemControlsPaused}
  onclick={() => (itemControlsPaused = !itemControlsPaused)}
>
  {t('pause-item-controls', 'Pause controls for Item 0')}
</button>
<output data-testid="marked">{marked}</output>
<output data-testid="activated">{activated}</output>

<style>
  .row-details {
    display: grid;
    justify-items: start;
    padding-block: var(--hielo-space-3);
    color: var(--hielo-color-text-secondary);
    font-size: var(--hielo-font-size-1);
    line-height: 1.4;
  }

  .row-details strong {
    padding-inline: var(--hielo-space-1);
    border: 1px solid currentColor;
    border-radius: var(--hielo-radius-1);
  }

  .paused {
    display: none;
  }
</style>
