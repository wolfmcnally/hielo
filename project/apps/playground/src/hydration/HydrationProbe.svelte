<!--
  A small flat table, a hierarchical table, a tree and a virtualized tree, rendered on the server
  at build time, then hydrated in the browser. The hierarchy starts expanded so its nested rows and groups are
  server markup too. Four more tables format a fractional number and a date near midnight UTC,
  under German, Vietnamese (time before date) and Catalan providers and under none, so server and
  client must agree on the locale and the time zone whatever the browser's are. A span live
  region inside a paragraph must reach the browser still inside it. An open-ended pager starts
  on page 3 of a count-less source whose replies wait for `hieloReleasePager()`, so its
  sequential server markup must survive hydration until the reply confirms the page. An avatar
  whose picture fails before hydration must still fall back to its initials, and one whose
  picture changes, once its button is pressed, tries each new address, including one that\n  failed before.
-->
<script lang="ts" module>
  const held: (() => void)[] = [];
  if (typeof window !== 'undefined') {
    (window as unknown as { hieloReleasePager: () => void }).hieloReleasePager = () => {
      for (const release of held.splice(0)) release();
    };
  }
</script>

<script lang="ts">
  import type { CollectionPage, ResourceRecord } from '@wolfmcnally/hielo-core';
  import {
    Avatar,
    FormField,
    HieloLocale,
    LiveRegion,
    Multiselect,
    Pagination,
    ResourceTable,
    ResourceTree,
    type TableColumn,
  } from '@wolfmcnally/hielo';
  import { createResourceCollection } from '@wolfmcnally/hielo/state';

  type Item = { readonly name: string; readonly size: number };
  const records: ResourceRecord<Item>[] = [
    { id: 'a', value: { name: 'alpha.csv', size: 300 } },
    { id: 'b', value: { name: 'beta.log', size: 100 } },
    { id: 'c', value: { name: 'gamma.json', size: 200 } },
  ];
  const columns: TableColumn<Item>[] = [
    { id: 'name', header: 'Name', value: (item) => item.name },
    { id: 'size', header: 'Size', value: (item) => item.size, align: 'end' },
  ];
  const nested: ResourceRecord<Item>[] = [
    { id: 'docs', value: { name: 'docs', size: 0 } },
    { id: 'docs/guide', value: { name: 'guide.md', size: 10 }, parentId: 'docs' },
    { id: 'docs/notes', value: { name: 'notes', size: 0 }, parentId: 'docs' },
    { id: 'docs/notes/a', value: { name: 'a.md', size: 5 }, parentId: 'docs/notes' },
    { id: 'readme', value: { name: 'readme.md', size: 20 } },
  ];
  const access = {
    searchable: (item: Item) => [item.name],
    property: () => undefined,
  };
  const open = { initial: new Set(['docs', 'docs/notes']) };
  // A virtualized tree whose selected item is far below the first window.
  const many: ResourceRecord<Item>[] = Array.from({ length: 200 }, (_, n) => ({
    id: `v${n + 1}`,
    value: { name: `item-${String(n + 1).padStart(3, '0')}`, size: n },
  }));
  type Dated = { readonly name: string; readonly size: number; readonly modified: Date };
  const dated: ResourceRecord<Dated>[] = [
    {
      id: 'd',
      value: { name: 'late.csv', size: 1234.5, modified: new Date(Date.UTC(2026, 0, 1, 23, 30)) },
    },
  ];
  const datedColumns: TableColumn<Dated>[] = [
    { id: 'name', header: 'Name', value: (item) => item.name },
    { id: 'size', header: 'Size', value: (item) => item.size, align: 'end' },
    { id: 'modified', header: 'Modified', value: (item) => item.modified },
  ];
  const pager = createResourceCollection<Item>({
    source: {
      capabilities: {
        textSearch: false,
        filtering: false,
        sorting: false,
        paging: ['offset'],
        totalCount: false,
        matchingCount: false,
        selectAllMatching: false,
      },
      loadRoots: () =>
        new Promise<CollectionPage<Item>>((resolve) =>
          held.push(() =>
            resolve({
              items: Array.from({ length: 5 }, (_, n) => ({
                id: `p${n}`,
                value: { name: `page-${n}`, size: n },
              })),
            }),
          ),
        ),
    },
    query: { initial: { page: { kind: 'offset', index: 3, size: 5 } } },
  });
  $effect(() => pager.connect());
  const retried = '/avatar-retry.svg';
  const other =
    'data:image/svg+xml,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"/>');
  // No picture until the button is pressed, so an ordinary visit requests nothing unserved.
  const sources = [undefined, retried, other, retried];
  let round = $state(0);
  const responsiveSources = [
    undefined,
    `${other} 32w, /avatar-responsive-broken.svg 128w`,
    `${other} 32w, /avatar-responsive-recovered.svg 128w`,
  ];
  let responsiveRound = $state(0);

  const stations = (direction: 'North' | 'South') =>
    Array.from({ length: 60 }, (_, index) => {
      const number = String(index + 1).padStart(3, '0');
      return {
        value: `${direction.toLowerCase()}-${number}`,
        label: `${direction} station ${number}`,
      };
    });
  const north = stations('North');
  const south = stations('South');
  const stationGroups = [
    { label: 'Northern stations', options: north },
    { label: 'Southern stations', options: south },
  ];
  const optionWindow = { height: '128px', overscan: 5 };
