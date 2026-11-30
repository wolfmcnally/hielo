<script lang="ts">
  import Icon from '../src/lib/primitives/Icon.svelte';
  import Popover from '../src/lib/primitives/Popover.svelte';
</script>

<Popover triggerText="Details" header="Default panel">Default details</Popover>
<Popover triggerAriaLabel="Storage details" header="Custom panel">
  {#snippet trigger()}<Icon name="close" />{/snippet}
  Custom details
</Popover>
