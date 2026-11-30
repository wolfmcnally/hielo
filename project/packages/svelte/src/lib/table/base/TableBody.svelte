<!--
  The table's body (`<tbody class={className} {style}>`). Header cells inside it are row headers, which name their rows.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import { setTableSection } from './contracts.js';

  let {
    class: className,
    style,
    children,
  }: {
    class?: string | undefined;
    style?: string | undefined;
    children: Snippet;
  } = $props();
  setTableSection('body');
</script>

<tbody class={className} {style}>{@render children()}</tbody>
