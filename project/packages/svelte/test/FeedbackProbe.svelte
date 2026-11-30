<!--
  Feedback components for server rendering: progress in English and Turkish, severities, and a
  boundary around a part that throws while rendering.
-->
<script lang="ts">
  import Alert from '../src/lib/feedback/Alert.svelte';
  import ErrorBoundary from '../src/lib/feedback/ErrorBoundary.svelte';
  import Flashbar from '../src/lib/feedback/Flashbar.svelte';
  import ProgressBar from '../src/lib/feedback/ProgressBar.svelte';
  import HieloLocale from '../src/lib/locale/HieloLocale.svelte';

  let { variant }: { variant: 'progress' | 'severity' | 'boundary' } = $props();

  function fail(): string {
    throw new Error('secret stack detail');
  }
</script>

{#if variant === 'progress'}
  <ProgressBar value={-5} label="Low" />
  <ProgressBar value={42.5} label="Middle" description="Remote import">
    {#snippet additionalInfo()}<strong>Keep this tab open</strong>{/snippet}
  </ProgressBar>
  <ProgressBar value={140} label="High">
    {#snippet additionalInfo()}Almost finished{/snippet}
  </ProgressBar>
  <ProgressBar value={Number.NaN} label="Unknown" />
  <HieloLocale locale="tr-TR"><ProgressBar value={42.5} label="Turkish" /></HieloLocale>
  <ProgressBar value={100} status="success" label="Import" resultText="8 files imported">
    {#snippet additionalInfo()}See the import history{/snippet}
  </ProgressBar>
  <ProgressBar value={30} status="error" label="Export" />
{:else if variant === 'severity'}
  {#each ['success', 'error', 'warning', 'info', 'in-progress'] as const as type (type)}
    <Alert {type} header="Alert {type}">Body</Alert>
  {/each}
  <Alert header="Dismissible" onDismiss={() => {}}>Body</Alert>
  <Flashbar
    items={[
      { id: 'a', type: 'error', header: 'Failed', details: 'More text', onDismiss: () => {} },
      { id: 'b', type: 'in-progress', header: 'Working' },
    ]}
  />
{:else}
  <p>before</p>
  <ErrorBoundary><p>{fail()}</p></ErrorBoundary>
  <p>after</p>
{/if}
