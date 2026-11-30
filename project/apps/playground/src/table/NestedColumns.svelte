<script lang="ts">
  import {
    parsePreferences,
    type CollectionPreferences,
    type ResourceRecord,
  } from '@wolfmcnally/hielo-core';
  import { ResourceTable, type TableColumn } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  const t = useDemoCopy('collections');

  type Item = {
    name: string;
    owner: string;
    team: string;
    speed: string;
    bytes: number;
    region: string;
    checksum: string;
  };

  const records: readonly ResourceRecord<Item>[] = Array.from({ length: 90 }, (_, index) => ({
    id: `asset-${index + 1}`,
    value: {
      name: `Asset ${index + 1}`,
      owner: 'Ari',
      team: 'Operations',
      speed: '1 Gbps',
      bytes: (index + 1) * 1024,
      region: 'West',
      checksum: 'verified',
    },
  }));

  const columnGroups = $derived([
    { id: 'asset', header: t('asset-details', 'Asset details') },
    { id: 'ownership', parent: 'asset', header: t('ownership', 'Ownership') },
    { id: 'transfer', header: t('transfer', 'Transfer') },
    { id: 'network', parent: 'transfer', header: t('network', 'Network') },
    { id: 'protocols', parent: 'network', header: t('protocols', 'Protocols') },
    { id: 'audit', header: t('audit', 'Audit') },
  ]);
  const columns: readonly TableColumn<Item>[] = $derived([
    {
      id: 'name',
      header: t('name', 'Name'),
      width: 160,
      rowHeader: true,
      group: 'asset',
      value: (item) => item.name,
    },
    {
      id: 'owner',
      header: t('owner', 'Owner'),
      width: 160,
      group: 'ownership',
      value: (item) => item.owner,
    },
    {
      id: 'team',
      header: t('team', 'Team'),
      width: 160,
      group: 'ownership',
      value: (item) => item.team,
    },
    {
      id: 'speed',
      header: t('speed', 'Speed'),
      width: 160,
      group: 'protocols',
      value: (item) => item.speed,
    },
    {
      id: 'bytes',
      header: t('bytes', 'Bytes'),
      width: 160,
      group: 'transfer',
      value: (item) => item.bytes,
    },
    { id: 'region', header: t('region', 'Region'), width: 160, value: (item) => item.region },
    {
      id: 'checksum',
      header: t('checksum', 'Checksum'),
      width: 160,
      group: 'audit',
      value: (item) => item.checksum,
    },
  ]);

  const key = 'hielo-playground-nested-columns';
  function loadPreferences(): CollectionPreferences | undefined {
    try {
      const saved = localStorage.getItem(key);
      const parsed = saved === null ? undefined : parsePreferences(JSON.parse(saved));
      return parsed?.ok ? parsed.value : undefined;
    } catch {
      return undefined;
    }
  }
  function savePreferences(preferences: CollectionPreferences) {
    try {
      localStorage.setItem(key, JSON.stringify(preferences));
    } catch {
      // Preferences still apply for this table instance when storage is unavailable.
    }
  }
</script>

<div class="example">
  <ResourceTable
    label={t('nested-assets', 'Nested column assets')}
    {records}
    {columns}
    {columnGroups}
    query={{ initial: {} }}
    preferences={{ initial: loadPreferences() }}
    onPreferencesChange={savePreferences}
    stickyHeader
    stickyColumns={{ first: 2, last: 1 }}
    selection={{ mode: 'multiple' }}
    actions={[{ id: 'inspect', label: t('inspect', 'Inspect'), placement: 'row' }]}
    onAction={() => {}}
    virtualization={{ height: '16rem', overscan: 2 }}
  />
</div>

<style>
  .example {
    max-inline-size: 42rem;
  }
</style>
