<!--
  Navigation and detail views for server rendering: breadcrumbs, tabs, an expandable section,
  key-value pairs, a drawer and a split panel.
-->
<script lang="ts">
  import BreadcrumbGroup from '../src/lib/navigation/BreadcrumbGroup.svelte';
  import Drawer from '../src/lib/navigation/Drawer.svelte';
  import ExpandableSection from '../src/lib/navigation/ExpandableSection.svelte';
  import KeyValuePairs, {
    type KeyValuePair,
    type KeyValuePairGroup,
  } from '../src/lib/navigation/KeyValuePairs.svelte';
  import SplitPanel from '../src/lib/navigation/SplitPanel.svelte';
  import Tabs from '../src/lib/navigation/Tabs.svelte';

  let {
    variant,
  }: {
    variant:
      | 'breadcrumbs'
      | 'tabs'
      | 'expandable'
      | 'decorated'
      | 'pairs'
      | 'pairs-grouped'
      | 'pairs-labelledby'
      | 'panels';
  } = $props();

  // A pair whose source record also carries an unrelated items field stays a pair.
  const tagged = { label: 'Owner', value: 'ops', items: ['audit'] };
  // @ts-expect-error A titled entry with a label but no value is neither a group nor a pair.
  void ({ title: 'Ownership', items: [], label: 'metadata' } satisfies
    KeyValuePair | KeyValuePairGroup);
</script>

{#snippet one()}First panel{/snippet}
{#snippet two()}Second panel{/snippet}
{#snippet three()}Third panel{/snippet}
{#snippet status()}<strong>Running</strong>{/snippet}

{#if variant === 'breadcrumbs'}
  <BreadcrumbGroup
    items={[
      { text: 'Home', href: '#/' },
      { text: 'Stations', href: '#/stations' },
      { text: 'logs', href: '#/stations/logs' },
      { text: 'q3.csv', href: '#/stations/logs/q3.csv' },
    ]}
  />
{:else if variant === 'tabs'}
  <Tabs
    ariaLabel="Unknown"
    activeTabId="missing"
    tabs={[
      { id: 'a', label: 'Off', content: one, disabled: true },
      { id: 'b', label: 'Details', content: two },
      { id: 'c', label: 'Tags', content: three },
    ]}
  />
  <Tabs
    ariaLabel="Chosen"
    activeTabId="c"
    tabs={[
      { id: 'b', label: 'Details', content: two },
      { id: 'c', label: 'Tags', content: three },
    ]}
  />
{:else if variant === 'expandable'}
  <ExpandableSection header="Closed">Hidden body</ExpandableSection>
  <ExpandableSection header="Opened" expanded level={4}>Shown body</ExpandableSection>
{:else if variant === 'decorated'}
  <ExpandableSection header="Described" ariaLabel="Described settings">
    {#snippet headerDescription()}First description{/snippet}
    {#snippet headerActions()}<button type="button">First action</button>{/snippet}
    Described body
  </ExpandableSection>
  <ExpandableSection header="Explained">
    {#snippet headerDescription()}Second description{/snippet}
    Explained body
  </ExpandableSection>
  <ExpandableSection header="Acting">
    {#snippet headerActions()}<button type="button">Third action</button>{/snippet}
    Acting body
  </ExpandableSection>
{:else if variant === 'pairs'}
  <KeyValuePairs
    items={[
      { label: 'Station ID', value: 'wx:station:frost-ridge', copy: true },
      { label: 'Region', value: 'eu-west-1' },
      { label: 'Status', value: status, copy: true },
    ]}
  />
{:else if variant === 'pairs-grouped'}
  <KeyValuePairs
    ariaLabel="Station tags"
    items={[
      { label: 'Environment', value: 'production' },
      tagged,
      {
        title: 'Ownership',
        items: [
          { label: 'Team', value: 'platform' },
          { label: 'Account', value: '4410', copy: true },
        ],
      },
    ]}
  />
{:else if variant === 'pairs-labelledby'}
  <h2 id="tags-heading">Tags</h2>
  <KeyValuePairs ariaLabelledby="tags-heading" items={[{ label: 'Team', value: 'platform' }]} />
{:else}
  <Drawer header="Closed drawer">Closed body</Drawer>
  <Drawer header="Help" open>Help body</Drawer>
  <SplitPanel header="Details" size={5000} maxSize={600}>
    Main body
    {#snippet panel()}Panel body{/snippet}
  </SplitPanel>
{/if}
