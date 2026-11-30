<script lang="ts">
  import Checkbox from '../src/lib/primitives/Checkbox.svelte';
  import ControlGroup from '../src/lib/form/ControlGroup.svelte';
  import FormField from '../src/lib/form/FormField.svelte';

  let {
    direction,
    withAction = false,
  }: { direction?: 'vertical' | 'horizontal'; withAction?: boolean } = $props();
</script>

{#snippet action()}
  <button type="button" disabled>Notification help</button>
{/snippet}

<FormField label="Notifications" description="Where alerts go" group>
  <ControlGroup {direction} action={withAction ? action : undefined}>
    <Checkbox name="email" label="Email" />
    <Checkbox name="text" label="Text message" />
  </ControlGroup>
</FormField>
