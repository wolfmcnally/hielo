<!--
  One resource's card: an `article` named by its heading, with an optional selection control
  before the heading, actions beside it (outside the heading, so they never join its name), the
  resource's sections as a description list, and optional artwork, body and footer content.
  It stands alone; `Cards` composes it.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  import type { HeadingLevel } from '../layout/Header.svelte';

  /** One labelled part of a card; without `content`, the card's `section` snippet renders it. */
  export interface ItemCardSection {
    readonly id: string;
    readonly header: string;
    readonly content?: Snippet | string | undefined;
  }

  /** The card's selection control; its state is the owner's, and activation reports a toggle. */
  export interface ItemCardSelection {
    readonly type: 'checkbox' | 'radio';
    readonly checked: boolean;
    /** The control's accessible name, such as "Select report-001.csv". */
    readonly label: string;
    readonly name?: string | undefined;
    readonly disabled?: boolean | undefined;
    /** Why the card cannot be selected; read with the control. */
    readonly disabledReason?: string | undefined;
    /** Called on activation, with whether Shift was held (for range selection). */
    readonly onToggle: (shift: boolean) => void;
  }

  export type ItemCardProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'class' | 'title'> & {
    /** The heading's content, which names the card. */
    title: Snippet;
    /**
     * Names the card in place of its heading, for a heading whose content is not plain text,
     * such as a link or an icon.
     */
    label?: string | undefined;
    /** The heading's level in the page outline; 3 by default. */
    level?: HeadingLevel | undefined;
    sections?: readonly ItemCardSection[] | undefined;
    /** Renders the content of a section that has none of its own. */
    section?: Snippet<[ItemCardSection]> | undefined;
    /** Supporting text below the heading. */
    description?: Snippet | undefined;
    actions?: Snippet | undefined;
    selection?: ItemCardSelection | undefined;
    class?: string | undefined;
    /** Artwork above the heading. Give images alternative text appropriate to their purpose. */
    media?: Snippet | undefined;
    /** Remove the heading region's outer inset with 'none'. */
    headerPadding?: 'normal' | 'none' | undefined;
    /** Remove the sections and body regions' outer inset with 'none'. */
    contentPadding?: 'normal' | 'none' | undefined;
    /** Remove the footer region's outer inset with 'none'. */
    footerPadding?: 'normal' | 'none' | undefined;
    /** Content after the sections. */
    children?: Snippet | undefined;
    /** Supplementary content after the body. */
    footer?: Snippet | undefined;
  };
</script>

<script lang="ts">
  import Header from '../layout/Header.svelte';
  import SelectionControl from '../table/SelectionControl.svelte';

  let {
    title,
    label,
    level = 3,
    sections = [],
    section: sectionContent,
    description,
    actions,
    selection,
    class: className,
    media,
    headerPadding = 'normal',
    contentPadding = 'normal',
    footerPadding = 'normal',
    children,
    footer,
    ...rest
  }: ItemCardProps = $props();

  const id = $props.id();
</script>

<article
  {...rest}
  class={['hielo-item-card', className]}
  aria-label={label}
  aria-labelledby={label === undefined ? `${id}-title` : undefined}
  data-selected={selection?.checked ? '' : undefined}
>
  {#if media}<div class="hielo-item-card__media">{@render media()}</div>{/if}
  <div
    class="hielo-item-card__head"
    class:hielo-item-card__region--flush={headerPadding === 'none'}
    class:hielo-item-card__region--flush-end={headerPadding === 'none' &&
      sections.length === 0 &&
      !children &&
      !footer}
  >
    {#if selection}
      <SelectionControl
        type={selection.type}
        checked={selection.checked}
        label={selection.label}
        name={selection.name}
        disabled={selection.disabled}
        disabledReason={selection.disabledReason}
        onToggle={selection.onToggle}
      />
    {/if}
    <Header {level} headingId="{id}-title" class="hielo-item-card__header" {description} {actions}>
      {@render title()}
    </Header>
  </div>
  {#if sections.length > 0}
    <dl
      class="hielo-item-card__sections"
      class:hielo-item-card__region--flush={contentPadding === 'none'}
    >
      {#each sections as section (section.id)}
        <div class="hielo-item-card__section">
          <dt>{section.header}</dt>
          <dd>
            {#if typeof section.content === 'string'}{section.content}{:else if section.content}{@render section.content()}{:else if sectionContent}{@render sectionContent(
                section,
              )}{/if}
          </dd>
        </div>
      {/each}
    </dl>
  {/if}
  {#if children}
    {#if contentPadding === 'none'}
      <div class="hielo-item-card__body hielo-item-card__region--flush">{@render children()}</div>
    {:else}
      {@render children()}
    {/if}
  {/if}
  {#if footer}
    <footer class:hielo-item-card__region--flush={footerPadding === 'none'}>
      {@render footer()}
    </footer>
  {/if}
</article>

<style>
  .hielo-item-card {
    --_hielo-item-card-inset: var(--hielo-space-5);
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: var(--hielo-space-4);
    min-inline-size: 0;
    padding: var(--_hielo-item-card-inset);
    border: 1px solid var(--hielo-color-border);
    border-radius: var(--hielo-radius-2);
    background: var(--hielo-color-surface);
    color: var(--hielo-color-text);
  }

  .hielo-item-card:global(.hielo-item-card--click-select) {
    cursor: pointer;
  }

  .hielo-item-card[data-selected] {
    border-color: var(--hielo-color-accent);
    box-shadow: inset 0 0 0 1px var(--hielo-color-accent);
  }

  .hielo-item-card > .hielo-item-card__region--flush {
    margin-inline: calc(-1 * var(--_hielo-item-card-inset));
  }

  .hielo-item-card__region--flush:first-child {
    margin-block-start: calc(-1 * var(--_hielo-item-card-inset));
  }

  .hielo-item-card__region--flush:not(.hielo-item-card__head):last-child,
  .hielo-item-card__region--flush-end {
    margin-block-end: calc(-1 * var(--_hielo-item-card-inset));
  }

  .hielo-item-card__media :global(:where(img, svg, video)) {
    max-inline-size: 100%;
    block-size: auto;
  }

  .hielo-item-card__body {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--hielo-space-4);
  }

  .hielo-item-card__head {
    display: flex;
    gap: var(--hielo-space-3);
    align-items: start;
  }

  .hielo-item-card__head > :global(.hielo-item-card__header) {
    flex: 1;
    min-inline-size: 0;
  }

  .hielo-item-card :global(.hielo-item-card__header .hielo-header__heading) {
    font-size: var(--hielo-font-size-2);
    font-weight: var(--hielo-font-weight-strong);
    overflow-wrap: anywhere;
  }

  .hielo-item-card__sections {
    display: grid;
    gap: var(--hielo-space-3);
    margin: 0;
  }

  .hielo-item-card__section > dt {
    color: var(--hielo-color-text-secondary);
    font-size: var(--hielo-font-size-1);
  }

  .hielo-item-card__section > dd {
    margin: 0;
    overflow-wrap: anywhere;
  }
</style>
