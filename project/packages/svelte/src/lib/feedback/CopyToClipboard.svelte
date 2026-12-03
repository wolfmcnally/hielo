<!--
  Copies a value to the clipboard and confirms with an inline status and an announcement. When
  the clipboard is unavailable or refuses, it shows the value selected in a read-only field so
  the user can copy it with the keyboard.
-->
<script lang="ts">
  import { tick } from 'svelte';

  import { createAnnouncer } from '../a11y/announcer.svelte.js';
  import { activeElementOf } from '../a11y/focus.js';
  import Button from '../primitives/Button.svelte';
  import Icon from '../primitives/Icon.svelte';
  import LiveRegion from '../primitives/LiveRegion.svelte';
  import StatusIndicator from '../primitives/StatusIndicator.svelte';
  import { useHieloLocale } from '../locale/context.svelte.js';

  type CopyResult = { status: 'copied'; text: string } | { status: 'failed' };

  let {
    text,
    displayText,
    variant = 'button',
    copyLabel,
    copiedText,
    failedText,
    onCopyResult,
    disabled = false,
    disabledReason,
    class: className,
  }: {
    /** The value copied. */
    text: string;
    /** Text shown in the inline variant; defaults to the value copied. */
    displayText?: string | undefined;
    /** `'button'` shows a labelled button; `'inline'` shows the value with an icon button. */
    variant?: 'button' | 'inline' | undefined;
    copyLabel?: string | undefined;
    copiedText?: string | undefined;
    failedText?: string | undefined;
    /** Called once when the automatic clipboard write settles while mounted. */
    onCopyResult?: ((result: CopyResult) => void) | undefined;
    disabled?: boolean | undefined;
    /** Why copying is unavailable; keeps the disabled button focusable. */
    disabledReason?: string | undefined;
    class?: string | undefined;
  } = $props();

  const locale = useHieloLocale();
  const t = $derived(locale.messages.feedback);
  const announcer = createAnnouncer();
  $effect(() => () => announcer.dispose());

  const id = $props.id();
  let result = $state<CopyResult['status']>();
  let pending = $state(false);
  // The value of the latest attempt, shown by the fallback even if `text` changes later.
  let attempted = $state('');
  let trigger = $state<HTMLButtonElement>();
  let field = $state<HTMLTextAreaElement>();
  let mounted = true;
  $effect(() => () => {
    mounted = false;
  });

  async function copy() {
    const value = text;
    pending = true;
    try {
      let outcome: CopyResult = { status: 'copied', text: value };
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        outcome = { status: 'failed' };
      }
      if (!mounted) return;
      result = outcome.status;
      if (outcome.status === 'copied') {
        announcer.announce(copiedText ?? t.copied);
        onCopyResult?.(outcome);
        return;
      }

      attempted = value;
      announcer.announce(failedText ?? t.copyFailed);
      try {
        onCopyResult?.(outcome);
      } finally {
        await tick();
        if (mounted) {
          // Leave focus alone when the user or consumer has moved it.
          const owner = trigger ?? field;
          const active = activeElementOf(owner);
          const body = owner?.ownerDocument.body ?? document.body;
          if (active === trigger || active === null || active === body) {
            field?.focus();
            field?.select();
          }
        }
      }
    } finally {
      pending = false;
    }
  }
</script>

<LiveRegion {announcer} />
<span class={['hielo-copy', className]}>
  {#if variant === 'inline'}
    <span class="hielo-copy__value">{displayText ?? text}</span>
    <Button
      variant="icon"
      ariaLabel={copyLabel ?? t.copy}
      loading={pending}
      {disabled}
      {disabledReason}
      bind:element={trigger}
      onclick={copy}
    >
      {#snippet icon()}<Icon name="copy" />{/snippet}
    </Button>
  {:else}
    <Button loading={pending} {disabled} {disabledReason} bind:element={trigger} onclick={copy}>
      {#snippet icon()}<Icon name="copy" />{/snippet}
      {copyLabel ?? t.copy}
    </Button>
  {/if}
  {#if result === 'copied'}
    <StatusIndicator type="success">{copiedText ?? t.copied}</StatusIndicator>
  {:else if result === 'failed'}
    <textarea
      bind:this={field}
      class="hielo-copy__field"
      readonly
      rows={Math.min(6, attempted.split('\n').length)}
      value={attempted}
      aria-label={t.copyField}
      aria-describedby="{id}-failed"></textarea>
    <StatusIndicator type="error">
      <span id="{id}-failed">{failedText ?? t.copyFailed}</span>
    </StatusIndicator>
  {/if}
</span>

<style>
  .hielo-copy {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hielo-space-2);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    color: var(--hielo-color-text);
  }

  .hielo-copy__value,
  .hielo-copy__field {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }

  .hielo-copy__value {
    overflow-wrap: anywhere;
  }

  .hielo-copy__field {
    padding: var(--hielo-space-2) var(--hielo-space-3);
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-2);
    background: var(--hielo-color-surface);
    color: var(--hielo-color-text);
    font-size: inherit;
  }

  .hielo-copy__field:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }
</style>
