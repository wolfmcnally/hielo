<script lang="ts">
  import type { ResourceRecord } from '@wolfmcnally/hielo-core';
  import { HieloLocale, pseudoMessages, ResourceCount } from '@wolfmcnally/hielo';

  import { provideDemoCopy } from '../../../docs/examples/locale/demo-copy.js';
  import {
    demoLabel,
    demoMessages,
    englishDemoLocale,
  } from '../../../docs/examples/locale/locale.js';

  import LocalePage from './locale/LocalePage.svelte';
  import ChoiceExample from './primitives/ChoiceExample.svelte';
  import DateExample from './primitives/DateExample.svelte';
  import FileUploadExample from './primitives/FileUploadExample.svelte';
  import FormExample from './primitives/FormExample.svelte';
  import FormLayoutExample from './primitives/FormLayoutExample.svelte';
  import LayoutExample from './primitives/LayoutExample.svelte';
  import PrimitivesPage from './primitives/PrimitivesPage.svelte';
  import SelectionExample from './primitives/SelectionExample.svelte';
  import Settings, { initialSettings } from './Settings.svelte';
  import RemoteExample from './RemoteExample.svelte';
  import AuthoredFilterControls from './table/AuthoredFilterControls.svelte';
  import ComposedObjects from './table/ComposedObjects.svelte';
  import ControlledObjects from './table/ControlledObjects.svelte';
  import GroupedListing from './table/GroupedListing.svelte';
  import GroupedObjects from './table/GroupedObjects.svelte';
  import NestedColumns from './table/NestedColumns.svelte';
  import FileBrowser from './files/FileBrowser.svelte';
  import TreeInlineExample from './files/TreeInlineExample.svelte';
  import TreeSelectionExample from './files/TreeSelectionExample.svelte';
  import TreeChecksExample from './files/TreeChecksExample.svelte';
  import TreeCreateExample from './files/TreeCreateExample.svelte';
  import ScalePage from './scale/ScalePage.svelte';
  import CustomObjects from './table/CustomObjects.svelte';
  import OpenEndedPages from './table/OpenEndedPages.svelte';
  import SpannedHeaderGrid from './table/SpannedHeaderGrid.svelte';
  import TableShowcase from './table/TableShowcase.svelte';
  import CardsExample from './cards/CardsExample.svelte';
  import DetailsExample from './details/DetailsExample.svelte';

  const records: ResourceRecord<{ name: string }>[] = [
    { id: 'reports/', value: { name: 'reports' }, hasChildren: true },
    { id: 'reports/q3.csv', value: { name: 'q3.csv' }, parentId: 'reports/' },
    { id: 'readme.txt', value: { name: 'readme.txt' } },
  ];

  let settings = $state(initialSettings(location.search));
  const active = $derived(settings.pack ?? englishDemoLocale);
  const copyTag = $derived(settings.messages === 'pseudo' ? englishDemoLocale.tag : active.tag);
  provideDemoCopy(() => copyTag);
  const home = (key: string) => demoLabel(copyTag, `playground.home.${key}`);
  const pseudo = pseudoMessages();

  // Hash routes give every example a stable URL that works on load, link and Back.
  let hash = $state(location.hash);
  const route = $derived(/^#\/primitives(?:\/([\w-]+))?$/.exec(hash));
  const table = $derived(/^#\/table(\/remote)?$/.exec(hash));
  const cards = $derived(
    /^#\/cards(?:\/(remote|single))?$/.exec(hash) as
      [string, 'remote' | 'single' | undefined] | null,
  );
  const scale = $derived(
    /^#\/scale(?:\/(flat|deep|wide|remote)\/(table|treegrid|tree))?$/.exec(hash),
  );
</script>

<svelte:window onhashchange={() => (hash = location.hash)} />

<Settings bind:settings />
<HieloLocale
  locale={settings.pack?.tag ?? settings.locale}
  messages={settings.messages === 'pseudo' ? pseudo : demoMessages[active.tag]}
>
  <main
    lang={settings.messages === 'pseudo' ? englishDemoLocale.tag : active.tag}
    dir={settings.pack?.dir}
  >
    {#if hash === '#/primitives/choice'}
      <section id="example-choice" aria-labelledby="title-choice">
        <h1 id="title-choice">Choice controls</h1>
        <ChoiceExample />
      </section>
    {:else if hash === '#/primitives/dates'}
      <section id="example-dates" aria-labelledby="title-dates">
        <h1 id="title-dates">Dates and times</h1>
        <DateExample />
      </section>
    {:else if hash === '#/primitives/forms'}
      <section id="example-forms" aria-labelledby="title-forms">
        <h1 id="title-forms">Forms</h1>
        <FormLayoutExample />
        <FormExample hideReplicaFill showReplicaReferences />
      </section>
    {:else if hash === '#/primitives/files'}
      <section id="example-files" aria-labelledby="title-files">
        <h1 id="title-files">File upload</h1>
        <FileUploadExample />
      </section>
    {:else if hash === '#/primitives/layout'}
      <section id="example-layout" aria-labelledby="title-layout">
        <h1 id="title-layout">Layout</h1>
        <LayoutExample />
      </section>
    {:else if hash === '#/primitives/selection'}
      <section id="example-selection" aria-labelledby="title-selection">
        <h1 id="title-selection">Control text selection</h1>
        <SelectionExample />
      </section>
    {:else if route}
      <PrimitivesPage example={route[1]} theme={settings.theme} />
    {:else if hash === '#/locale'}
      <LocalePage marked={settings.messages === 'pseudo'} />
    {:else if hash === '#/table/spanned-header'}
      <SpannedHeaderGrid />
    {:else if hash === '#/table/composed'}
      <ComposedObjects />
    {:else if hash === '#/table/authored-filters'}
      <AuthoredFilterControls />
    {:else if hash === '#/table/controlled'}
      <ControlledObjects />
    {:else if hash === '#/table/grouped-listing'}
      <GroupedListing />
    {:else if hash === '#/table/local-group'}
      <GroupedObjects variant="local" />
    {:else if hash === '#/table/virtual-group'}
      <GroupedObjects variant="virtual" />
    {:else if hash === '#/table/remote-group'}
      <GroupedObjects variant="remote" />
    {:else if hash === '#/table/nested-columns'}
      <NestedColumns />
    {:else if hash === '#/table/custom'}
      <CustomObjects />
    {:else if hash === '#/table/open-ended'}
      <OpenEndedPages />
    {:else if hash === '#/files/inline-controls'}
      <TreeInlineExample />
    {:else if hash === '#/files/selection'}
      <TreeSelectionExample />
    {:else if hash === '#/files/checks'}
      <TreeChecksExample />
    {:else if hash === '#/files/create'}
      <TreeCreateExample />
    {:else if hash === '#/files' || hash === '#/files/remote'}
      {#key hash}
        <FileBrowser initialData={hash === '#/files/remote' ? 'remote' : 'local'} />
      {/key}
    {:else if scale}
      {#key hash}
        <ScalePage fixture={scale[1] ?? 'flat'} view={scale[2] ?? 'table'} />
      {/key}
    {:else if hash.startsWith('#/details')}
      <DetailsExample />
    {:else if cards}
      {#key hash}
        <CardsExample variant={cards[1] ?? 'local'} />
      {/key}
    {:else if table}
      {#key table[1]}
        <TableShowcase variant={table[1] ? 'remote' : 'local'} />
      {/key}
    {:else}
      <h1>{home('title')}</h1>
      <p><a href="#/primitives">{home('primitives')}</a></p>
      <p>
        <a href="#/table">{home('objects')}</a> ·
        <a href="#/table/remote">{home('remoteObjects')}</a>
        ·
        <a href="#/table/composed">{home('composed')}</a> ·
        <a href="#/table/controlled">{home('controlled')}</a> ·
        <a href="#/table/custom">{home('custom')}</a> ·
        <a href="#/table/open-ended">{home('openEnded')}</a> ·
        <a href="#/table/nested-columns">{home('nested')}</a>
      </p>
      <p>
        <a href="#/cards">{home('cards')}</a> ·
        <a href="#/cards/remote">{home('remoteCards')}</a>
      </p>
      <p><a href="#/details">{home('details')}</a></p>
      <p>
        <a href="#/files">{home('files')}</a> · <a href="#/files/remote">{home('remoteFiles')}</a>
      </p>
      <p><a href="#/scale">{home('scale')}</a></p>
      <p><a href="#/locale">{home('locale')}</a></p>
      <p data-testid="playground-home-count"><ResourceCount {records} /></p>
      <RemoteExample />
    {/if}
  </main>
</HieloLocale>

<style>
  :global(body) {
    margin: 0;
    background: var(--hielo-color-background);
    color: var(--hielo-color-text);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    line-height: var(--hielo-line-height);
    color-scheme: var(--hielo-color-scheme);
  }

  main {
    max-width: 60rem;
    margin: 0 auto;
    padding: var(--hielo-space-6) var(--hielo-space-5);
  }

  main :global(a) {
    color: var(--hielo-color-accent);
  }

  main :global(nav) {
    display: flex;
    flex-wrap: wrap;
    gap: var(--hielo-space-4);
  }

  main :global(section) {
    margin-top: var(--hielo-space-6);
    padding: var(--hielo-space-5);
    border: 1px solid var(--hielo-color-border);
    border-radius: var(--hielo-radius-2);
    background: var(--hielo-color-surface);
  }

  main :global(fieldset) {
    display: inline-flex;
    gap: var(--hielo-space-4);
    margin: var(--hielo-space-4) var(--hielo-space-4) 0 0;
    border: 1px solid var(--hielo-color-border);
    border-radius: var(--hielo-radius-1);
  }

  /* The rhythm between an example's rows; SpaceBetween lays each row out. */
  main :global(.row) {
    margin-block: var(--hielo-space-4);
  }

  main :global(.plain-list) {
    padding: 0;
    list-style: none;
  }

  main :global(input:not([type='checkbox'], [type='radio'])) {
    min-height: var(--hielo-control-height);
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-surface);
    color: var(--hielo-color-text);
    font: inherit;
  }

  /* The host's own buttons, drawn from the theme rather than the platform: a native button's
     own colours need not follow the page's colour scheme (WebKit on Linux keeps light ones in
     the dark theme). */
  main :global(button.plain) {
    min-height: var(--hielo-control-height);
    padding: 0 var(--hielo-space-3);
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-surface);
    color: var(--hielo-color-text);
    font: inherit;
  }

  /* The host's own controls only; Hielo components draw their own focus. */
  main :global(a:focus-visible),
  main :global(input:focus-visible),
  main :global(button.plain:focus-visible) {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }
</style>
