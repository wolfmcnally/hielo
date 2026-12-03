<!--
  Labelled values in description lists, laid out in up to four columns like ColumnLayout. A
  text value marked `copy` gets an inline copy button named after its label. A group stacks its
  pairs in one column, under a heading when it has a title. A name applies to the whole grid.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';

  export interface KeyValuePair {
    label: string;
    /** Content beside the label, such as a named help button or popover. */
    info?: Snippet | undefined;
    /** Text, or a snippet for richer content such as a link or a status. */
    value: string | Snippet;
    /** Shows a copy button beside a text value; ignored for a snippet. */
    copy?: boolean | undefined;
  }

  /** Pairs stacked in one column. A label marks an entry as a pair instead. */
  export interface KeyValuePairGroup {
    /** A heading for the group. Omit it for an untitled group. */
    title?: string | undefined;
    items: readonly KeyValuePair[];
    label?: undefined;
  }
</script>

<script lang="ts">
  import '../layout/space-between.css';
  import '../layout/grid.css';
  import '../layout/column-layout.css';

  import CopyToClipboard from '../feedback/CopyToClipboard.svelte';
  import { gridClass, join, spaceBetweenClass } from '../layout/classes.js';
  import { declarationValue } from '../layout/css-value.js';
  import type { ColumnCount } from '../layout/ColumnLayout.svelte';
  import { useHieloLocale } from '../locale/context.svelte.js';

  let {
    items,
    columns = 2,
    minColumnWidth,
    headingLevel = 3,
    ariaLabel,
    ariaLabelledby,
    class: className,
  }: {
    items: readonly (KeyValuePair | KeyValuePairGroup)[];
    /** The most columns to show; fewer when the region is narrower. 2 by default. */
    columns?: ColumnCount | undefined;
    /** The narrowest a column may be, as a CSS length; the grid token otherwise. */
    minColumnWidth?: string | undefined;
    /** Heading level for titled groups. 3 by default. */
    headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
    /** Names the grid, through a group around it. */
    ariaLabel?: string | undefined;
    /** Names the grid from the elements with these ids, through a group around it. */
    ariaLabelledby?: string | undefined;
    class?: string | undefined;
  } = $props();

  const locale = useHieloLocale();
  const hasGroups = $derived(items.some((item) => item.label === undefined));
</script>

{#snippet pair(item: KeyValuePair)}
  <div class="hielo-key-value-pairs__pair">
    <dt class="hielo-key-value-pairs__label">
      {item.label}{#if item.info}
        {@render item.info()}{/if}
    </dt>
    <dd class="hielo-key-value-pairs__value">
      {#if typeof item.value === 'function'}
        {@render item.value()}
      {:else if item.copy}
        <CopyToClipboard
          variant="inline"
          text={item.value}
          copyLabel={locale.messages.navigation.copyValue({ label: item.label })}
        />
      {:else}
        {item.value}
      {/if}
    </dd>
  </div>
{/snippet}

{#snippet grid()}
  <svelte:element
    this={hasGroups ? 'div' : 'dl'}
    style:--_hielo-column-layout-min={declarationValue(minColumnWidth)}
    class={join([
      gridClass(),
      'hielo-column-layout',
      columns !== 2 && `hielo-column-layout--columns-${columns}`,
      'hielo-key-value-pairs',
      className || undefined,
    ])}
  >
    {#each items as item, index (index)}
      {#if item.label !== undefined}
        {#if hasGroups}
          <dl class="hielo-key-value-pairs__single">{@render pair(item)}</dl>
        {:else}
          {@render pair(item)}
        {/if}
      {:else}
        <div class="hielo-key-value-pairs__group">
          {#if item.title?.trim()}
            <svelte:element this={`h${headingLevel}`} class="hielo-key-value-pairs__group-title">
              {item.title}
            </svelte:element>
          {/if}
          <dl class={join([spaceBetweenClass(), 'hielo-key-value-pairs__group-list'])}>
            {#each item.items as member, memberIndex (memberIndex)}
              {@render pair(member)}
            {/each}
          </dl>
        </div>
      {/if}
    {/each}
  </svelte:element>
{/snippet}

{#if ariaLabel !== undefined || ariaLabelledby !== undefined}
  <div role="group" aria-label={ariaLabel} aria-labelledby={ariaLabelledby}>
    {@render grid()}
  </div>
{:else}
  {@render grid()}
{/if}

<style>
  .hielo-key-value-pairs {
    margin: 0;
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    color: var(--hielo-color-text);
  }

  .hielo-key-value-pairs__label {
    color: var(--hielo-color-text-secondary);
    font-weight: var(--hielo-font-weight-strong);
  }

  .hielo-key-value-pairs__group-title {
    margin: 0;
    overflow-wrap: anywhere;
    color: var(--hielo-color-text);
    font-size: var(--hielo-font-size-3);
    font-weight: var(--hielo-font-weight-strong);
  }

  .hielo-key-value-pairs__single,
  .hielo-key-value-pairs__value,
  .hielo-key-value-pairs__group-list {
    margin: 0;
    overflow-wrap: anywhere;
  }
</style>
