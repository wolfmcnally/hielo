<!--
  Contains a failure of whatever it wraps: when its content throws while rendering or in an
  effect, it shows a fallback in its place and the rest of the page keeps working. Errors in
  event handlers are not caught. On the server an error fails the render unless the host passes
  Svelte's `transformError` to `render`; then the fallback renders in place of the content.
-->
<script module lang="ts">
  const SUPPRESS_NESTED = Symbol();
</script>

<script lang="ts">
  import { getContext, setContext, type Snippet } from 'svelte';

  import ErrorState from '../primitives/ErrorState.svelte';
  import { useHieloLocale } from '../locale/context.svelte.js';

  let {
    children,
    fallback,
    onError,
    boundaryId,
    suppressNested = false,
    suppressible = false,
  }: {
    children: Snippet;
    /** Replaces the default fallback; `reset` renders the content again. */
    fallback?: Snippet<[error: unknown, reset: () => void]> | undefined;
    /** Reports the caught error and this boundary's identifier. */
    onError?: ((error: unknown, boundaryId?: string) => void) | undefined;
    /** Identifies this boundary in its error reports. */
    boundaryId?: string | undefined;
    /** Bypasses nested boundaries that opt in with `suppressible`. */
    suppressNested?: boolean | undefined;
    /** Allows the nearest active Hielo boundary to bypass this boundary. */
    suppressible?: boolean | undefined;
  } = $props();

  const locale = useHieloLocale();
  const ancestorSuppresses = getContext<(() => boolean) | undefined>(SUPPRESS_NESTED);
  const suppressed = $derived(suppressible && (ancestorSuppresses?.() ?? false));
  setContext(SUPPRESS_NESTED, () => suppressed || suppressNested);

  function reportError(error: unknown) {
    if (boundaryId === undefined) {
      onError?.(error);
    } else {
      onError?.(error, boundaryId);
    }
  }
</script>

{#if suppressed}
  {@render children()}
{:else}
  <svelte:boundary onerror={reportError}>
    {@render children()}
    {#snippet failed(error, reset)}
      {#if fallback}
        {@render fallback(error, reset)}
      {:else}
        <ErrorState message={locale.messages.feedback.failedPart} onRetry={reset} />
      {/if}
    {/snippet}
  </svelte:boundary>
{/if}
