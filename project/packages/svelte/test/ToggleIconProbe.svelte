<script lang="ts">
  import ToggleButton from '../src/lib/primitives/ToggleButton.svelte';

  let { initial = false }: { initial?: boolean } = $props();
  // The fixture seeds the bound state once.
  // svelte-ignore state_referenced_locally
  let pressed = $state(initial);
  let clicks = $state(0);
</script>

{#snippet idle()}<span aria-hidden="true" data-icon="off">Off</span>{/snippet}
{#snippet active()}<span aria-hidden="true" data-icon="on">On</span>{/snippet}
<ToggleButton
  variant="icon"
  ariaLabel="Pin"
  icon={idle}
  pressedIcon={active}
  bind:pressed
  onclick={() => clicks++}
/>
<ToggleButton icon={idle} pressed>Fallback</ToggleButton>
<ToggleButton pressedIcon={active} pressed aria-disabled="true" onclick={() => clicks++}>
  Locked
</ToggleButton>
<button type="button" onclick={() => (pressed = !pressed)}>Set from outside</button>
<output>{clicks}</output>
