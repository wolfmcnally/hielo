<!-- What a view shows while its content loads. It does not announce itself. -->
<script lang="ts">
  import StateLayout from './StateLayout.svelte';
  import StatusIndicator from './StatusIndicator.svelte';
  import { useHieloLocale } from '../locale/context.svelte.js';

  let { text, class: className }: { text?: string | undefined; class?: string | undefined } =
    $props();
  const locale = useHieloLocale();
</script>

<StateLayout kind="loading" class={className}>
  <StatusIndicator type="loading">{text ?? locale.messages.states.loading}</StatusIndicator>
</StateLayout>
