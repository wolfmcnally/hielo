<!--
  A table, a tree and cards over one shared controller, each given the same reason function.
  `controller` says whether the controller's own `isDisabled` disables the reasoned record.
-->
<script lang="ts">
  import type { ResourceRecord } from '@wolfmcnally/hielo-core';
  import { untrack } from 'svelte';

  import Cards from '../src/lib/cards/Cards.svelte';
  import { createResourceCollection } from '../src/lib/state/index';
  import { columnData, type TableColumn } from '../src/lib/table/columns';
  import ResourceTable from '../src/lib/table/ResourceTable.svelte';
  import ResourceTree from '../src/lib/tree/ResourceTree.svelte';

  let { controller }: { controller: 'disables' | 'silent' } = $props();
  const disables = untrack(() => controller === 'disables');

  type File = { readonly name: string };
  const records: ResourceRecord<File>[] = [
    { id: 'a', value: { name: 'alpha.csv' } },
    { id: 'b', value: { name: 'beta.csv' } },
  ];
  const columns: TableColumn<File>[] = [
    { id: 'name', header: 'Name', value: (f) => f.name, edit: { submit: async () => {} } },
  ];
  const data = columnData(columns);
  const collection = createResourceCollection<File>({
    local: { records: () => records, access: data.access, columns: data.columns },
    selection: { mode: 'multiple' },
    ...(disables ? { isDisabled: (id: string) => id === 'b' } : {}),
  });
  const reason = (record: ResourceRecord<File>) =>
    record.id === 'b' ? 'Locked by retention' : undefined;
  const actions = [{ id: 'download', label: 'Download' }];
</script>

<section data-view="table">
  <ResourceTable
    {collection}
    label="Objects"
    {columns}
    {actions}
    onAction={() => {}}
    rowActivation={{ label: (record) => `Inspect ${record.value.name}`, onActivate: () => {} }}
    rowDisabledReason={reason}
  />
</section>
<section data-view="tree">
  <ResourceTree
    {collection}
    label="Objects"
    itemLabel={(record) => record.value.name}
    itemDisabledReason={reason}
  />
</section>
<section data-view="cards">
  <Cards {collection} label="Objects" sections={columns} cardDisabledReason={reason} />
</section>
