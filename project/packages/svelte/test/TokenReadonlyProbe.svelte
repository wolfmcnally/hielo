<script lang="ts">
  import TokenGroup from '../src/lib/choice/TokenGroup.svelte';

  let {
    readonly = true,
    disabled = false,
    alignment,
  }: { readonly?: boolean; disabled?: boolean; alignment?: 'horizontal' | 'vertical' } = $props();
  let items = $state([
    { id: 'one', label: 'Alpha', description: 'First item' },
    { id: 'two', label: 'Beta', description: 'Second item', disabled: true },
    { id: 'three', label: 'Gamma' },
  ]);
  let removals = $state(0);
</script>

<button type="button">Before tokens</button>
<TokenGroup
  {items}
  {readonly}
  {alignment}
  {disabled}
  label="Selected tags"
  limit={2}
  ondismiss={(id) => {
    items = items.filter((item) => item.id !== id);
    removals++;
  }}
/>
<output>{removals}</output>
