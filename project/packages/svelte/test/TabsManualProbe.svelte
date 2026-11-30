<script lang="ts">
  import Tabs from '../src/lib/navigation/Tabs.svelte';

  let {
    keyboardActivationMode,
    allDisabled = false,
    withActions = false,
    panelPadding,
  }: {
    keyboardActivationMode?: 'automatic' | 'manual';
    allDisabled?: boolean;
    withActions?: boolean;
    panelPadding?: 'normal' | 'none';
  } = $props();
  let activeTabId = $state<string | undefined>('one');
</script>

<button type="button" onclick={() => (activeTabId = 'three')}>Select Three</button>
{#snippet one()}First panel{/snippet}
{#snippet disabled()}Disabled panel{/snippet}
{#snippet three()}Third panel{/snippet}
{#snippet four()}Fourth panel{/snippet}
{#snippet refresh()}<button type="button">Refresh</button>{/snippet}
<Tabs
  ariaLabel="Reports"
  {keyboardActivationMode}
  {...panelPadding === undefined ? {} : { panelPadding }}
  bind:activeTabId
  actions={withActions ? refresh : undefined}
  tabs={[
    { id: 'one', label: 'One', content: one, disabled: allDisabled },
    { id: 'disabled', label: 'Disabled', content: disabled, disabled: true },
    { id: 'three', label: 'Three', content: three, disabled: allDisabled },
    { id: 'four', label: 'Four', content: four, disabled: allDisabled },
  ]}
/>
<output>{activeTabId}</output>
