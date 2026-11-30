<!-- The secondary content may provide its own field. It never inherits the primary one. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { provideField } from './field.svelte.js';

  let { children }: { children: Snippet } = $props();

  provideField(undefined);
</script>

{@render children()}
