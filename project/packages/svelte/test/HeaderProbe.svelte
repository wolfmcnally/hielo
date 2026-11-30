<script lang="ts">
  import Header from '../src/lib/layout/Header.svelte';

  import type { FontSize } from '../src/lib/layout/classes.js';

  let {
    secondary = false,
    info = true,
    fontSize,
  }: { secondary?: boolean; info?: boolean; fontSize?: FontSize } = $props();
</script>

{#snippet information()}<a href="#object-info">Info</a>{/snippet}
{#snippet additional()}<a href="#last-sync">Last sync</a>{/snippet}

<Header
  level={3}
  {fontSize}
  headingId="objects-title"
  info={info ? information : undefined}
  secondaryContent={secondary ? additional : undefined}
>
  Objects
  {#snippet counter()}(7){/snippet}
  {#snippet description()}Recently updated{/snippet}
  {#snippet actions()}<button type="button">Refresh</button>{/snippet}
</Header>
