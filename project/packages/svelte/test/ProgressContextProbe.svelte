<script lang="ts">
  import Alert from '../src/lib/feedback/Alert.svelte';
  import ProgressBar from '../src/lib/feedback/ProgressBar.svelte';
  import KeyValuePairs from '../src/lib/navigation/KeyValuePairs.svelte';

  let finished = $state(false);
  let opened = $state(false);
</script>

<ProgressBar value={25} label="Standalone transfer" />

<Alert header="Transfer notice" class="preview-alert">
  <ProgressBar
    value={45}
    label="Embedded transfer"
    description="Copying files"
    variant="embedded"
    status={finished ? 'success' : 'in-progress'}
    resultText="Copy complete"
  >
    {#snippet additionalInfo()}Keep this tab open.{/snippet}
    {#snippet resultAction()}
      <button type="button" onclick={() => (opened = true)}>Open report</button>
    {/snippet}
  </ProgressBar>
</Alert>

{#snippet compactValue()}
  <ProgressBar value={60} label="Readback" variant="compact" />
{/snippet}
<KeyValuePairs columns={1} items={[{ label: 'Archive', value: compactValue }]} />
<button type="button" onclick={() => (finished = true)}>Finish copy</button>
{#if opened}<p>Report opened</p>{/if}

<style>
  :global(.preview-alert) {
    color: #334d70;
  }
</style>
