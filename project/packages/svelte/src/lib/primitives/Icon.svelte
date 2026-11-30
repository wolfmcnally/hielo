<!--
  A glyph as inline SVG in the current colour, or a status tone's: the icon's own `glyph`, or the
  named one from the nearest `IconProvider` that defines the name or else Hielo's own set. It is
  decorative unless it has an `ariaLabel`, which makes it an image with that name. A name no
  layer defines renders nothing, as does an icon given both sources or neither.
-->
<script lang="ts" module>
  import type { IconGlyph } from './icon-glyphs.js';

  /** A status colour from the theme, shared by icons, status indicators and badges. */
  export type StatusTone = 'success' | 'error' | 'warning' | 'info' | 'neutral';

  /** An icon draws a glyph looked up by `name`, or its own `glyph`; never both. */
  export type IconProps = (
    | {
        /** The glyph's case-sensitive name, looked up through the providers, then Hielo's set. */
        name: string;
        glyph?: undefined;
      }
    | {
        /** The drawing for this icon alone; providers are not consulted. */
        glyph: IconGlyph;
        name?: undefined;
      }
  ) & {
    /** The image's accessible name; without one (or with only spaces) the icon is decorative. */
    ariaLabel?: string | undefined;
    /** Relative to the surrounding font size: `'inherit'` (1em, the default), small or large. */
    size?: 'inherit' | 'small' | 'large' | undefined;
    /** A status colour in place of the surrounding text colour; without one the icon inherits it. */
    tone?: StatusTone | undefined;
    class?: string | undefined;
  };
</script>

<script lang="ts">
  import { useIconResolver } from './icon-context.js';

  let {
    name,
    glyph: own,
    ariaLabel,
    size = 'inherit',
    tone,
    class: className,
  }: IconProps = $props();

  const resolve = useIconResolver();
  // Exactly one source draws; untyped input with both or neither draws nothing.
  const glyph = $derived(
    (own === undefined) === (name === undefined) ? undefined : (own ?? resolve(name as string)),
  );
  const label = $derived(ariaLabel?.trim() || undefined);
  const classes = $derived(
    [
      'hielo-icon',
      size === 'inherit' ? undefined : `hielo-icon--${size}`,
      tone && `hielo-icon--${tone}`,
      className,
    ]
      .filter(Boolean)
      .join(' '),
  );
</script>

{#if glyph !== undefined}
  <svg
    class={classes}
    viewBox={glyph.viewBox ?? '0 0 16 16'}
    width="16"
    height="16"
    role={label === undefined ? undefined : 'img'}
    aria-label={label}
    aria-hidden={label === undefined ? 'true' : undefined}
    focusable="false"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    {#each glyph.shapes as shape, index (index)}
      {#if shape.kind === 'path'}
        <path
          d={shape.d}
          fill={shape.fill}
          stroke={shape.stroke}
          stroke-width={shape.strokeWidth}
        />
      {:else if shape.kind === 'circle'}
        <circle
          cx={shape.cx}
          cy={shape.cy}
          r={shape.r}
          fill={shape.fill}
          stroke={shape.stroke}
          stroke-width={shape.strokeWidth}
        />
      {/if}
    {/each}
  </svg>
{/if}

<style>
  .hielo-icon {
    display: inline-block;
    flex: none;
    width: 1em;
    height: 1em;
    vertical-align: -0.125em;
  }

  .hielo-icon--small {
    width: 0.875em;
    height: 0.875em;
  }

  .hielo-icon--large {
    width: 1.5em;
    height: 1.5em;
  }

  /* Under forced colours the icon inherits the system text colour; Chromium would otherwise keep
     a colour set on the SVG itself (its UA sheet preserves it). */
  @media not (forced-colors: active) {
    .hielo-icon--success {
      color: var(--hielo-color-status-success);
    }

    .hielo-icon--error {
      color: var(--hielo-color-status-error);
    }

    .hielo-icon--warning {
      color: var(--hielo-color-status-warning);
    }

    .hielo-icon--info {
      color: var(--hielo-color-status-info);
    }

    .hielo-icon--neutral {
      color: var(--hielo-color-status-neutral);
    }
  }
</style>
