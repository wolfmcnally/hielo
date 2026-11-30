<!--
  The loading spinner, in the current colour by default. It is decorative unless it has an `ariaLabel`,
  which names it as a static image; announcing that loading started or finished belongs to the
  surrounding status region. It stops rotating under reduced motion but stays visible.
-->
<script lang="ts" module>
  import type { SVGAttributes } from 'svelte/elements';

  export type SpinnerProps = Omit<
    SVGAttributes<SVGSVGElement>,
    | 'children'
    | 'class'
    | 'viewBox'
    | 'width'
    | 'height'
    | 'role'
    | 'aria-label'
    | 'aria-labelledby'
    | 'aria-hidden'
    | 'focusable'
    | 'tabindex'
  > & {
    /** The image's accessible name; without one (or with only spaces) it is decorative. */
    ariaLabel?: string | undefined;
    /** Relative to the surrounding font size: `'inherit'` (1em, the default), small or large. */
    size?: 'inherit' | 'small' | 'large' | undefined;
    /** Use the foreground for an accent surface or the muted status colour. */
    tone?: 'inherit' | 'on-accent' | 'muted' | undefined;
    element?: SVGSVGElement | undefined;
    class?: string | undefined;
  };
</script>

<script lang="ts">
  let {
    ariaLabel,
    size = 'inherit',
    tone = 'inherit',
    element = $bindable(),
    class: className,
    ...rest
  }: SpinnerProps = $props();

  const attributes = $derived({ ...rest, 'aria-labelledby': undefined, tabindex: undefined });
  const label = $derived(ariaLabel?.trim() || undefined);
  const classes = $derived(
    [
      'hielo-spinner',
      size === 'inherit' ? undefined : `hielo-spinner--${size}`,
      tone === 'inherit' ? undefined : `hielo-spinner--${tone}`,
      className,
    ]
      .filter(Boolean)
      .join(' '),
  );
</script>

<svg
  {...attributes}
  bind:this={element}
  class={classes}
  viewBox="0 0 16 16"
  width="16"
  height="16"
  role={label === undefined ? undefined : 'img'}
  aria-label={label}
  aria-hidden={label === undefined ? 'true' : undefined}
  focusable="false"
>
  <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="2" opacity="0.3" />
  <path
    d="M8 2a6 6 0 0 1 6 6"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
  />
</svg>

<style>
  .hielo-spinner {
    display: inline-block;
    flex: none;
    width: 1em;
    height: 1em;
    vertical-align: -0.125em;
    animation: hielo-spin calc(var(--hielo-motion-duration) * 5) linear infinite;
  }

  .hielo-spinner--on-accent {
    color: var(--hielo-color-text-on-accent);
  }

  .hielo-spinner--muted {
    color: var(--hielo-color-status-neutral);
  }

  .hielo-spinner--small {
    width: 0.875em;
    height: 0.875em;
  }

  .hielo-spinner--large {
    width: 1.5em;
    height: 1.5em;
  }

  @media (prefers-reduced-motion: reduce) {
    .hielo-spinner {
      animation: none;
    }
  }

  @keyframes hielo-spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
