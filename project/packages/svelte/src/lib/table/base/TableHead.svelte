<!--
  The table's head (`<thead>`). Header cells inside it are column headers.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import { setTableSection } from './contracts.js';

  let { children }: { children: Snippet } = $props();
  setTableSection('head');
</script>

<thead>{@render children()}</thead>