</script>

<div class="probe-flat">
  <ResourceTable
    label="Hydrated objects"
    {records}
    {columns}
    selection={{ mode: 'multiple' }}
    selected={{ initial: { selected: new Set(['b']) } }}
    query={{
      initial: {
        page: { kind: 'offset', index: 1, size: 20 },
        sort: [{ columnId: 'name', direction: 'asc' }],
      },
    }}
  />
</div>
<div class="probe-hierarchy">
  <ResourceTable
    label="Hydrated hierarchy"
    records={nested}
    {columns}
    hierarchical
    expanded={open}
  />
  <ResourceTree
    label="Hydrated tree"
    records={nested}
    {access}
    itemLabel={(record) => record.value.name}
    selection={{ mode: 'single' }}
    expanded={open}
  />
</div>
<div class="probe-virtual">
  <ResourceTree
    label="Hydrated virtual tree"
    records={many}
    {access}
    itemLabel={(record) => record.value.name}
    selection={{ mode: 'single' }}
    selected={{ initial: { selected: new Set(['v150']) } }}
    virtualization={{ height: '160px', overscan: 4 }}
  />
</div>
<div class="probe-locale">
  <HieloLocale locale="de-DE">
    <ResourceTable label="German objects" records={dated} columns={datedColumns} />
  </HieloLocale>
  <ResourceTable label="Default objects" records={dated} columns={datedColumns} />
  <HieloLocale locale="vi-VN">
    <ResourceTable label="Vietnamese objects" records={dated} columns={datedColumns} />
  </HieloLocale>
  <HieloLocale locale="ca-ES">
    <ResourceTable label="Catalan objects" records={dated} columns={datedColumns} />
  </HieloLocale>
</div>
<p class="probe-live"><LiveRegion tag="span">Draft 1 saved</LiveRegion>.</p>
<div class="probe-pager"><Pagination collection={pager} label="Hydrated pages" openEnd /></div>
<div class="probe-avatar">
  <Avatar src="data:image/png;base64,AAAA" initials="TS" ariaLabel="Failed early" />
  <Avatar src={sources[round % sources.length]} initials="RA" ariaLabel="Retried" />
  <button type="button" onclick={() => (round += 1)}>Next picture</button>
  <Avatar
    src={other}
    srcset={responsiveSources[responsiveRound % responsiveSources.length]}
    sizes="128px"
    initials="RP"
    ariaLabel="Responsive portrait"
  />
  <button type="button" onclick={() => (responsiveRound += 1)}>Next responsive picture</button>
</div>

<form class="probe-multiselect">
  <FormField label="Stations">
    <Multiselect
      options={stationGroups}
      selected={[south[49]!]}
      name="station"
      virtualization={optionWindow}
    />
  </FormField>
  <FormField label="Search stations">
    <Multiselect
      options={stationGroups}
      selected={[north[49]!]}
      name="search-station"
      filtering="auto"
      virtualization={optionWindow}
    />
  </FormField>
</form>
