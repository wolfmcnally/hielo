<script lang="ts">
  import Badge from '../src/lib/feedback/Badge.svelte';

  let element = $state<HTMLSpanElement>();
  let entered = $state(false);
</script>

<Badge>Default</Badge>
<Badge tone="warning" emphasis="solid">Expiring</Badge>
<Badge
  bind:element
  id="planned-badge"
  data-category="planned"
  aria-describedby="category-help"
  class="planned"
  style="border-radius: 3px"
  onpointerenter={() => (entered = true)}
>
  Planned
</Badge>
<p id="category-help">Planned for the next import</p>
<output data-testid="span-ref">{element?.tagName ?? ''}</output>
<output data-testid="entered">{String(entered)}</output>

<style>
  :global(#planned-badge.planned) {
    background: #f0e8ff;
    border-color: #6c46a0;
    color: #34205d;
  }
</style>
