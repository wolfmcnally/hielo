<!--
  How far an operation has got, as a labelled bar with its percentage; once it succeeds or
  fails, a status with the result instead. It does not announce: announce the outcome through
  an announcer.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import StatusIndicator from '../primitives/StatusIndicator.svelte';
  import { useHieloLocale } from '../locale/context.svelte.js';

  let {
    value,
    label,
    description,
    additionalInfo,
    ariaLabel,
    ariaLabelledby,
    describedBy,
    status = 'in-progress',
    variant = 'standalone',
    resultText,
    resultAction,
    class: className,
  }: {
    /** Percent complete, from 0 to 100; values outside are clamped, and a non-number is 0. */
    value: number;
    label: string;
    description?: string | undefined;
    /** Supplemental content beneath the progress or result. */
    additionalInfo?: Snippet | undefined;
    /** An accessible name for the progress bar or finished result when its visible label is not enough. */
    ariaLabel?: string | undefined;
    /** Space-separated IDs of elements that name the progress bar or finished result. */
    ariaLabelledby?: string | undefined;
    /** Space-separated IDs of additional elements that describe the progress bar or finished result. */
    describedBy?: string | undefined;
    status?: 'in-progress' | 'success' | 'error' | undefined;
    /** Presentation for a standalone, embedded or compact progress bar. */
    variant?: 'standalone' | 'embedded' | 'compact' | undefined;
    /** The outcome once finished, shown after the severity's name. */
    resultText?: string | undefined;
    /** A follow-up control rendered only after success or failure. */
    resultAction?: Snippet | undefined;
    class?: string | undefined;
  } = $props();

  const id = $props.id();
  const locale = useHieloLocale();
  const percent = $derived(Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0);
  const percentText = $derived(locale.format.percent(percent / 100));
  const settled = $derived(status !== 'in-progress');
  const name = $derived(ariaLabel?.trim() || undefined);
  const nameIds = $derived(ariaLabelledby?.trim() || undefined);
  const accessibleLabel = $derived(name ?? (nameIds ? label : undefined));
  const accessibleLabelledby = $derived(nameIds ?? (name ? undefined : `${id}-label`));
  const descriptionIds = $derived(
    [
      description && `${id}-description`,
      additionalInfo && `${id}-additional-info`,
      describedBy?.trim(),
    ]
      .filter(Boolean)
      .join(' ') || undefined,
  );
</script>

<div
  class={['hielo-progress', className]}
  class:hielo-progress--embedded={variant === 'embedded'}
  class:hielo-progress--compact={variant === 'compact'}
  role={settled ? 'group' : undefined}
  aria-label={settled ? accessibleLabel : undefined}
  aria-labelledby={settled ? accessibleLabelledby : undefined}
  aria-describedby={settled ? descriptionIds : undefined}
>
  <div class="hielo-progress__label" id="{id}-label">{label}</div>
  {#if description}<div class="hielo-progress__description" id="{id}-description">
      {description}
    </div>{/if}
  {#if status === 'in-progress'}
    <div class="hielo-progress__row">
      <div
        class="hielo-progress__track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={percentText}
        aria-label={accessibleLabel}
        aria-labelledby={accessibleLabelledby}
        aria-describedby={descriptionIds}
      >
        <div class="hielo-progress__fill" style:width="{percent}%"></div>
      </div>
      <span class="hielo-progress__value" aria-hidden="true">{percentText}</span>
    </div>
  {:else}
    <StatusIndicator type={status}>
      {resultText
        ? locale.messages.feedback.announcement({
            severity: locale.messages.feedback[status],
            text: resultText,
          })
        : locale.messages.feedback[status]}
    </StatusIndicator>
    {#if resultAction}
      <div class="hielo-progress__result-action">{@render resultAction()}</div>
    {/if}
  {/if}
  {#if additionalInfo}
    <div class="hielo-progress__info" id="{id}-additional-info">{@render additionalInfo()}</div>
  {/if}
</div>

<style>
  .hielo-progress {
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    line-height: var(--hielo-line-height);
    color: var(--hielo-color-text);
  }

  .hielo-progress__description,
  .hielo-progress__info {
    color: var(--hielo-color-text-secondary);
  }

  .hielo-progress--embedded,
  .hielo-progress--embedded
    :is(.hielo-progress__description, .hielo-progress__info, .hielo-progress__value) {
    color: inherit;
  }

  :is(.hielo-progress--embedded, .hielo-progress--compact) .hielo-progress__label {
    font-weight: var(--hielo-font-weight-strong);
  }

  .hielo-progress__row {
    display: flex;
    align-items: center;
    gap: var(--hielo-space-3);
  }

  .hielo-progress--compact .hielo-progress__row {
    gap: var(--hielo-space-2);
  }

  .hielo-progress__track {
    flex: 1;
    height: var(--hielo-space-2);
    overflow: hidden;
    border: 1px solid var(--hielo-color-border-control);
    border-radius: 999px;
    background: var(--hielo-color-surface);
  }

  .hielo-progress__fill {
    height: 100%;
    background: var(--hielo-color-accent);
  }

  @media (prefers-reduced-motion: no-preference) {
    .hielo-progress__fill {
      transition: width var(--hielo-motion-duration);
    }
  }

  .hielo-progress__result-action {
    margin-block-start: var(--hielo-space-2);
  }

  .hielo-progress__value {
    color: var(--hielo-color-text-secondary);
    font-variant-numeric: tabular-nums;
  }
</style>
