<!--
  Control text between ordinary text: dragging across each row selects the text around the
  control, never the control's own labels.
-->
<script lang="ts">
  import {
    FormField,
    Menubar,
    Pagination,
    SegmentedControl,
    Select,
    Tabs,
    type ChoiceOption,
    type MenubarMenu,
  } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';
  import { createResourceCollection } from '@wolfmcnally/hielo/state';

  const copy = useDemoCopy('primitives.selection');

  const records = Array.from({ length: 100 }, (_, i) => ({ id: `r${i + 1}`, value: i + 1 }));
  const collection = createResourceCollection({
    local: {
      records: () => records,
      access: {
        searchable: (value: number) => [String(value)],
        property: (record: unknown, property: string) =>
          (record as Record<string, unknown>)[property],
      },
      columns: { value: { value: (value: number) => value } },
    },
    query: { initial: { page: { kind: 'offset', index: 1, size: 10 } } },
  });
  $effect(() => collection.connect());

  const menus = $derived<MenubarMenu[]>([
    {
      id: 'file',
      text: copy('archive', 'Archive'),
      items: [
        {
          id: 'export',
          text: copy('export', 'Export'),
          description: copy('exportDescription', 'Writes a copy'),
        },
        { id: 'docs', text: copy('docs', 'Docsite'), href: '#/primitives/selection' },
        {
          id: 'purge',
          text: copy('purge', 'Purge'),
          disabled: true,
          disabledReason: copy('needsOwner', 'Needs owner access'),
        },
      ],
    },
  ]);
  const regions = $derived<ChoiceOption[]>([
    { value: 'north', label: copy('north', 'Northern region') },
    { value: 'south', label: copy('south', 'Southern region') },
  ]);
  let view = $state<string | undefined>('rows');
  let region = $state<string | undefined>('north');
  let pictured = $state<string | undefined>('south');
</script>

{#snippet body()}<p>{copy('body', 'Tab panel body.')}</p>{/snippet}
{#snippet activity()}
  {#each Array.from({ length: 20 }, (_, i) => i + 1) as entry (entry)}
    <p>{copy('activityEntry', 'Activity entry {number}').replace('{number}', String(entry))}</p>
  {/each}
{/snippet}

<div data-testid="sel-tabs">
  <p>{copy('beforeTabs', 'Before tabs.')}</p>
  <div data-testid="default-tabs-host">
    <Tabs
      ariaLabel={copy('tabs', 'Selection tabs')}
      tabs={[
        { id: 'alpha', label: copy('alpha', 'Alphatab'), content: body },
        { id: 'beta', label: copy('beta', 'Betatab'), content: activity },
        { id: 'summary', label: copy('summary', 'Summary'), content: body },
      ]}
    />
  </div>
  <p>{copy('afterTabs', 'After tabs.')}</p>
</div>

<div data-testid="sel-segmented">
  <p>{copy('beforeSegments', 'Before segments.')}</p>
  <SegmentedControl
    ariaLabel={copy('layout', 'Layout')}
    options={[
      { id: 'rows', text: copy('rows', 'Rowsview') },
      { id: 'tiles', text: copy('tiles', 'Tilesview') },
    ]}
    bind:selectedId={view}
  />
  <p>{copy('afterSegments', 'After segments.')}</p>
</div>

<div data-testid="sel-menubar">
  <p>{copy('beforeMenubar', 'Before menubar.')}</p>
  <Menubar ariaLabel={copy('menubar', 'Selection menubar')} {menus} onItemClick={() => {}} />
  <p>{copy('afterMenubar', 'After menubar.')}</p>
</div>

<div data-testid="sel-pagination">
  <p>{copy('beforePagination', 'Before pagination.')}</p>
  <Pagination
    {collection}
    label={copy('pages', 'Selection pages')}
    jumpToPage={{
      inputLabel: copy('goToPage', 'Go to page'),
      buttonLabel: copy('jump', 'Jumpbutton'),
      invalidMessage: copy('invalidPage', 'No such page here'),
    }}
  />
  <p>{copy('afterPagination', 'After pagination.')}</p>
</div>

<div data-testid="sel-picker">
  <p>{copy('beforePicker', 'Before picker.')}</p>
  <FormField label={copy('region', 'Region')}>
    <Select
      options={regions}
      bind:selected={
        () => regions.find((option) => option.value === region),
        (option) => (region = option?.value)
      }
    />
  </FormField>
  <FormField label={copy('picturedRegion', 'Pictured region')}>
    <Select
      options={regions}
      bind:selected={
        () => regions.find((option) => option.value === pictured),
        (option) => (pictured = option?.value)
      }
    >
      {#snippet selectedContent(option: ChoiceOption)}<em>
          {copy('pictured', 'Pictured {value}').replace('{value}', () => option.value)}
        </em>{/snippet}
    </Select>
  </FormField>
  <p>{copy('afterPicker', 'After picker.')}</p>
</div>

<!-- A jump control in a form, with no invalid message of its own: the localized fallback shows. -->
<form data-testid="jump-form">
  <Pagination
    {collection}
    label={copy('formPages', 'Form pages')}
    jumpToPage={{
      inputLabel: copy('formPage', 'Form page'),
      buttonLabel: copy('formGo', 'Form go'),
      invalidMessage: '',
    }}
  />
  <button type="reset">{copy('reset', 'Reset form')}</button>
</form>

<div
  data-testid="fitted-tabs-host"
  style="block-size: 16rem; margin-block-start: var(--hielo-space-4)"
>
  <Tabs
    ariaLabel={copy('fitted', 'Fitted tabs')}
    fitHeight
    keyboardActivationMode="manual"
    tabs={[
      { id: 'summary', label: copy('summary', 'Summary'), content: body },
      { id: 'activity', label: copy('activity', 'Activity'), content: activity },
    ]}
  >
    {#snippet actions()}<button type="button">{copy('refresh', 'Refresh')}</button>{/snippet}
  </Tabs>
</div>
