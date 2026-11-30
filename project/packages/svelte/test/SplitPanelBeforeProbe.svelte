<script lang="ts">
  import SplitPanel from '../src/lib/navigation/SplitPanel.svelte';
</script>

<SplitPanel header="Details">
  {#snippet headerBefore()}<span>Draft</span>{/snippet}
  {#snippet headerInfo()}<button type="button">Info</button>{/snippet}
  {#snippet headerDescription()}Description{/snippet}
  {#snippet headerActions()}<button type="button">Refresh</button>{/snippet}
  Main
  {#snippet panel()}Panel details{/snippet}
</SplitPanel>
