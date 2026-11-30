<!-- What a view shows when loading failed, with an optional retry. It does not announce itself. -->
<script lang="ts">
  import Button from './Button.svelte';
  import StateLayout from './StateLayout.svelte';
  import StatusIndicator from './StatusIndicator.svelte';
  import { useHieloLocale } from '../locale/context.svelte.js';

  let {
    heading,
    message,
    retryLabel,
    class: className,
    onRetry,
  }: {
    heading?: string | undefined;
    message: string;
    retryLabel?: string | undefined;
    class?: string | undefined;
    onRetry?: (() => void) | undefined;
  } = $props();
  const locale = useHieloLocale();
</script>

<StateLayout kind="error" class={className}>
  <StatusIndicator type="error">{heading ?? locale.messages.states.error}</StatusIndicator>
  <p class="hielo-state__description">{message}</p>
  {#if onRetry}<Button onclick={onRetry}>{retryLabel ?? locale.messages.states.retry}</Button>{/if}
</StateLayout>
