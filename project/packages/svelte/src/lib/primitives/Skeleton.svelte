<!--
  Placeholders for content still loading: `rows` lines of bars, `columns` across (the table's
  visible columns) or one indented bar per line (the tree's items). The bars are hidden from
  assistive technology; the label stays as the state's accessible text. Internal.
-->
<script lang="ts">
  import './visually-hidden.css';

  let {
    rows,
    columns = 1,
    variant,
    label,
  }: {
    rows: number;
    columns?: number | undefined;
    variant: 'cells' | 'items';
    label: string;
  } = $props();
</script>

<div class={['hielo-skeleton', `hielo-skeleton--${variant}`]} data-hielo-skeleton="">
  <span class="hielo-visually-hidden">{label}</span>
  <div class="hielo-skeleton__lines" aria-hidden="true">
    {#each { length: rows }, line (line)}
      <div class="hielo-skeleton__line" style:--_hielo-skeleton-columns={columns}>
        {#each { length: variant === 'cells' ? columns : 1 }, cell (cell)}
          <span class="hielo-skeleton__bar"></span>
        {/each}
      </div>
    {/each}
  </div>
</div>

<style>
  .hielo-skeleton__lines {
    display: flex;
    flex-direction: column;
  }

  .hielo-skeleton__line {
    display: grid;
    grid-template-columns: repeat(var(--_hielo-skeleton-columns), minmax(0, 1fr));
    gap: var(--hielo-space-4);
    align-items: center;
    min-height: var(--hielo-row-height);
    padding-inline: var(--hielo-space-3);
    border-bottom: 1px solid var(--hielo-color-border);
  }

  .hielo-skeleton--items .hielo-skeleton__line {
    grid-template-columns: minmax(0, 1fr);
    border-bottom: 0;
  }

  .hielo-skeleton--items .hielo-skeleton__line:nth-child(even) .hielo-skeleton__bar {
    margin-inline-start: var(--hielo-space-5);
  }

  .hielo-skeleton__bar {
    display: block;
    width: 70%;
    height: 0.75em;
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-surface-hover);
    animation: hielo-skeleton-pulse calc(var(--hielo-motion-duration) * 8) ease-in-out infinite
      alternate;
  }

  .hielo-skeleton__line:nth-child(odd) .hielo-skeleton__bar:nth-child(even) {
    width: 45%;
  }

  @keyframes hielo-skeleton-pulse {
    from {
      opacity: 1;
    }
    to {
      opacity: 0.45;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .hielo-skeleton__bar {
      animation: none;
    }
  }
</style>
